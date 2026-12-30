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
}

beforeEach(() => {
  cy.viewport(1100, 900)
  localStorage.clear()
  sessionStorage.clear()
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

  describe('by weaving type', () => {
    const { multiShaft, tablet, inkle } = WeavingKind

    beforeEach(() => {
      showProjects([
        makeProject('Four shafts', makeWeaving(multiShaft, 4)),
        makeProject('Five shafts', makeWeaving(multiShaft, 5)),
        makeProject('Many shafts', makeWeaving(multiShaft, 17)),
        makeProject('Unknown shafts', makeWeaving(multiShaft, null)),
        // Both numbers were entered before the kind changed.
        makeProject('Belt', makeWeaving(inkle, 4, 4)),
        makeProject('Four holes', makeWeaving(tablet, 4, 4)),
        makeProject('Six holes', makeWeaving(tablet, null, 6)),
        makeProject('Yarn', { type: ProjectType.spinning }),
      ])
    })

    const shouldHaveFilter = (label: string, isShown: boolean) =>
      cy.contains('[role=group]', label).should(isShown ? 'be.visible' : 'not.exist')

    it('shows shafts only for multi-shaft, and holes only for tablet', () => {
      shouldHaveFilter('Shafts', false)
      shouldHaveFilter('Holes', false)
      chip('Weaving type', 'Inkle').click()
      shouldList('Belt')
      shouldHaveFilter('Shafts', false)
      shouldHaveFilter('Holes', false)
      chip('Weaving type', 'Tablet').click()
      shouldList('Belt', 'Four holes', 'Six holes')
      shouldHaveFilter('Shafts', false)
      shouldHaveFilter('Holes', true)
      chip('Weaving type', 'Multi-shaft').click()
      shouldHaveFilter('Shafts', true)
    })

    it('narrows each weaving type by its own number', () => {
      chip('Weaving type', 'Multi-shaft').click()
      shouldList('Four shafts', 'Five shafts', 'Many shafts', 'Unknown shafts')
      chip('Shafts', 'Up to 4').click()
      shouldList('Four shafts')
      chip('Shafts', '17+').click()
      shouldList('Four shafts', 'Many shafts')
      chip('Weaving type', 'Tablet').click()
      shouldList('Four shafts', 'Many shafts', 'Four holes', 'Six holes')
      chip('Holes', '5–6').click()
      shouldList('Four shafts', 'Many shafts', 'Six holes')
    })

    it('has a choice for each common number of holes', () => {
      showProjects(
        [2, 3, 4, 5, 6, 7].map((holes) =>
          makeProject(`${holes} holes`, makeWeaving(tablet, null, holes)),
        ),
      )
      const titlesByChoice = {
        2: ['2 holes'],
        3: ['3 holes'],
        4: ['4 holes'],
        '5–6': ['5 holes', '6 holes'],
        '7+': ['7 holes'],
      }
      chip('Weaving type', 'Tablet').click()
      for (const [choice, titles] of Object.entries(titlesByChoice)) {
        chip('Holes', choice).click()
        shouldList(...titles)
        chip('Holes', choice).click()
      }
    })

    it('forgets shafts and holes when their weaving type is no longer chosen', () => {
      chip('Weaving type', 'Multi-shaft').click()
      chip('Weaving type', 'Tablet').click()
      chip('Shafts', '5–8').click()
      chip('Holes', '4').click()
      shouldList('Five shafts', 'Four holes')
      chip('Weaving type', 'Multi-shaft').click()
      shouldList('Four holes')
      chip('Weaving type', 'Multi-shaft').click()
      chip('Shafts', '5–8').should('have.attr', 'aria-pressed', 'false')
      chip('Holes', '4').should('have.attr', 'aria-pressed', 'true')
      cy.contains('button', 'Clear filters').click()
      shouldHaveFilter('Holes', false)
      cy.get('h3').should('have.length', 8)
    })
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
