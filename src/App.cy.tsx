import { App } from './App'

describe('App', () => {
  it('shows the app name', () => {
    cy.mount(<App />)
    cy.contains('h1', 'Fiber Project Binder').should('be.visible')
  })
})
