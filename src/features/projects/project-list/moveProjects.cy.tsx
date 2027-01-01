import { mountApp, projectRequests } from '../../../../cypress/support/mountApp'
import { ProjectStatus } from '../../../enums/projectStatus'
import { ProjectType } from '../../../enums/projectType'

const makeProject = (title: string, sortKey: string, details: object = {}) => ({
  id: title,
  title,
  type: ProjectType.weaving,
  status: ProjectStatus.planning,
  summary: '',
  project_date: null,
  fiber: null,
  favorite: false,
  sort_key: sortKey,
  weaving_details: null,
  ...details,
})

const { SPACE, LEFT, RIGHT } = Cypress.Keyboard.Keys

const grips = () => cy.get('button[aria-label="Move project"]')

/** Waits for the description, which the library adds once the grip can be used. */
const pickUp = (title: string) => {
  cy.contains('li', title).find('button[aria-label="Move project"][aria-describedby]').focus()
  cy.press(SPACE)
  shouldAnnounce('Picked up')
}

const shouldAnnounce = (message: string) => cy.contains('[aria-live]', message).should('exist')

const chip = (group: string, label: string) =>
  cy.contains('[role=group]', group).contains('button', label)

const shouldList = (...titles: string[]) =>
  cy.get('main').should(($main) => {
    const shownTitles = [...$main.find('h3')].map((heading) => heading.textContent)
    expect(shownTitles).to.deep.equal(titles)
  })

const showProjects = (...projects: ReturnType<typeof makeProject>[]) => {
  cy.intercept('GET', projectRequests, (request) => {
    request.reply(projects.toSorted((first, second) => (first.sort_key < second.sort_key ? -1 : 1)))
  }).as('load')
  cy.intercept('PATCH', projectRequests, (request) => {
    const id = String(request.query.id).replace('eq.', '')
    request.reply({
      body: Object.assign(
        projects.find((project) => project.id === id)!,
        request.body,
      ),
    })
  }).as('save')
  mountApp('/')
}

describe('Move projects', () => {
  beforeEach(() => {
    cy.viewport(1100, 900)
    localStorage.clear()
    sessionStorage.clear()
  })

  it('saves the new place, and shows the new order right away', () => {
    showProjects(makeProject('One', 'a0'), makeProject('Two', 'a1'), makeProject('Three', 'a2'))
    pickUp('Three')
    cy.press(LEFT)
    shouldAnnounce('Moved to position 2.')
    cy.press(SPACE)
    shouldList('One', 'Three', 'Two')
    cy.wait('@save').then(({ request }) => {
      expect(request.query.id).to.equal('eq.Three')
      expect(request.body).to.deep.equal({ sort_key: 'a0V' })
    })
    cy.contains('[role=status]', /^Saved$/).should('be.visible')
    shouldList('One', 'Three', 'Two')
    cy.contains('h1', 'My projects').should('be.visible')
  })

  it('keeps a move that could not be saved', () => {
    showProjects(makeProject('One', 'a0'), makeProject('Two', 'a1'))
    cy.intercept('PATCH', projectRequests, {
      statusCode: 400,
      body: { message: 'Made-up failure' },
    })
    pickUp('One')
    cy.press(RIGHT)
    shouldAnnounce('Moved to position 2.')
    cy.press(SPACE)
    cy.contains('[role=alert]', 'Not saved').should('be.visible')
    shouldList('Two', 'One')
  })

  it('puts a project next to the shown one while others are hidden', () => {
    showProjects(
      makeProject('One', 'a0', { favorite: true }),
      makeProject('Hidden', 'a1'),
      makeProject('Two', 'a2', { favorite: true }),
      makeProject('Three', 'a3', { favorite: true }),
    )
    cy.contains('button', 'Filters').click()
    chip('Status', 'Favorites').click()
    pickUp('Three')
    cy.press(LEFT)
    shouldAnnounce('Moved to position 2.')
    cy.press(SPACE)
    shouldList('One', 'Three', 'Two')
    chip('Status', 'Favorites').click()
    shouldList('One', 'Three', 'Hidden', 'Two')
  })

  it('moves only in manual order, and only when there is another project of its type', () => {
    showProjects(
      makeProject('One', 'a0'),
      makeProject('Two', 'a1'),
      makeProject('Yarn', 'a2', { type: ProjectType.spinning }),
    )
    grips().should('have.length', 2)
    cy.contains('li', 'Yarn').find('button[aria-label="Move project"]').should('not.exist')
    chip('Sort by', 'Date').click()
    grips().should('not.exist')
    chip('Sort by', 'Manual').click()
    grips().should('have.length', 2)
  })
})
