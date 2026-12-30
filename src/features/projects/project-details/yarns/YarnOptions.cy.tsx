import { makeProjectYarn, makeYarn } from '../../../../../cypress/support/madeUpYarn'
import {
  addToLibraryRequests,
  addYarnOptionRequests,
  cardRequests,
  libraryRequests,
  mountApp,
  projectRequests,
  projectYarnRequests,
  yarnOptionRequests,
} from '../../../../../cypress/support/mountApp'
import { pickColor } from '../../../../../cypress/support/pickColor'
import { Fiber } from '../../../../enums/fiber'
import { ProjectStatus } from '../../../../enums/projectStatus'
import { ProjectType } from '../../../../enums/projectType'
import { YarnOrigin } from '../../../../enums/yarnOrigin'
import { pickYarnFields } from '../../../yarn-library/yarn/yarnFields'
import type { ProjectYarn } from '../../api/yarns/yarnQueries'

const scarf = {
  id: 'scarf-id',
  type: ProjectType.weaving,
  status: ProjectStatus.planning,
  title: 'Twill scarf',
  summary: '',
  description: '',
  project_date: null,
  fiber: null,
  fiber_size: '',
  fiber_details: '',
  favorite: false,
  weaving_details: null,
}

const indigo = makeYarn('Indigo')
const rust = makeYarn('Rust', { hex: '#A0522D' })
const handspun = makeYarn('Handspun', { origin: YarnOrigin.custom, line: 'Lace', brand: '' })

const customColor = makeProjectYarn(makeYarn('Sky'), 'a2', {
  library_yarn_id: null,
  library_yarn: null,
})

const showOptions = (...yarns: ProjectYarn[]) => {
  cy.intercept('GET', projectYarnRequests, { body: yarns }).as('load')
  mountApp('/projects/scarf-id')
  cy.wait('@load')
}
const options = () => cy.contains('h3', 'Yarn options').closest('section')
const card = (position: number) => options().find('li').eq(position)
const field = (position: number, label: string) =>
  card(position).contains('label', label).find('input, textarea, select')
const pressInDialog = (label: string) => cy.contains('dialog button', label).click()

describe('Yarn options', () => {
  beforeEach(() => {
    cy.viewport(1100, 900)
    cy.intercept('GET', projectRequests, { body: [scarf] })
    cy.intercept('GET', cardRequests, { body: [] })
    cy.intercept('GET', libraryRequests, { body: [indigo, rust, handspun] }).as('library')
    cy.intercept('PATCH', projectYarnRequests, { statusCode: 204 }).as('save')
  })

  it('shows the yarns in their order, and saves edits to the project only', () => {
    showOptions(makeProjectYarn(rust, 'a1'), makeProjectYarn(indigo, 'a0'))
    field(0, 'Color name').should('have.value', 'Indigo')
    field(1, 'Color name').should('have.value', 'Rust')
    const edits = { Brand: 'Mill', Line: 'Lace', Number: '7', Size: '20/2' }
    for (const [label, value] of Object.entries(edits)) {
      field(0, label).clear()
      field(0, label).type(value)
    }
    field(0, 'Fiber').select('Linen')
    card(0).contains('button', 'To purchase').click()
    card(0).contains('button', 'In stash').should('have.attr', 'aria-pressed', 'true')
    cy.contains('[role=status]', /^Saved$/).should('be.visible')
    cy.get('@save.all').then((saves) => {
      const requests = saves as unknown as { request: { body: object; query: object } }[]
      expect(requests[0]!.request.query).to.include({ id: `eq.project-${indigo.id}` })
      expect(Object.assign({}, ...requests.map(({ request }) => request.body))).to.deep.equal({
        brand: 'Mill',
        line: 'Lace',
        color_number: '7',
        size: '20/2',
        fiber: Fiber.linen,
        in_stash: true,
      })
    })
  })

  it('marks an edited library yarn, and can put the original back', () => {
    showOptions(makeProjectYarn(indigo, 'a0'), customColor)
    const badge = '[aria-label="Edited: show the original"]'
    options().find(badge).should('not.exist')
    field(0, 'Color name').type(' deep')
    card(0).find(badge).focus()
    card(0).contains('Originally Made Up Mill · Cotton 8/2 · Indigo').should('be.visible')
    card(0).contains('button', 'Revert to original').click()
    field(0, 'Color name').should('have.value', 'Indigo')
    options().find(badge).should('not.exist')
  })

  const addToCatalog = '[aria-label="Add to Yarn Catalog"]'

  it('copies an edited yarn to the catalog, and links it to the copy', () => {
    cy.intercept('POST', addToLibraryRequests, { statusCode: 204, delay: 100 }).as('add')
    showOptions(makeProjectYarn(indigo, 'a0'))
    options().find(addToCatalog).should('not.exist')
    field(0, 'Color name').type(' deep')
    card(0).find(addToCatalog).click()
    card(0).find(addToCatalog).should('be.disabled')
    cy.wait('@add').then(({ request }) => {
      expect(request.body.from_project_yarn_id).to.equal(`project-${indigo.id}`)
      expect(request.body.new_id).to.match(/^[0-9a-f-]{36}$/)
      expect(request.body.fields).to.deep.equal({
        ...pickYarnFields(indigo),
        color_name: 'Indigo deep',
      })
    })
    options().find(addToCatalog).should('not.exist')
    options().find('[aria-label="Edited: show the original"]').should('not.exist')
    // A later edit is another yarn.
    field(0, 'Color name').type('er')
    card(0).find(addToCatalog).click()
    cy.get('@add.all').should('have.length', 2)
    cy.get('@add.all').then((adds) => {
      const ids = (adds as unknown as { request: { body: { new_id: string } } }[]).map(
        ({ request }) => request.body.new_id,
      )
      expect(ids[0]).not.to.equal(ids[1])
    })
  })

  it('adds a custom color to the catalog once it has a name and a fiber', () => {
    cy.intercept('POST', addToLibraryRequests, { statusCode: 400, body: {} }).as('add')
    showOptions({ ...customColor, color_name: '', fiber: null })
    card(0)
      .find('[aria-label="Add to Yarn Catalog (needs a color name and a fiber)"]')
      .should('be.disabled')
    field(0, 'Color name').type('Sky')
    field(0, 'Fiber').select('Wool')
    card(0).find(addToCatalog).click()
    card(0).contains('[role=alert]', 'could not be added to the catalog').should('be.visible')
    card(0).find(addToCatalog).click()
    cy.wait(['@add', '@add']).then(([first, second]) => {
      expect(second!.request.body.new_id).to.equal(first!.request.body.new_id)
    })
  })

  it('removes a yarn after saying what is lost', () => {
    cy.intercept('DELETE', yarnOptionRequests, { statusCode: 204 }).as('remove')
    showOptions(makeProjectYarn(indigo, 'a0'), makeProjectYarn(rust, 'a1', { hex: '#000000' }), {
      ...customColor,
      color_name: '',
    })
    const remove = '[aria-label="Remove yarn"]'
    card(2).find(remove).click()
    cy.contains('dialog', 'Remove this yarn?').should('contain', 'cannot be undone')
    pressInDialog('Cancel')
    card(1).find(remove).click()
    cy.contains('dialog', 'copy, with your changes to it. The original stays in your Yarn Catalog.')
    pressInDialog('Cancel')
    card(0).find(remove).click()
    cy.contains('dialog', "only this project's copy. The yarn stays in your Yarn Catalog.")
    pressInDialog('Remove yarn')
    cy.wait('@remove')
      .its('request.query.project_yarn_id')
      .should('equal', `eq.project-${indigo.id}`)
    field(0, 'Color name').should('have.value', 'Rust')
  })

  it('moves a yarn with the arrow keys', () => {
    cy.intercept('PATCH', yarnOptionRequests, { statusCode: 204 }).as('move')
    showOptions(makeProjectYarn(indigo, 'a0'), makeProjectYarn(rust, 'a1'))
    card(0).find('[aria-label="Move yarn"]').focus()
    cy.press(Cypress.Keyboard.Keys.SPACE)
    cy.contains('[aria-live]', 'Picked up from position 1.').should('exist')
    cy.press(Cypress.Keyboard.Keys.RIGHT)
    cy.contains('[aria-live]', 'Moved to position 2.').should('exist')
    cy.press(Cypress.Keyboard.Keys.SPACE)
    cy.wait('@move').then(({ request }) => {
      expect(request.query.project_yarn_id).to.equal(`eq.project-${indigo.id}`)
      expect(request.body.sort_key > 'a1').to.equal(true)
    })
    field(1, 'Color name').should('have.value', 'Indigo')
  })

  it('says when the yarns cannot be loaded', () => {
    cy.intercept('GET', projectYarnRequests, { statusCode: 400, body: {} })
    mountApp('/projects/scarf-id')
    options().contains('[role=alert]', 'could not be loaded')
  })
})

describe('The yarn picker', () => {
  beforeEach(() => {
    cy.viewport(1100, 900)
    cy.intercept('GET', projectRequests, { body: [scarf] })
    cy.intercept('GET', cardRequests, { body: [] })
    cy.intercept('GET', libraryRequests, { body: [indigo, rust, handspun] }).as('library')
  })
  const openPicker = () => cy.contains('button', 'Add yarn').click()

  it('adds a yarn from the library, and not one that is already there', () => {
    cy.intercept('POST', addYarnOptionRequests, { body: '"new-id"' }).as('add')
    showOptions(makeProjectYarn(indigo, 'a0'))
    openPicker()
    cy.contains('dialog h4 button', 'Cotton 8/2').click()
    cy.contains('dialog li button', 'Indigo').should('be.disabled').and('contain', 'Already added')
    cy.contains('dialog li button', 'Handspun').should('contain', 'Lace')
    cy.contains('dialog', 'Add custom yarn').should('not.exist')
    cy.contains('dialog li button', 'Rust').click()
    cy.wait('@add').then(({ request }) => {
      expect(request.body).to.include({
        to_project_id: 'scarf-id',
        from_library_yarn_id: rust.id,
        option_sort_key: 'a1',
      })
    })
    cy.wait('@load')
    cy.get('dialog').should('not.exist')
  })

  it('adds a custom color, and keeps it when adding fails', () => {
    cy.intercept('POST', addYarnOptionRequests, { statusCode: 400, body: {} }).as('add')
    showOptions()
    openPicker()
    cy.contains('dialog [role=tab]', 'Custom color').click()
    pickColor('#7c8b6f')
    pressInDialog('Add color')
    cy.get('dialog :user-invalid').should('have.length', 2)
    cy.get('@add.all').should('have.length', 0)
    cy.contains('dialog label', 'Name').find('input').type('Sage')
    cy.contains('dialog label', 'Fiber').find('select').select('Wool')
    pressInDialog('Add color')
    cy.contains('dialog [role=alert]', 'could not be added').should('be.visible')
    pressInDialog('Add color')
    cy.wait(['@add', '@add']).then(([first, second]) => {
      expect(first!.request.body.custom_fields).to.include({ hex: '#7C8B6F', color_name: 'Sage' })
      expect(second!.request.body.new_id).to.equal(first!.request.body.new_id)
    })
    pressInDialog('Cancel')
    openPicker()
    cy.get('dialog [role=alert]').should('not.exist')
  })

  it('says when the library cannot be loaded', () => {
    cy.intercept('GET', libraryRequests, { statusCode: 400, body: {} })
    showOptions()
    openPicker()
    cy.contains('dialog [role=alert]', 'library could not be loaded')
  })
})
