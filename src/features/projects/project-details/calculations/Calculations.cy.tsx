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
        spinning_fibers: [],
        dyes: [],
        dyeing_steps: [],
      },
    ],
  })
  cy.intercept('GET', cardRequests, { body: [] })
  cy.intercept('POST', weavingDetailRequests, (request) => {
    savedDetails = { ...savedDetails, ...request.body }
    request.reply({ body: savedDetails })
  }).as('save')
  mountApp('/projects/towels-id')
  if (type === ProjectType.weaving) cy.contains('button', 'Calculations').click()
}

const field = (label: string) => cy.contains('label', label).find('input')
const result = (label: string) => cy.contains('dt', label).next('dd')

describe('Calculations', () => {
  beforeEach(() => cy.viewport(1100, 1200))

  it('starts hidden, and shows and hides when its title is pressed', () => {
    // This presses the title once.
    showProject(towelDetails)
    cy.contains('h2 button', 'Calculations').should('have.attr', 'aria-expanded', 'true')
    field('Total ends').should('be.visible')
    cy.contains('h2 button', 'Calculations').click()
    cy.contains('h2 button', 'Calculations').should('have.attr', 'aria-expanded', 'false')
    cy.contains('label', 'Total ends').should('not.exist')
    cy.contains('dt', 'Total warp length').should('not.exist')
  })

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

  it('wraps what is missing on a phone, rather than widening the page', () => {
    cy.viewport(375, 700)
    showProject({
      ...towelDetails,
      length_on_loom_in: null,
      picks_per_project: null,
      project_count: null,
    })
    result('Total warp length').should('contain', 'Needs Length of project on loom (in) and Total')
    cy.document().should(({ documentElement }) => {
      expect(documentElement.scrollWidth).to.equal(documentElement.clientWidth)
    })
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

  it('works out the picks from the length on the loom, and back', () => {
    const lengthField = () => field('Length of project on loom (in)')
    const picksField = () => field('Picks per project')
    showProject(towelDetails)
    lengthField().should('have.value', '90').and('have.css', 'font-style', 'italic')
    picksField().should('have.css', 'font-style', 'normal')

    lengthField().type('{selectall}100').should('have.css', 'font-style', 'normal')
    picksField().should('have.value', '2000').and('have.css', 'font-style', 'italic')
    // (100 + 10) × 0.92
    result('Final length per project').should('have.text', '101.2 in')
    field('Picks per inch (ppi)').type('{selectall}10')
    lengthField().should('have.value', '100')
    picksField().should('have.value', '1000')
    // Clearing a calculated number changes nothing, so it comes back.
    picksField().clear().blur().should('have.value', '1000')

    cy.contains('[role=status]', 'Saved')
    cy.get('@save.all').then((saves) => {
      const requests = saves as unknown as { request: { body: object } }[]
      const saved = Object.assign({}, ...requests.map(({ request }) => request.body))
      expect(saved).to.deep.equal({
        project_id: 'towels-id',
        length_on_loom_in: 100,
        picks_per_project: null,
        ppi: 10,
      })
    })
  })

  it('works out the ends from the width on the loom, and back', () => {
    const widthField = () => field('Width of project on loom (in)')
    const endsField = () => field('Total ends')
    showProject({ ...towelDetails, total_ends: null, width_on_loom_in: 20 })
    endsField().should('have.value', '360').and('have.css', 'font-style', 'italic')
    endsField().type('{selectall}400')
    // 400 ÷ 18, to two decimals.
    widthField().should('have.value', '22.22').and('have.css', 'font-style', 'italic')
  })

  for (const kind of [WeavingKind.multiShaft, WeavingKind.tablet])
    it(`spaces the three columns equally, for ${kind}`, () => {
      showProject({ ...towelDetails, kind })
      const boxOf = (element: JQuery) => element.get(0).getBoundingClientRect()
      field('Sett (epi)').then((firstColumnInput) => {
        field('Loom waste (in)').then((secondColumnInput) => {
          cy.contains('label', 'Loom waste (in)').then((secondColumnLabel) => {
            cy.contains('th', 'Length').then((tableTitle) => {
              const firstGap = boxOf(secondColumnLabel).left - boxOf(firstColumnInput).right
              const secondGap = boxOf(tableTitle).left - boxOf(secondColumnInput).right
              expect(firstGap).to.be.closeTo(secondGap, 1)
            })
          })
        })
      })
    })

  it('keeps take-up and shrinkage beside the other inputs', () => {
    showProject(towelDetails)
    field('Length of project on loom (in)').then((loomField) => {
      cy.contains('th', 'Take-up (%)').should((heading) => {
        const loomBox = loomField.get(0).getBoundingClientRect()
        const headingBox = heading.get(0).getBoundingClientRect()
        expect(headingBox.top).to.be.lessThan(loomBox.bottom)
        expect(headingBox.left).to.be.greaterThan(loomBox.right)
      })
    })
  })

  it('says what is missing, for a project without weaving details', () => {
    showProject(null)
    result('Final width').should('have.text', 'Needs 3 more numbers')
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
    cy.contains('Total ends (tablets × holes)').should('be.visible')
    cy.contains('button', 'Details').click()
    cy.contains('label', 'Kind').find('select').select('Inkle')
    cy.contains('Total ends (tablets × holes)').should('not.exist')
  })

  it('is only for weaving', () => {
    showProject(null, ProjectType.spinning)
    cy.contains('button', 'Add note').should('exist')
    cy.contains('h2', 'Calculations').should('not.exist')
  })
})
