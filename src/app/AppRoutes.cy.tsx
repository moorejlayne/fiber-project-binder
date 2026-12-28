import { MemoryRouter } from 'react-router'
import { ProjectStatus } from '../enums/projectStatus'
import { ProjectType } from '../enums/projectType'
import { AppRoutes } from './AppRoutes'
import { DataProvider } from './DataProvider'

// Every Supabase request is answered here, so these tests need no database.
const projectRequests = 'http://127.0.0.1:54321/rest/v1/projects*'

const scarf = {
  id: 'scarf-id',
  type: ProjectType.weaving,
  status: ProjectStatus.inProgress,
  title: 'Twill scarf',
}
const untitledDyeing = {
  id: 'dyeing-id',
  type: ProjectType.dyeing,
  status: ProjectStatus.planning,
  title: '',
}

const mountAt = (address: string) =>
  cy.mount(
    <DataProvider>
      <MemoryRouter initialEntries={[address]}>
        <AppRoutes />
      </MemoryRouter>
    </DataProvider>,
  )

describe('AppRoutes', () => {
  it('groups projects by type and leaves out types without any', () => {
    cy.intercept(projectRequests, { body: [untitledDyeing, scarf] })
    mountAt('/')
    cy.contains('h1', 'My projects').should('be.visible')
    cy.get('h2').then((headings) => {
      const headingTexts = [...headings].map((heading) => heading.textContent)
      expect(headingTexts).to.deep.equal(['Weaving', 'Dyeing'])
    })
    cy.contains('section', 'Weaving').should('contain', 'Twill scarf').and('contain', 'In progress')
    cy.contains('section', 'Dyeing').should('contain', 'Untitled project')
  })

  it('says when projects are loading and when there are none', () => {
    cy.intercept(projectRequests, { body: [], delay: 300 })
    mountAt('/')
    cy.contains('[role=status]', 'Loading…').should('be.visible')
    cy.contains('[role=status]', 'No projects yet.').should('be.visible')
  })

  it('says when projects cannot be loaded', () => {
    cy.intercept(projectRequests, { statusCode: 400, body: { message: 'Made-up failure' } })
    mountAt('/')
    cy.contains('[role=alert]', 'could not be loaded').should('be.visible')
  })

  it('shows one project', () => {
    cy.intercept(projectRequests, { body: [scarf], delay: 300 }).as('project')
    mountAt('/projects/scarf-id')
    cy.contains('[role=status]', 'Loading…').should('be.visible')
    cy.contains('h1', 'Twill scarf').should('be.visible')
    cy.title().should('equal', 'Twill scarf · Fiber Project Binder')
    cy.wait('@project').its('request.query.id').should('equal', 'eq.scarf-id')
  })

  it('says when a project does not exist', () => {
    cy.intercept(projectRequests, { body: [] })
    mountAt('/projects/missing-id')
    cy.contains('h1', 'Page not found').should('be.visible')
  })

  it('treats an invalid project id as a project that does not exist', () => {
    cy.intercept(projectRequests, {
      statusCode: 400,
      body: { code: '22P02', message: 'invalid input syntax for type uuid' },
    })
    mountAt('/projects/not-an-id')
    cy.contains('h1', 'Page not found').should('be.visible')
  })

  it('says when a project cannot be loaded', () => {
    cy.intercept(projectRequests, { statusCode: 400, body: { message: 'Made-up failure' } })
    mountAt('/projects/scarf-id')
    cy.contains('[role=alert]', 'could not be loaded').should('be.visible')
  })
})
