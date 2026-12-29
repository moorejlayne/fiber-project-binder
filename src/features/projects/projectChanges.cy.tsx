import { MemoryRouter } from 'react-router'
import { AppRoutes } from '../../app/AppRoutes'
import { DataProvider } from '../../app/DataProvider'
import { ProjectStatus } from '../../enums/projectStatus'
import { ProjectType } from '../../enums/projectType'

// Every Supabase request is answered here, so these tests need no database.
const projectRequests = 'http://127.0.0.1:54321/rest/v1/projects*'

const scarf = {
  id: 'scarf-id',
  type: ProjectType.weaving,
  status: ProjectStatus.planning,
  title: 'Twill scarf',
  sort_key: 'a0',
}
const failure = { statusCode: 400, body: { message: 'Made-up failure' } }

const mountAt = (address: string) =>
  cy.mount(
    <DataProvider>
      <MemoryRouter initialEntries={[address]}>
        <AppRoutes />
      </MemoryRouter>
    </DataProvider>,
  )

describe('New project', () => {
  it('creates a weaving project dated today, before the others, and opens it', () => {
    // Late evening, when the date in UTC can already be tomorrow.
    cy.clock(new Date(2027, 0, 5, 23, 30), ['Date'])
    cy.intercept('GET', projectRequests, { body: [scarf] })
    cy.intercept('POST', projectRequests, (request) => {
      request.reply({ statusCode: 201, body: { ...scarf, id: request.body.id, title: '' } })
    }).as('create')
    mountAt('/')
    cy.contains('button', 'New project').click()
    cy.wait('@create')
      .its('request.body')
      .then((project) => {
        expect(project).to.include({ type: ProjectType.weaving, project_date: '2027-01-05' })
        expect(project.id).to.match(/^[0-9a-f-]{36}$/)
        expect(project.sort_key < scarf.sort_key).to.equal(true)
      })
    cy.contains('h1', 'Untitled project').should('be.visible')
  })

  it('creates the first project', () => {
    cy.intercept('GET', projectRequests, { body: [] })
    cy.intercept('POST', projectRequests, { statusCode: 201, body: scarf }).as('create')
    mountAt('/')
    cy.contains('button', 'New project').click()
    cy.wait('@create').its('request.body.sort_key').should('be.a', 'string').and('not.be.empty')
    cy.contains('h1', 'Twill scarf').should('be.visible')
  })

  it('says when creating fails, and can be tried again', () => {
    cy.intercept('GET', projectRequests, { body: [scarf] })
    cy.intercept('POST', projectRequests, { ...failure, delay: 200 })
    mountAt('/')
    cy.contains('button', 'New project').click()
    cy.contains('button', 'Creating…').should('be.disabled')
    cy.contains('[role=alert]', 'could not be created').should('be.visible')
    cy.contains('button', 'New project').should('be.enabled')
  })
})

describe('Delete project', () => {
  beforeEach(() => {
    cy.intercept('GET', projectRequests, { body: [scarf] })
  })

  it('deletes after confirming, then shows the list without it', () => {
    cy.intercept('DELETE', projectRequests, { statusCode: 204 }).as('delete')
    mountAt('/projects/scarf-id')
    cy.contains('button', 'Delete project').click()
    cy.contains('dialog', 'Delete “Twill scarf”?').should('contain', 'cannot be undone')
    cy.intercept('GET', projectRequests, { body: [] })
    cy.contains('dialog button', 'Delete project').click()
    cy.wait('@delete').its('request.query.id').should('equal', 'eq.scarf-id')
    cy.contains('h1', 'My projects').should('be.visible')
    cy.contains('No projects yet.').should('be.visible')
  })

  it('keeps the project when canceled, by button or Escape', () => {
    mountAt('/projects/scarf-id')
    cy.contains('button', 'Delete project').click()
    cy.contains('dialog button', 'Cancel').click()
    cy.get('dialog').should('not.exist')
    cy.contains('button', 'Delete project').click()
    cy.get('dialog').should('be.visible').trigger('cancel')
    cy.get('dialog').should('not.exist')
    cy.contains('h1', 'Twill scarf').should('be.visible')
  })

  it('cannot be closed while deleting, and says when deleting fails', () => {
    cy.intercept('DELETE', projectRequests, { ...failure, delay: 300 })
    mountAt('/projects/scarf-id')
    cy.contains('button', 'Delete project').click()
    cy.contains('dialog button', 'Delete project').click()
    cy.contains('dialog button', 'Deleting…').should('be.disabled')
    cy.get('dialog').trigger('cancel')
    cy.contains('dialog [role=alert]', 'could not be deleted').should('be.visible')
    cy.contains('dialog button', 'Cancel').click()
    cy.contains('button', 'Delete project').click()
    cy.get('dialog [role=alert]').should('not.exist')
  })
})
