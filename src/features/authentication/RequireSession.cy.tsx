import { AuthApiError, AuthRetryableFetchError, type Session } from '@supabase/supabase-js'
import { RequireSession } from './RequireSession'
import { SignOutButton } from './SignOutButton'
import type { AuthenticationClient } from './useSession'

type Listener = (event: string, session: Session | null) => void

/** A stand-in for Supabase. Like the real one, it reports the session just after subscribing. */
const createFakeClient = ({
  signInError = null,
  isRestoring = false,
}: { signInError?: Error | null; isRestoring?: boolean } = {}) => {
  const listeners = new Set<Listener>()
  const report = (session: Session | null) =>
    listeners.forEach((listener) => listener('CHANGED', session))
  const signIn = cy.stub().callsFake(async () => {
    if (!signInError) report({} as Session)
    return { error: signInError }
  })
  const signOut = cy.stub().callsFake(async () => report(null))
  const client = {
    auth: {
      onAuthStateChange: (listener: Listener) => {
        listeners.add(listener)
        if (!isRestoring) queueMicrotask(() => listener('INITIAL_SESSION', null))
        return { data: { subscription: { unsubscribe: () => listeners.delete(listener) } } }
      },
      signInWithPassword: signIn,
      signOut,
    },
  } as unknown as AuthenticationClient
  return { client, listeners, report, signIn, signOut }
}

const mountGate = (client: AuthenticationClient) =>
  cy.mount(
    <RequireSession client={client}>
      <p>Private page</p>
      <SignOutButton client={client} />
    </RequireSession>,
  )

const submitCredentials = () => {
  cy.contains('label', 'Email').find('input').type(' weaver@example.com ')
  cy.contains('label', 'Password').find('input').type('correct horse')
  cy.contains('button', 'Sign in').click()
}

describe('RequireSession', () => {
  it('shows neither the page nor the form until the session is known', () => {
    const { client, report } = createFakeClient({ isRestoring: true })
    mountGate(client)
    cy.contains('Loading…').should('be.visible')
    cy.contains('Private page').should('not.exist')
    cy.get('form')
      .should('not.exist')
      .then(() => report(null))
    cy.get('form').should('be.visible')
    cy.contains('Private page').should('not.exist')
  })

  it('shows the page after signing in, and the form again after signing out', () => {
    const { client, signIn, signOut } = createFakeClient()
    mountGate(client)
    submitCredentials()
    cy.contains('Private page').should('be.visible')
    cy.wrap(signIn).should('have.been.calledWith', {
      email: 'weaver@example.com',
      password: 'correct horse',
    })
    cy.contains('button', 'Sign out').click()
    cy.contains('Private page').should('not.exist')
    cy.wrap(signOut).should('have.been.calledWith', { scope: 'local' })
  })

  const failures: [string, Error, string][] = [
    ['a wrong password', new AuthApiError('no', 400, 'invalid_credentials'), 'do not match'],
    ['too many attempts', new AuthApiError('no', 429, 'over_request_rate_limit'), 'Too many'],
    ['a server problem', new AuthApiError('no', 500, 'unexpected_failure'), 'Could not sign in'],
    ['no connection', new AuthRetryableFetchError('no', 0), 'Check your connection'],
  ]
  failures.forEach(([situation, error, message]) => {
    it(`explains ${situation} and lets you try again`, () => {
      const { client } = createFakeClient({ signInError: error })
      mountGate(client)
      submitCredentials()
      cy.get('[role=alert]').should('contain.text', message)
      cy.contains('button', 'Sign in').should('be.enabled')
      cy.contains('Private page').should('not.exist')
    })
  })

  it('stops listening when it is removed', () => {
    const { client, listeners } = createFakeClient()
    mountGate(client)
    cy.get('form').then(() => expect(listeners.size).to.equal(1))
    cy.mount(<p>Elsewhere</p>).then(() => expect(listeners.size).to.equal(0))
  })
})
