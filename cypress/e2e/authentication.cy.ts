import { account, session } from '../support/signedInAccount'

// Every Supabase request is answered here, so these tests need no database.
const supabaseRequests = 'http://127.0.0.1:54321/**'
const signInRequest = 'http://127.0.0.1:54321/auth/v1/token?grant_type=password'

const submitCredentials = () => {
  cy.contains('label', 'Email').find('input').type(account.email)
  cy.contains('label', 'Password').find('input').type('correct horse')
  cy.contains('button', 'Sign in').click()
}

describe('Authentication', () => {
  beforeEach(() => {
    cy.intercept(supabaseRequests, { statusCode: 500, body: {} })
  })

  it('asks a signed-out visitor to sign in, whatever the address', () => {
    cy.visit('/some/page')
    cy.contains('button', 'Sign in').should('be.visible')
    cy.contains('button', 'Sign out').should('not.exist')
  })

  it('signs in, stays signed in after a reload, and signs out', () => {
    cy.intercept('POST', signInRequest, { body: session }).as('signIn')
    cy.intercept('POST', 'http://127.0.0.1:54321/auth/v1/logout*', { statusCode: 204 }).as(
      'signOut',
    )
    cy.visit('/')
    submitCredentials()
    cy.wait('@signIn').its('request.body').should('include', { email: account.email })
    cy.contains('button', 'Sign out').should('be.visible')
    cy.reload()
    cy.contains('button', 'Sign out').click()
    cy.wait('@signOut').its('request.query.scope').should('equal', 'local')
    cy.contains('button', 'Sign in').should('be.visible')
    cy.reload()
    cy.contains('button', 'Sign in').should('be.visible')
  })

  it('opens a reset link, saves a new password and shows the app', () => {
    cy.intercept('GET', 'http://127.0.0.1:54321/auth/v1/user', { body: account })
    cy.intercept('PUT', 'http://127.0.0.1:54321/auth/v1/user*', { body: account }).as('save')
    const { access_token, refresh_token, token_type, expires_in } = session
    const link = new URLSearchParams({ access_token, refresh_token, token_type, type: 'recovery' })
    cy.visit(`/#${link}&expires_in=${expires_in}`)
    cy.contains('h1', 'Choose a new password').should('be.visible')
    cy.contains('label', 'Repeat new password').find('input').type('new password')
    cy.get('input[name=password]').type('new password')
    cy.contains('button', 'Save password').click()
    cy.wait('@save').its('request.body').should('include', { password: 'new password' })
    cy.contains('button', 'Sign out').should('be.visible')
  })

  it('explains an expired reset link, once', () => {
    cy.visit('/#error=access_denied&error_code=otp_expired&error_description=Expired')
    cy.contains('[role=alert]', 'has expired or was already used').should('be.visible')
    cy.location('hash').should('equal', '')
    cy.reload()
    cy.contains('button', 'Sign in').should('be.visible')
    cy.get('[role=alert]').should('not.exist')
  })

  it('refuses a wrong password', () => {
    cy.intercept('POST', signInRequest, {
      statusCode: 400,
      headers: {
        'x-supabase-api-version': '2024-01-01',
        'access-control-expose-headers': 'X-Supabase-Api-Version',
      },
      body: { code: 'invalid_credentials', message: 'Invalid login credentials' },
    })
    cy.visit('/')
    submitCredentials()
    cy.contains('[role=alert]', 'do not match').should('be.visible')
  })
})
