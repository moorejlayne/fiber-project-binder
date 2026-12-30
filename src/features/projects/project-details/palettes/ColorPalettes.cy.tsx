import { makeProjectYarn, makeYarn } from '../../../../../cypress/support/madeUpYarn'
import {
  addSwatchRequests,
  cardRequests,
  finalDesignRequests,
  libraryRequests,
  mountApp,
  paletteRequests,
  projectRequests,
  projectYarnRequests,
  swatchRequests,
  yarnOptionRequests,
} from '../../../../../cypress/support/mountApp'
import { pickColor } from '../../../../../cypress/support/pickColor'
import { ProjectStatus } from '../../../../enums/projectStatus'
import { ProjectType } from '../../../../enums/projectType'
import { YardageRole } from '../../../../enums/yardageRole'
import type { Palette } from '../../api/palettes/paletteQueries'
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

const dusk: Palette = { id: 'dusk-id', name: 'Dusk', sort_key: 'a0' }
const moss: Palette = { id: 'moss-id', name: 'Moss', sort_key: 'a1' }
const indigo = makeYarn('Indigo')
const rust = makeYarn('Rust', { hex: '#A0522D' })

const makeSwatch = (
  yarn: typeof indigo,
  sortKey: string,
  fields: Partial<ProjectYarn> = {},
): ProjectYarn =>
  makeProjectYarn(yarn, 'a0', {
    option: null,
    swatches: [{ palette_id: dusk.id, sort_key: sortKey }],
    ...fields,
  })

const showPalettes = (palettes: Palette[], yarns: ProjectYarn[] = []) => {
  cy.viewport(1100, 900)
  cy.intercept('GET', projectRequests, { body: [scarf] })
  cy.intercept('GET', cardRequests, { body: [] })
  cy.intercept('GET', libraryRequests, { body: [indigo, rust] })
  cy.intercept('GET', paletteRequests, { body: palettes }).as('palettes')
  cy.intercept('GET', projectYarnRequests, { body: yarns }).as('yarns')
  cy.intercept('PATCH', paletteRequests, { statusCode: 204 }).as('save')
  mountApp('/projects/scarf-id')
  cy.wait(['@palettes', '@yarns'])
}
const list = (title: string) => cy.contains('h3', title).closest('section')
const card = (position = 0) => list('Color palettes').find('li').eq(position)
const nameField = (position = 0) => card(position).contains('label', 'Palette name').find('input')
const swatch = (name: string) => card().find(`button[aria-label="${name}"]`)
/** What shows while pointing at a swatch. */
const panel = (name: string) => {
  swatch(name).focus()
  return swatch(name).parent()
}
const deleteButton = '[aria-label="Delete palette"]'

describe('Color palettes', () => {
  it('adds an empty palette, ready to name', () => {
    showPalettes([dusk])
    cy.intercept('POST', paletteRequests, { statusCode: 201, delay: 100 }).as('add')
    list('Color palettes').contains('button', 'Add palette').click()
    list('Color palettes').contains('button', 'Adding…').should('be.disabled')
    cy.wait('@add')
      .its('request.body')
      .should('include', { project_id: 'scarf-id', name: '', sort_key: 'a1' })
    nameField(1).should('have.focus').type('Forest').blur()
    cy.wait('@save').its('request.body').should('deep.equal', { name: 'Forest' })
  })

  it('says when a palette cannot be added or loaded', () => {
    showPalettes([])
    cy.intercept('POST', paletteRequests, { statusCode: 400, body: {} })
    list('Color palettes').contains('button', 'Add palette').click()
    list('Color palettes').contains('[role=alert]', 'could not be added')
    cy.intercept('GET', paletteRequests, { statusCode: 400, body: {} })
    mountApp('/projects/scarf-id')
    list('Color palettes').contains('[role=alert]', 'could not be loaded')
  })

  it('adds a custom color, with the palette in view', () => {
    showPalettes([dusk], [makeSwatch(indigo, 'a0')])
    cy.intercept('POST', addSwatchRequests, { body: '"new-id"' }).as('add')
    card().find('[aria-label="Add color"]').click()
    cy.contains('dialog', 'Dusk')
    pickColor('#7c8b6f')
    cy.contains('dialog label', 'Name').find('input').type('Sage')
    cy.contains('dialog label', 'Fiber').find('select').select('Wool')
    cy.contains('dialog button', 'Add color').click()
    cy.wait('@add').then(({ request }) => {
      expect(request.body).to.include({ to_palette_id: dusk.id, swatch_sort_key: 'a1' })
      expect(request.body.custom_fields).to.include({ hex: '#7C8B6F' })
    })
    cy.wait('@yarns')
    cy.get('dialog').should('not.exist')
  })

  it('adds a library yarn that is not in the palette yet', () => {
    showPalettes([{ ...dusk, name: '' }])
    cy.intercept('POST', addSwatchRequests, { statusCode: 400, body: {} }).as('add')
    card().find('[aria-label="Add color"]').click()
    cy.contains('dialog', 'No colors yet')
    cy.contains('dialog [role=tab]', 'From library').click()
    cy.contains('dialog h4 button', 'Cotton 8/2').click()
    cy.contains('dialog li button', 'Rust').click()
    cy.wait('@add').its('request.body.from_library_yarn_id').should('equal', rust.id)
    cy.contains('dialog [role=alert]', 'could not be added')
    cy.contains('dialog button', 'Cancel').click()
    cy.get('dialog').should('not.exist')
  })

  it('shows which yarn a color is, and puts it in Final Design and Yarn options', () => {
    showPalettes([dusk], [makeSwatch(rust, 'a1'), makeSwatch(indigo, 'a0')])
    card().find('button[aria-label]').first().should('have.attr', 'aria-label', 'Indigo')
    cy.intercept('POST', yarnOptionRequests, { statusCode: 201 }).as('option')
    cy.intercept('POST', finalDesignRequests, {
      statusCode: 201,
      body: { sort_key: 'a0', yardage_role: YardageRole.warp, ends: null, picks: null },
    }).as('final')
    panel('Indigo').contains('Made Up Mill · Cotton 8/2').should('be.visible')
    panel('Indigo').contains('button', 'Add to Final Design').click()
    cy.wait(['@option', '@final'])
    panel('Indigo').contains('button', 'In Final Design')
    list('Yarn options').find('li').should('have.length', 2)
    list('Yarns').find('li').should('have.length', 2)
  })

  it('removes a library color at once, and asks first for one that would be lost', () => {
    cy.intercept('DELETE', swatchRequests, { statusCode: 204 }).as('remove')
    const sky = makeSwatch(makeYarn('Sky'), 'a1', { library_yarn: null, library_yarn_id: null })
    showPalettes([dusk], [makeSwatch(indigo, 'a0'), sky])
    cy.intercept('GET', projectYarnRequests, { body: [sky] })
    panel('Indigo').contains('button', 'Remove from palette').click()
    cy.wait('@remove')
      .its('request.query')
      .should('include', {
        palette_id: `eq.${dusk.id}`,
        project_yarn_id: `eq.project-${indigo.id}`,
      })
    swatch('Indigo').should('not.exist')
    panel('Sky').contains('button', 'Remove from palette').click()
    cy.intercept('GET', projectYarnRequests, { body: [] })
    cy.contains('dialog', 'Remove Sky?').should('contain', 'cannot be undone')
    cy.contains('dialog button', 'Remove from palette').click()
    cy.wait('@remove')
    swatch('Sky').should('not.exist')
  })

  it('says when a color cannot be removed', () => {
    cy.intercept('DELETE', swatchRequests, { statusCode: 400, body: {} })
    showPalettes([dusk], [makeSwatch(indigo, 'a0', { option: { sort_key: 'a0' } })])
    panel('Indigo').contains('button', 'Remove from palette').click()
    swatch('Indigo').parent().contains('[role=alert]', 'could not be removed')
  })

  it('tells Yarn options that a palette keeps the yarn', () => {
    showPalettes([dusk], [makeSwatch(indigo, 'a0', { option: { sort_key: 'a0' } })])
    cy.intercept('DELETE', yarnOptionRequests, { statusCode: 204 }).as('remove')
    list('Yarn options').find('[aria-label="Remove yarn"]').click()
    cy.contains('dialog', 'It stays in the color palettes that have it.')
    cy.contains('dialog button', 'Remove yarn').click()
    cy.wait('@remove')
    swatch('Indigo').should('exist')
  })

  it('deletes a palette after asking', () => {
    showPalettes([dusk, { ...moss, name: '' }], [makeSwatch(indigo, 'a0')])
    cy.intercept('DELETE', paletteRequests, { statusCode: 204 }).as('delete')
    card(1).find(deleteButton).click()
    cy.contains('dialog', 'Delete this palette?').should('contain', 'It has no colors yet.')
    cy.contains('dialog button', 'Cancel').click()
    card(0).find(deleteButton).click()
    cy.contains('dialog', 'Delete Dusk?').should('contain', 'only in this palette')
    cy.contains('dialog button', 'Delete palette').click()
    cy.wait('@delete').its('request.query.id').should('equal', `eq.${dusk.id}`)
    nameField().should('have.value', '')
  })

  it('moves a palette with the arrow keys', () => {
    showPalettes([moss, dusk])
    nameField().should('have.value', 'Dusk')
    card().find('[aria-label="Move palette"]').focus()
    cy.press(Cypress.Keyboard.Keys.SPACE)
    cy.contains('[aria-live]', 'Picked up from position 1.').should('exist')
    cy.press(Cypress.Keyboard.Keys.RIGHT)
    cy.contains('[aria-live]', 'Moved to position 2.').should('exist')
    cy.press(Cypress.Keyboard.Keys.SPACE)
    cy.wait('@save').its('request.body').should('deep.equal', { sort_key: 'a2' })
    nameField().should('have.value', 'Moss')
  })
})
