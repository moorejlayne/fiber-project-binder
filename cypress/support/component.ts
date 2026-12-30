import '@cypress/code-coverage/support'
import { mount } from 'cypress/react'
import '../../src/styles'
import { projectYarnRequests } from './mountApp'

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      mount: typeof mount
    }
  }
}

Cypress.Commands.add('mount', mount)

beforeEach(() => {
  // Every project page asks for its yarns. A test that needs some answers this again.
  cy.intercept('GET', projectYarnRequests, { body: [] })
})
