import { makeProjectYarn, makeYarn } from '../../../../../../cypress/support/madeUpYarn'
import {
  addFinalDesignYarnRequests,
  cardRequests,
  finalDesignRequests,
  libraryRequests,
  mountApp,
  projectRequests,
  projectYarnRequests,
} from '../../../../../../cypress/support/mountApp'
import { ProjectStatus } from '../../../../../enums/projectStatus'
import { ProjectType } from '../../../../../enums/projectType'
import { YardageRole } from '../../../../../enums/yardageRole'
import { defaultWeavingDetails } from '../../../api/projectSaving'
import type { ProjectYarn } from '../../../api/yarns/yarnQueries'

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
  // 100 inches of warp for each of 200 ends, and 500 picks of 10 inches.
  weaving_details: {
    ...defaultWeavingDetails,
    total_ends: 200,
    sett_epi: 20,
    length_on_loom_in: 50,
    ppi: 10,
    project_count: 1,
    fringe_per_project_in: 20,
    sampling_in: 0,
    loom_waste_in: 30,
    length_take_up_pct: 0,
    width_take_up_pct: 0,
  },
}

const indigo = makeYarn('Indigo')
const rust = makeYarn('Rust')
const entry = { sort_key: 'a0', yardage_role: YardageRole.warp, ends: null, picks: null }

const showYarns = (yarns: ProjectYarn[], project: object = scarf) => {
  cy.viewport(1100, 900)
  cy.intercept('GET', projectRequests, { body: [project] })
  cy.intercept('GET', cardRequests, { body: [] })
  cy.intercept('GET', libraryRequests, { body: [indigo, rust] })
  cy.intercept('GET', projectYarnRequests, { body: yarns }).as('load')
  cy.intercept('PATCH', finalDesignRequests, { statusCode: 204 }).as('save')
  mountApp('/projects/scarf-id')
  cy.wait('@load')
}
const list = (title: string) => cy.contains('h3', title).closest('section')
const finalYarns = () => list('Yarns')
const card = (title: string, position = 0) => list(title).find('li').eq(position)
const field = (label: string) => card('Yarns').contains('label', label).find('input, select')

describe('Final Design yarns', () => {
  it('are chosen in Yarn options, which then cannot remove them', () => {
    cy.intercept('POST', finalDesignRequests, {
      statusCode: 201,
      body: { ...entry, sort_key: 'a1' },
    }).as('add')
    cy.intercept('DELETE', finalDesignRequests, { statusCode: 204 }).as('remove')
    showYarns([
      makeProjectYarn(indigo, 'a0'),
      makeProjectYarn(rust, 'a1', { final_design: { ...entry } }),
    ])
    card('Yarn options').contains('button', 'Add to Final Design').click()
    cy.wait('@add')
      .its('request.body')
      .should('deep.equal', {
        project_yarn_id: `project-${indigo.id}`,
        sort_key: 'a1',
      })
    card('Yarn options')
      .contains('button', 'In Final Design')
      .should('have.attr', 'aria-pressed', 'true')
    card('Yarn options')
      .find('[aria-label="Remove yarn (take it out of Final Design first)"]')
      .should('be.disabled')
    card('Yarns', 1).contains('label', 'Color name').find('input').should('have.value', 'Indigo')

    card('Yarns', 1).contains('button', 'Remove from Final Design').click()
    cy.wait('@remove')
      .its('request.query.project_yarn_id')
      .should('equal', `eq.project-${indigo.id}`)
    card('Yarn options').contains('button', 'Add to Final Design')
    card('Yarn options').find('[aria-label="Remove yarn"]').should('be.enabled')
  })

  it('show an edit in both lists', () => {
    cy.intercept('PATCH', projectYarnRequests, { statusCode: 204 })
    showYarns([makeProjectYarn(indigo, 'a0', { final_design: entry })])
    card('Yarns').contains('label', 'Color name').find('input').type(' deep')
    card('Yarn options')
      .contains('label', 'Color name')
      .find('input')
      .should('have.value', 'Indigo deep')
  })

  it('work out the yards from the ends and picks', () => {
    showYarns([makeProjectYarn(indigo, 'a0', { final_design: entry })])
    card('Yarns').should('not.contain', 'Picks')
    field('Ends').type('72').blur()
    card('Yarns').should('contain', '200 yd')
    field('Used for').select('Both')
    // The use and the ends share a line.
    field('Used for').then((useFields) => {
      field('Ends').should((endsFields) => {
        const { top, bottom } = useFields.get(0).getBoundingClientRect()
        expect(endsFields.get(0).getBoundingClientRect().top).to.be.within(top - 4, bottom)
      })
    })
    field('Picks/project').type('180').blur()
    card('Yarns').should('contain', '50 yd')
    field('Used for').select('Weft')
    card('Yarns').should('not.contain', '200 yd')
    cy.contains('[role=status]', /^Saved$/).should('be.visible')
    cy.get('@save.all').then((saves) => {
      const requests = saves as unknown as { request: { body: object } }[]
      expect(Object.assign({}, ...requests.map(({ request }) => request.body))).to.deep.equal({
        ends: 72,
        picks: 180,
        yardage_role: YardageRole.weft,
      })
    })
  })

  it('say which numbers are missing', () => {
    showYarns([makeProjectYarn(indigo, 'a0', { final_design: { ...entry, ends: 72 } })], {
      ...scarf,
      weaving_details: { ...scarf.weaving_details, loom_waste_in: null },
    })
    card('Yarns').contains('Needs Loom waste (in) in Calculations').should('not.be.visible')
    card('Yarns').contains('button', '? yd').focus()
    card('Yarns').contains('Needs Loom waste (in) in Calculations').should('be.visible')
  })

  it('ask before removing one loses its numbers', () => {
    cy.intercept('DELETE', finalDesignRequests, { statusCode: 204 }).as('remove')
    showYarns([makeProjectYarn(indigo, 'a0', { final_design: { ...entry, ends: 72 } })])
    card('Yarn options').contains('button', 'In Final Design').click()
    cy.contains('dialog', 'Remove Indigo from Final Design?').should('contain', 'ends and picks')
    cy.contains('dialog button', 'Remove from Final Design').click()
    cy.wait('@remove')
    finalYarns().find('li').should('have.length', 1)
  })

  it('say when the change fails', () => {
    cy.intercept('POST', finalDesignRequests, { statusCode: 400, body: {} })
    showYarns([makeProjectYarn(indigo, 'a0')])
    card('Yarn options').contains('button', 'Add to Final Design').click()
    card('Yarn options').contains('[role=alert]', 'could not be changed')
  })

  it('can be picked there, also from Yarn options', () => {
    cy.intercept('POST', addFinalDesignYarnRequests, { body: '"new-id"' }).as('add')
    showYarns([makeProjectYarn(indigo, 'a0')])
    finalYarns().contains('button', 'Add yarn').click()
    cy.contains('dialog h4 button', 'Cotton 8/2').click()
    cy.contains('dialog li button', 'Indigo').click()
    cy.wait('@add').its('request.body').should('include', {
      from_library_yarn_id: indigo.id,
      option_sort_key: 'a1',
      final_sort_key: 'a0',
    })
    cy.get('dialog').should('not.exist')
  })

  it('move with the arrow keys', () => {
    showYarns([
      makeProjectYarn(indigo, 'a0', { final_design: { ...entry, ends: 72 } }),
      makeProjectYarn(rust, 'a1', { final_design: { ...entry, sort_key: 'a1' } }),
    ])
    card('Yarns').find('[aria-label="Move yarn"]').focus()
    cy.press(Cypress.Keyboard.Keys.SPACE)
    cy.contains('[aria-live]', 'Picked up from position 1.').should('exist')
    cy.press(Cypress.Keyboard.Keys.RIGHT)
    cy.contains('[aria-live]', 'Moved to position 2.').should('exist')
    cy.press(Cypress.Keyboard.Keys.SPACE)
    cy.wait('@save').its('request.body.sort_key').should('equal', 'a2')
    card('Yarns', 1).contains('label', 'Ends').find('input').should('have.value', '72')
  })
})
