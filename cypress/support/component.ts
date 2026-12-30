import '@cypress/code-coverage/support'
import { mount } from 'cypress/react'
import '../../src/styles'
import { paletteRequests, projectYarnRequests } from './mountApp'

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
  // Every project page asks for these. A test that needs some answers this again.
  cy.intercept('GET', paletteRequests, { body: [] })
  cy.intercept('GET', projectYarnRequests, { body: [] })
})
