import { makeDye, makeStep, scarf } from '../../../../../cypress/support/madeUpProject'
import {
  cardRequests,
  dyeingDetailRequests,
  dyeingStepRequests,
  dyeRequests,
  mountApp,
  projectRequests,
} from '../../../../../cypress/support/mountApp'
import { DyeForm } from '../../../../enums/dyeForm'
import { DyeType } from '../../../../enums/dyeType'
import { FiberClass } from '../../../../enums/fiberClass'
import { MaterialFormat } from '../../../../enums/materialFormat'
import { ProjectStatus } from '../../../../enums/projectStatus'
import { ProjectType } from '../../../../enums/projectType'
import { defaultDyeingDetails } from '../../api/dyeing/dyeingSaving'

const soak = { ...makeStep('soak-id', 'Soak'), temperature: 'Warm', duration: '30 min' }
const simmer = { ...makeStep('simmer-id', '', 'a1'), description: 'Stir often' }

const openProject = (project: object = {}) => {
  cy.viewport(1100, 900)
  cy.intercept('GET', projectRequests, {
    body: [{ ...scarf, type: ProjectType.dyeing, dyeing_steps: [simmer, soak], ...project }],
  })
  cy.intercept('GET', cardRequests, { body: [] })
  mountApp('/projects/scarf-id')
}

const section = (title: string) => cy.contains('h2', title).closest('section')
const cardsIn = (title: string) => section(title).find('li')
const field = (label: string) => cy.contains('label', label).find('input, select')

/** Everything that the requests with this alias saved together. */
const getSaved = (alias: string) =>
  cy.get(`${alias}.all`).then((saves) => {
    const requests = saves as unknown as { request: { body: object } }[]
    return Object.assign({}, ...requests.map(({ request }) => request.body)) as object
  })

describe('What is dyed', () => {
  it('is saved as it is edited', () => {
    let savedDetails = defaultDyeingDetails
    cy.intercept('POST', dyeingDetailRequests, (request) => {
      savedDetails = { ...savedDetails, ...request.body }
      request.reply({ body: savedDetails })
    }).as('save')
    openProject()
    cy.contains('button', 'Details').click()
    field('Method').type('Ice dye')
    field('Dye type').select('Reactive dye')
    field('Format').select('Fabric')
    field('Fiber type').select('Cellulose')
    field('Dry weight (g)').type('180')
    cy.contains('[role=status]', /^Saved$/)
    getSaved('@save').should('deep.equal', {
      project_id: 'scarf-id',
      method: 'Ice dye',
      dye_type: DyeType.reactive,
      material_format: MaterialFormat.fabric,
      fiber_class: FiberClass.cellulose,
      dry_weight_g: 180,
    })
  })
})

describe('Dyes', () => {
  it('have their amount as a percentage, and the liquid only when mixed', () => {
    cy.intercept('PATCH', dyeRequests, { statusCode: 204 }).as('save')
    openProject({
      dyes: [makeDye('blue-id', 'Blue')],
      dyeing_details: { ...defaultDyeingDetails, dry_weight_g: 200 },
    })
    section('Dyes').should('not.contain', 'of fiber')
    field('Amount (g)').type('5')
    section('Dyes').should('contain', '2.5% of fiber')
    field('Brand').type('Made Up')
    cy.contains('label', 'Mixed with').should('not.exist')
    field('Applied').select('Mixed')
    field('Mixed with').type('Water')
    field('Liquid (ml)').type('300')
    section('Dyes').find('input[pattern]').clear().type('#123456')
    section('Dyes').find('input').first().type(' 2')
    cy.contains('[role=status]', /^Saved$/)
    getSaved('@save').should('deep.equal', {
      amount_g: 5,
      brand: 'Made Up',
      form: DyeForm.mixed,
      mixed_with: 'Water',
      liquid_ml: 300,
      hex: '#123456',
      name: 'Blue 2',
    })
  })

  it('can be added and deleted, and say when that fails', () => {
    cy.intercept('POST', dyeRequests, { statusCode: 400, body: {} })
    openProject()
    cy.contains('button', 'Add dye').click()
    cy.contains('[role=alert]', 'dye could not be added').then(() => {
      cy.intercept('POST', dyeRequests, { statusCode: 201 }).as('add')
      cy.intercept('DELETE', dyeRequests, { statusCode: 204 }).as('delete')
    })
    cy.contains('button', 'Add dye').click()
    cy.wait('@add').its('request.body').should('include', {
      project_id: 'scarf-id',
      form: DyeForm.dry,
    })
    cy.focused().should('have.attr', 'placeholder', 'Dye name or number')
    section('Dyes').find('button[aria-label="Delete dye"]').click()
    cy.contains('dialog', 'Delete this dye?').contains('button', 'Delete dye').click()
    cy.wait('@delete')
    cardsIn('Dyes').should('have.length', 1)
  })
})

describe('Steps', () => {
  it('are planned in order, and can be moved', () => {
    cy.intercept('PATCH', dyeingStepRequests, { statusCode: 204 }).as('save')
    openProject()
    cardsIn('Steps')
      .eq(0)
      .should('contain', '1.')
      .find('input')
      .first()
      .should('have.value', 'Soak')
    cardsIn('Steps').eq(1).find('input').first().type('Simmer')
    cardsIn('Steps').eq(1).find('textarea').type('!')
    cardsIn('Steps').eq(1).contains('label', 'Temp.').find('input').type('185 °F')
    cardsIn('Steps').eq(1).contains('label', 'Time').find('input').type('1 h')
    cy.contains('[role=status]', /^Saved$/)
    getSaved('@save').should('deep.equal', {
      name: 'Simmer',
      description: 'Stir often!',
      temperature: '185 °F',
      duration: '1 h',
    })
    cy.get('button[aria-label="Move step"][aria-describedby]').eq(0).focus()
    cy.press(Cypress.Keyboard.Keys.SPACE)
    cy.contains('[aria-live]', 'Picked up from position 1.').should('exist')
    cy.press(Cypress.Keyboard.Keys.RIGHT)
    cy.contains('[aria-live]', 'Moved to position 2.').should('exist')
    cy.press(Cypress.Keyboard.Keys.SPACE)
    cardsIn('Steps').eq(1).find('input').first().should('have.value', 'Soak')
    cy.contains('[role=status]', /^Saved$/)
    getSaved('@save').should('include', { sort_key: 'a2' })
  })

  it('are checked off in the Progress Log, with what happened', () => {
    cy.intercept('PATCH', dyeingStepRequests, { statusCode: 204 }).as('save')
    openProject({ status: ProjectStatus.inProgress })
    cardsIn('Steps').should('have.length', 2)
    cardsIn('Steps').eq(0).should('contain', '1. Soak').and('contain', 'Warm · 30 min')
    cardsIn('Steps').eq(1).should('contain', '2. Unnamed step').and('contain', 'Stir often')
    cardsIn('Steps').eq(0).find('input[type=checkbox]').click().should('be.checked')
    cardsIn('Steps').eq(0).find('textarea').type('Took an hour')
    cy.contains('[role=status]', /^Saved$/)
    getSaved('@save').should('deep.equal', { is_done: true, outcome: 'Took an hour' })
  })

  it('are added on the Planning tab', () => {
    openProject({ status: ProjectStatus.inProgress, dyeing_steps: [] })
    section('Steps').should('contain', 'Add them on the Planning tab')
    cy.intercept('POST', dyeingStepRequests, { statusCode: 201 }).as('add')
    cy.contains('[role=tab]', 'Planning').click()
    cy.contains('button', 'Add step').click()
    cy.wait('@add').its('request.body').should('include', { is_done: false, outcome: '' })
    cy.focused().should('have.attr', 'placeholder', 'Such as Mordant or Dye')
  })
})
