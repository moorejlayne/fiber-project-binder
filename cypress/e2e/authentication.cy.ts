// Every Supabase request is answered here, so these tests need no database.
const supabaseRequests = 'http://127.0.0.1:54321/**'
const signInRequest = 'http://127.0.0.1:54321/auth/v1/token?grant_type=password'

const account = { id: '00000000-0000-0000-0000-00000000000a', email: 'weaver@example.com' }
const session = {
  access_token: 'made-up-access-token',
  refresh_token: 'made-up-refresh-token',
  token_type: 'bearer',
  expires_in: 3600,
  user: account,
}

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
    cy.intercept('POST', 'http://127.0.0.1:54321/auth/v1/logout*', { statusCode: 204 })
    cy.visit('/')
    submitCredentials()
    cy.wait('@signIn').its('request.body').should('include', { email: account.email })
    cy.contains('button', 'Sign out').should('be.visible')
    cy.reload()
    cy.contains('button', 'Sign out').click()
    cy.contains('button', 'Sign in').should('be.visible')
    cy.reload()
    cy.contains('button', 'Sign in').should('be.visible')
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
