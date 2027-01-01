import { holdWhileOffline } from './holdWhileOffline'

const refreshAddress = 'http://127.0.0.1:54321/auth/v1/token?grant_type=refresh_token'

describe('holdWhileOffline', () => {
  beforeEach(() => {
    cy.stub(window, 'fetch').as('fetch').resolves(new Response())
  })

  it('renews a session only once there is a connection', () => {
    let isOnline = false
    cy.stub(Navigator.prototype, 'onLine').get(() => isOnline)
    cy.then(() => {
      void holdWhileOffline(refreshAddress)
    })
    cy.get('@fetch')
      .should('not.have.been.called')
      .then(() => {
        isOnline = true
        window.dispatchEvent(new Event('online'))
      })
    cy.get('@fetch').should('have.been.calledOnceWith', refreshAddress)
  })

  it('renews it at once with a connection', () => {
    cy.then(() => holdWhileOffline(new Request(refreshAddress)))
    cy.get('@fetch').should('have.been.calledOnce')
  })

  it('does not hold other requests, which are meant to fail', () => {
    cy.stub(Navigator.prototype, 'onLine').get(() => false)
    cy.then(() => holdWhileOffline(new URL('http://127.0.0.1:54321/rest/v1/projects')))
    cy.get('@fetch').should('have.been.calledOnce')
  })
})
