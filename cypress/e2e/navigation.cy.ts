import { ProjectStatus } from '../../src/enums/projectStatus'
import { ProjectType } from '../../src/enums/projectType'
import { account, session } from '../support/signedInAccount'

const scarf = {
  id: 'scarf-id',
  type: ProjectType.weaving,
  status: ProjectStatus.planning,
  title: 'Twill scarf',
  images: [],
}

describe('Navigation', () => {
  it('returns to the requested address after sign-in, then moves between pages', () => {
    cy.intercept('http://127.0.0.1:54321/**', { statusCode: 500, body: {} })
    cy.intercept('POST', 'http://127.0.0.1:54321/auth/v1/token*', { body: session })
    cy.intercept('http://127.0.0.1:54321/rest/v1/projects*', { body: [scarf] })

    cy.visit('/yarn-library')
    cy.contains('label', 'Email').find('input').type(account.email)
    cy.contains('label', 'Password').find('input').type('correct horse')
    cy.contains('button', 'Sign in').click()
    cy.contains('h1', 'Yarn library').should('be.visible')

    cy.contains('a', 'Back to projects').click()
    cy.contains('h1', 'My projects').should('be.visible')
    cy.contains('a', 'Twill scarf').click()
    cy.location('pathname').should('equal', '/projects/scarf-id')
    cy.reload()
    cy.get('h1 input').should('have.value', 'Twill scarf')

    cy.contains('a', 'Fiber Project Binder').click()
    cy.contains('a', 'Yarn library').click()
    cy.location('pathname').should('equal', '/yarn-library')
    cy.go('back')
    cy.contains('h1', 'My projects').should('be.visible')

    cy.visit('/no/such/page')
    cy.contains('h1', 'Page not found').should('be.visible')
  })
})
