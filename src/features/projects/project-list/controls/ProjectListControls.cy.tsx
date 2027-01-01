import { mountApp, projectRequests } from '../../../../../cypress/support/mountApp'
import { Fiber } from '../../../../enums/fiber'
import { ProjectStatus } from '../../../../enums/projectStatus'
import { ProjectType } from '../../../../enums/projectType'
import { WeavingKind } from '../../../../enums/weavingKind'

const makeProject = (title: string, details: object = {}) => ({
  id: title,
  title,
  type: ProjectType.weaving,
  status: ProjectStatus.planning,
  summary: '',
  project_date: null,
  fiber: null,
  favorite: false,
  weaving_details: null,
  ...details,
})

const makeWeaving = (kind: WeavingKind, shafts: number | null, holes: number | null = null) => ({
  weaving_details: { kind, shafts, holes_per_tablet: holes },
})

const chip = (group: string, label: string) =>
  cy.contains('[role=group]', group).contains('button', label)

const shouldList = (...titles: string[]) =>
  cy.get('main').should(($main) => {
    const shownTitles = [...$main.find('h3')].map((heading) => heading.textContent)
    expect(shownTitles).to.deep.equal(titles)
  })

const showProjects = (projects: object[]) => {
  cy.intercept('GET', projectRequests, { body: projects })
  mountApp('/')
  if (projects.length > 0) cy.contains('button', 'Filters').click()
}

beforeEach(() => {
  cy.viewport(1100, 900)
  localStorage.clear()
  sessionStorage.clear()
})

describe('The filters', () => {
  for (const [device, width] of [
    ['phone', 402],
    ['computer', 1100],
  ] as const)
    it(`are hidden until asked on a ${device}, and say how many are on`, () => {
      cy.viewport(width, 800)
      cy.intercept('GET', projectRequests, {
        body: [makeProject('Runner'), makeProject('Rug', { fiber: Fiber.wool })],
      })
      mountApp('/')
      chip('Sort by', 'Date').should('be.visible')
      chip('Fiber', 'Wool').should('not.be.visible')
      cy.contains('button', 'Filters').click()
      cy.contains('button', 'Filters').should('have.attr', 'aria-expanded', 'true')
      chip('Fiber', 'Wool').click()
      chip('Status', 'Planning').click()
      cy.contains('button', 'Filters (2)').click()
      chip('Fiber', 'Wool').should('not.be.visible')
      shouldList('Rug')
      cy.contains('button', 'Clear filters').click()
      shouldList('Runner', 'Rug')
      cy.contains('button', 'Clear filters').should('be.visible').and('be.disabled')
    })

  it('start below their label on a phone', () => {
    cy.viewport(402, 800)
    showProjects([makeProject('Runner')])
    for (const [group, label] of [
      ['Status', 'Favorites'],
      ['Sort by', 'Manual'],
    ] as const)
      cy.contains('[role=group] > span', group).then((groupLabel) => {
        const { left, bottom } = groupLabel.get(0).getBoundingClientRect()
        chip(group, label).then((button) => {
          const box = button.get(0).getBoundingClientRect()
          expect(box.left).to.equal(left)
          expect(box.top).to.be.at.least(bottom)
        })
      })
  })
})

describe('Sort projects', () => {
  const projects = [
    makeProject('Runner', { status: ProjectStatus.completed, project_date: '2026-08-12' }),
    makeProject('Towels', { fiber: Fiber.wool, favorite: true }),
    makeProject('Scarf', {
      status: ProjectStatus.inProgress,
      project_date: '2027-01-05',
      fiber: Fiber.cotton,
    }),
    makeProject('Rug', { favorite: true, fiber: Fiber.cotton, project_date: '2025-02-01' }),
  ]

  it('starts in manual order, and puts projects without a value last', () => {
    showProjects(projects)
    chip('Sort by', 'Manual').should('have.attr', 'aria-pressed', 'true')
    shouldList('Runner', 'Towels', 'Scarf', 'Rug')
    chip('Sort by', 'Date').click()
    shouldList('Scarf', 'Runner', 'Rug', 'Towels')
    chip('Sort by', 'Favorites').click()
    shouldList('Towels', 'Rug', 'Runner', 'Scarf')
    chip('Sort by', 'Fiber').click()
    shouldList('Scarf', 'Rug', 'Towels', 'Runner')
    chip('Sort by', 'Status').click()
    shouldList('Towels', 'Rug', 'Scarf', 'Runner')
    chip('Sort by', 'Status').should('have.attr', 'aria-pressed', 'true')
    chip('Sort by', 'Manual').should('have.attr', 'aria-pressed', 'false').click()
    shouldList('Runner', 'Towels', 'Scarf', 'Rug')
  })

  it('sorts each type of project separately', () => {
    showProjects([
      makeProject('Old scarf', { project_date: '2025-01-01' }),
      makeProject('New yarn', { type: ProjectType.spinning, project_date: '2027-01-01' }),
      makeProject('New scarf', { project_date: '2026-01-01' }),
    ])
    chip('Sort by', 'Date').click()
    shouldList('New scarf', 'Old scarf', 'New yarn')
  })

  it('moves a project as soon as its status changes, before that is saved', () => {
    showProjects(projects)
    cy.intercept('PATCH', projectRequests, {
      statusCode: 400,
      body: { message: 'Made-up failure' },
    })
    chip('Sort by', 'Status').click()
    cy.contains('li', 'Towels').find('select').select('Completed')
    shouldList('Rug', 'Scarf', 'Runner', 'Towels')
  })
})

describe('Sort by shafts or holes', () => {
  const { multiShaft, tablet } = WeavingKind
  const projects = [
    makeProject('Unknown shafts', makeWeaving(multiShaft, null)),
    makeProject('Sixteen shafts', makeWeaving(multiShaft, 16)),
    makeProject('Four shafts', makeWeaving(multiShaft, 4)),
    // The shafts were entered before the kind changed.
    makeProject('Six holes', makeWeaving(tablet, 2, 6)),
    makeProject('Two holes', makeWeaving(tablet, null, 2)),
    makeProject('Unknown holes', makeWeaving(tablet, null)),
  ]

  const shouldOffer = (...labels: string[]) =>
    cy.contains('[role=group]', 'Sort by').should(($group) => {
      const shownLabels = [...$group.find('button')].map((button) => button.textContent)
      expect(shownLabels.slice(5)).to.deep.equal(labels)
    })

  it('offers each only while its weaving type is chosen, without moving the projects', () => {
    showProjects(projects)
    shouldOffer()
    cy.contains('h2', 'Weaving').then(($heading) => {
      const { top } = $heading[0]!.getBoundingClientRect()
      chip('Weaving type', 'Tablet').click()
      shouldOffer('Holes')
      chip('Weaving type', 'Multi-shaft').click()
      shouldOffer('Shafts', 'Holes')
      cy.contains('h2', 'Weaving').should(($movedHeading) => {
        expect($movedHeading[0]!.getBoundingClientRect().top).to.equal(top)
      })
    })
  })

  it('puts the fewest first, and projects without a number last', () => {
    showProjects(projects)
    chip('Weaving type', 'Multi-shaft').click()
    chip('Sort by', 'Shafts').click()
    shouldList('Four shafts', 'Sixteen shafts', 'Unknown shafts')
    chip('Weaving type', 'Tablet').click()
    shouldList(
      'Four shafts',
      'Sixteen shafts',
      'Unknown shafts',
      'Six holes',
      'Two holes',
      'Unknown holes',
    )
    chip('Sort by', 'Holes').click()
    shouldList(
      'Two holes',
      'Six holes',
      'Unknown shafts',
      'Sixteen shafts',
      'Four shafts',
      'Unknown holes',
    )
  })

  it('goes back to manual order when its weaving type is no longer chosen', () => {
    showProjects(projects)
    chip('Weaving type', 'Tablet').click()
    chip('Sort by', 'Holes').click()
    shouldList('Two holes', 'Six holes', 'Unknown holes')
    cy.contains('button', 'Clear filters').click()
    shouldOffer()
    chip('Sort by', 'Manual').should('have.attr', 'aria-pressed', 'true')
    cy.get('h3').first().should('have.text', 'Unknown shafts')
  })
})

describe('Filter projects', () => {
  it('shows projects that match any choice of a filter, and every filter', () => {
    showProjects([
      makeProject('Runner', { status: ProjectStatus.completed, fiber: Fiber.cotton }),
      makeProject('Towels', { favorite: true, fiber: Fiber.wool }),
      makeProject('Scarf', { status: ProjectStatus.inProgress, fiber: Fiber.wool }),
    ])
    cy.contains('button', 'Clear filters').should('be.disabled')
    chip('Status', 'Completed').click()
    shouldList('Runner')
    chip('Status', 'Favorites').click()
    shouldList('Runner', 'Towels')
    chip('Fiber', 'Wool').click()
    shouldList('Towels')
    chip('Status', 'Favorites').click()
    shouldList()
    cy.contains('[role=status]', 'No projects match').should('be.visible')
    cy.contains('button', 'Clear filters').click()
    shouldList('Runner', 'Towels', 'Scarf')
    chip('Fiber', 'Wool').should('have.attr', 'aria-pressed', 'false')
  })

  it('filters by weaving type', () => {
    showProjects([
      makeProject('Scarf'),
      makeProject('Belt', makeWeaving(WeavingKind.inkle, null)),
      makeProject('Band', makeWeaving(WeavingKind.tablet, null)),
      makeProject('Yarn', { type: ProjectType.spinning }),
    ])
    chip('Weaving type', 'Multi-shaft').click()
    shouldList('Scarf')
    chip('Weaving type', 'Tablet').click()
    shouldList('Scarf', 'Band')
  })

  it('filters by type only when there are several', () => {
    showProjects([
      makeProject('Scarf'),
      makeProject('Yarn', { type: ProjectType.spinning }),
      makeProject('Swatches', { type: ProjectType.dyeing }),
    ])
    chip('Project type', 'Spinning').click()
    shouldList('Yarn')
    cy.contains('h2', 'Weaving').should('not.exist')
    cy.then(() => sessionStorage.clear())
    showProjects([makeProject('Scarf')])
    shouldList('Scarf')
    cy.contains('[role=group]', 'Project type').should('not.exist')
  })

  it('has no filters without projects', () => {
    showProjects([])
    cy.contains('No projects yet.').should('be.visible')
    cy.get('[role=group]').should('not.exist')
  })
})

describe('Remembered choices', () => {
  const projects = [
    makeProject('Runner'),
    makeProject('Towels', { favorite: true }),
    makeProject('Scarf', { favorite: true, status: ProjectStatus.completed }),
  ]

  it('keeps the sort order between visits, and filters until the tab closes', () => {
    showProjects(projects)
    chip('Sort by', 'Favorites').click()
    chip('Status', 'Planning').click()
    shouldList('Towels', 'Runner')
    showProjects(projects)
    shouldList('Towels', 'Runner')
    chip('Status', 'Planning').should('have.attr', 'aria-pressed', 'true')
    // As when the tab closes.
    cy.then(() => sessionStorage.clear())
    showProjects(projects)
    shouldList('Towels', 'Scarf', 'Runner')
  })

  it('ignores stored choices that no longer exist', () => {
    localStorage.setItem('projectList.sort', 'color')
    sessionStorage.setItem('projectList.filter.status', 'abandoned,completed')
    showProjects(projects)
    shouldList('Scarf')
    chip('Sort by', 'Manual').should('have.attr', 'aria-pressed', 'true')
  })
})
