import { mountApp, projectRequests } from '../../../../cypress/support/mountApp'
import { ProjectStatus } from '../../../enums/projectStatus'
import { ProjectType } from '../../../enums/projectType'

const scarf = {
  id: 'scarf-id',
  type: ProjectType.weaving,
  status: ProjectStatus.planning,
  title: 'Twill scarf',
  sort_key: 'a0',
}

describe('Delete project', () => {
  beforeEach(() => {
    cy.intercept('GET', projectRequests, { body: [scarf] })
    mountApp('/projects/scarf-id')
    cy.contains('button', 'Delete project').click()
    cy.contains('dialog', 'Delete “Twill scarf”?').should('contain', 'cannot be undone')
  })

  it('deletes after confirming, then shows the list without it', () => {
    cy.intercept('DELETE', projectRequests, { statusCode: 204 }).as('delete')
    cy.intercept('GET', projectRequests, { body: [] })
    cy.contains('dialog button', 'Delete project').click()
    cy.wait('@delete').its('request.query.id').should('equal', 'eq.scarf-id')
    cy.contains('h1', 'My projects').should('be.visible')
    cy.contains('No projects yet.').should('be.visible')
  })

  it('says when deleting fails', () => {
    cy.intercept('DELETE', projectRequests, {
      statusCode: 400,
      body: { message: 'Made-up failure' },
    })
    cy.contains('dialog button', 'Delete project').click()
    cy.contains('dialog [role=alert]', 'could not be deleted').should('be.visible')
  })
})
