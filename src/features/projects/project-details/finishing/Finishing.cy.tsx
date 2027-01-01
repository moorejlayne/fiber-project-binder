import {
  cardRequests,
  dyeingDetailRequests,
  mountApp,
  projectRequests,
  spinningDetailRequests,
  weavingDetailRequests,
} from '../../../../../cypress/support/mountApp'
import { ProjectStatus } from '../../../../enums/projectStatus'
import { ProjectType } from '../../../../enums/projectType'
import { WeavingKind } from '../../../../enums/weavingKind'

const weavingDetails = {
  kind: WeavingKind.multiShaft,
  shafts: 8,
  tablet_count: null,
  holes_per_tablet: null,
  structure: '',
  wet_finishing: 'Warm soak.',
  pre_length_in: 74,
  pre_width_in: 15,
  post_length_in: null,
  post_width_in: null,
}

const runner = {
  id: 'runner-id',
  type: ProjectType.weaving as ProjectType,
  status: ProjectStatus.completed,
  title: 'Table runner',
  summary: '',
  description: '',
  project_date: null,
  fiber: null,
  fiber_size: '',
  fiber_details: '',
  favorite: false,
  weaving_details: weavingDetails as typeof weavingDetails | null,
  spinning_fibers: [],
  dyes: [],
  dyeing_steps: [],
}

const showProject = (project: typeof runner) => {
  let savedDetails = project.weaving_details ?? {
    ...weavingDetails,
    shafts: null,
    wet_finishing: '',
    pre_length_in: null,
    pre_width_in: null,
  }
  cy.intercept('GET', projectRequests, { body: [project] })
  cy.intercept('GET', cardRequests, { body: [] })
  cy.intercept('POST', weavingDetailRequests, (request) => {
    savedDetails = { ...savedDetails, ...request.body }
    request.reply({ body: savedDetails })
  }).as('save')
  mountApp('/projects/runner-id')
}

const field = (label: string) => cy.contains('label', label).find('input, textarea')

describe('Finishing', () => {
  beforeEach(() => cy.viewport(1100, 900))

  it('shows the finishing process and measurements, and saves edits', () => {
    showProject(runner)
    field('Wet finishing process').should('have.value', 'Warm soak.')
    // Three lines and the padding.
    field('Wet finishing process')
      .invoke('outerHeight')
      .should('be.closeTo', 3 * 21 + 8, 1)
    field('Pre-finish length (in)').should('have.value', '74')
    field('Pre-finish width (in)').should('have.value', '15')
    field('Post-finish length (in)').type('70.5')
    field('Post-finish width (in)').type('14.25')
    field('Pre-finish width (in)').clear()
    field('Wet finishing process').type(' Laid flat.')
    cy.contains('[role=status]', 'Saved')
    cy.get('@save.all').then((saves) => {
      const requests = saves as unknown as { request: { body: object } }[]
      const saved = Object.assign({}, ...requests.map(({ request }) => request.body))
      expect(saved).to.deep.equal({
        project_id: 'runner-id',
        post_length_in: 70.5,
        post_width_in: 14.25,
        pre_width_in: null,
        wet_finishing: 'Warm soak. Laid flat.',
      })
    })
    field('Post-finish width (in)').should('have.value', '14.25')
  })

  it('starts empty for a project without weaving details', () => {
    showProject({ ...runner, weaving_details: null })
    field('Wet finishing process').should('have.value', '')
    field('Pre-finish length (in)').should('have.value', '').type('30')
    cy.wait('@save')
      .its('request.body')
      .should('deep.equal', { project_id: 'runner-id', pre_length_in: 30 })
  })

  it('has only the process for spinning and dyeing', () => {
    cy.intercept('POST', spinningDetailRequests, (request) => {
      request.reply({ body: { wet_finishing: request.body.wet_finishing } })
    }).as('saveSpinning')
    cy.intercept('POST', dyeingDetailRequests, (request) => {
      request.reply({ body: { wet_finishing: request.body.wet_finishing } })
    }).as('saveDyeing')
    showProject({ ...runner, type: ProjectType.spinning })
    cy.contains('h3', 'Measurements').should('not.exist')
    field('Wet finishing process').should('have.value', '').type('Snap.')
    cy.wait('@saveSpinning')
      .its('request.body')
      .should('deep.equal', { project_id: 'runner-id', wet_finishing: 'Snap.' })
    field('Wet finishing process')
      .should('have.value', 'Snap.')
      .then(() => {
        showProject({ ...runner, type: ProjectType.dyeing })
        cy.contains('h3', 'Measurements').should('not.exist')
        field('Rinsing and fixing').type('Rinse until clear.')
        cy.wait('@saveDyeing')
          .its('request.body')
          .should('deep.equal', { project_id: 'runner-id', wet_finishing: 'Rinse until clear.' })
      })
  })
})
