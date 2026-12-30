import {
  cardRequests,
  mountApp,
  projectRequests,
  weavingDetailRequests,
} from '../../../../../cypress/support/mountApp'
import { ProjectStatus } from '../../../../enums/projectStatus'
import { ProjectType } from '../../../../enums/projectType'
import { WeavingKind } from '../../../../enums/weavingKind'
import { defaultWeavingDetails, type WeavingDetails } from '../../api/projectSaving'

const towelDetails: WeavingDetails = {
  ...defaultWeavingDetails,
  total_ends: 360,
  sett_epi: 18,
  picks_per_project: 1800,
  ppi: 20,
  project_count: 2,
  fringe_per_project_in: 10,
  sampling_in: 10,
  loom_waste_in: 30,
  length_take_up_pct: 5,
  width_take_up_pct: 10,
  length_shrinkage_pct: 8,
  width_shrinkage_pct: 5,
}

const showProject = (
  weavingDetails: WeavingDetails | null,
  type: ProjectType = ProjectType.weaving,
) => {
  let savedDetails = weavingDetails ?? defaultWeavingDetails
  cy.intercept('GET', projectRequests, {
    body: [
      {
        id: 'towels-id',
        type,
        status: ProjectStatus.planning,
        title: 'Towels',
        summary: '',
        description: '',
        project_date: null,
        fiber: null,
        fiber_size: '',
        fiber_details: '',
        favorite: false,
        weaving_details: weavingDetails,
      },
    ],
  })
  cy.intercept('GET', cardRequests, { body: [] })
  cy.intercept('POST', weavingDetailRequests, (request) => {
    savedDetails = { ...savedDetails, ...request.body }
    request.reply({ body: savedDetails })
  }).as('save')
  mountApp('/projects/towels-id')
}

const field = (label: string) => cy.contains('label', label).find('input')
const result = (label: string) => cy.contains('dt', label).next('dd')

describe('Calculations', () => {
  beforeEach(() => cy.viewport(1100, 1200))

  it('shows the inputs and results', () => {
    showProject(towelDetails)
    field('Sett (epi)').should('have.value', '18')
    field('Width shrinkage (%)').should('have.value', '5')
    result('Total warp length').should('have.text', '250 in (6.9 yd)')
    result('Warp yarn').should('have.text', '2,500 yd')
    result('Weft yarn').should('have.text', '2,345.7 yd')
    result('Total yarn').should('have.text', '4,845.7 yd')
    result('Final length per project').should('have.text', '92 in')
    result('Final width').should('have.text', '17.1 in')
  })

  it('updates the results while typing, and saves the number', () => {
    showProject(towelDetails)
    cy.contains('h2', 'Final Design').then((heading) => {
      const topBefore = heading.position().top
      field('Loom waste (in)').clear()
      result('Total warp length').should('have.text', 'Needs Loom waste (in)')
      cy.contains('h2', 'Final Design').should((headingAfter) =>
        expect(headingAfter.position().top).to.equal(topBefore),
      )
    })
    field('Loom waste (in)').type('48')
    result('Total warp length').should('have.text', '268 in (7.4 yd)')
    cy.contains('[role=status]', 'Saved')
    cy.get('@save.all').then((saves) => {
      const requests = saves as unknown as { request: { body: object } }[]
      expect(requests.at(-1)?.request.body).to.deep.equal({
        project_id: 'towels-id',
        loom_waste_in: 48,
      })
    })
  })

  it('says what is missing, for a project without weaving details', () => {
    showProject(null)
    result('Final width').should('have.text', 'Needs 4 more numbers')
    field('Total ends').type('360')
    field('Sett (epi)').type('18')
    result('Final width').should('have.text', 'Needs Width take-up (%) and Width shrinkage (%)')
  })

  it('refuses a percentage or sett that leaves no answer', () => {
    showProject(towelDetails)
    field('Width take-up (%)').type('{selectall}100')
    field('Width take-up (%)').should('match', ':invalid').blur()
    // 10 is the last allowed number on the way to 100.
    field('Width take-up (%)').should('have.value', '10')
    field('Sett (epi)').type('{selectall}0').should('match', ':invalid').blur()
    field('Sett (epi)').should('have.value', '18')
    result('Final width').should('have.text', '17.1 in')
  })

  it('explains total ends only for tablet weaving', () => {
    showProject({ ...towelDetails, kind: WeavingKind.tablet })
    cy.contains('= tablets × holes').should('be.visible')
    cy.contains('label', 'Kind').find('select').select('Inkle')
    cy.contains('= tablets × holes').should('not.exist')
  })

  it('is only for weaving', () => {
    showProject(null, ProjectType.spinning)
    cy.contains('h2', 'Final Design').should('exist')
    cy.contains('h2', 'Calculations').should('not.exist')
  })
})
