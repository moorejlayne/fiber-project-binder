import {
  AuthApiError,
  AuthRetryableFetchError,
  AuthWeakPasswordError,
  type Session,
} from '@supabase/supabase-js'
import { Button } from '../../../components/button/Button'
import { RequireSession } from './RequireSession'
import { demoSession, keepSignedIn } from '../../../../cypress/support/signedInAccount'
import { readSavedPhoto, savePhoto } from '../../../services/offline/savedPhotos'
import { useIsDemo } from './useIsDemo'
import type { AuthenticationClient } from './useSession'

const signedIn = { user: { app_metadata: {} } } as Session

type Listener = (event: string, session: Session | null) => void

/** A stand-in for Supabase. Like the real one, it reports the session just after subscribing. */
const createFakeClient = ({
  signInError = null,
  resetError = null,
  updateError = null,
  isRestoring = false,
}: {
  signInError?: Error | null
  resetError?: Error | null
  updateError?: Error | null
  isRestoring?: boolean
} = {}) => {
  const listeners = new Set<Listener>()
  const report = (session: Session | null, event = 'CHANGED') =>
    listeners.forEach((listener) => listener(event, session))
  const signIn = cy.stub().callsFake(async () => {
    if (!signInError) report(signedIn)
    return { error: signInError }
  })
  const signOut = cy.stub().callsFake(async () => report(null, 'SIGNED_OUT'))
  const requestReset = cy.stub().resolves({ error: resetError })
  const updateUser = cy.stub().callsFake(async () => {
    if (!updateError) report(signedIn, 'USER_UPDATED')
    return { error: updateError }
  })
  const client = {
    auth: {
      onAuthStateChange: (listener: Listener) => {
        listeners.add(listener)
        if (!isRestoring) queueMicrotask(() => listener('INITIAL_SESSION', null))
        return { data: { subscription: { unsubscribe: () => listeners.delete(listener) } } }
      },
      signInWithPassword: signIn,
      signOut,
      resetPasswordForEmail: requestReset,
      updateUser,
    },
  } as unknown as AuthenticationClient
  return { client, listeners, report, signIn, requestReset, updateUser }
}

const mountGate = (client: AuthenticationClient) =>
  cy.mount(
    <RequireSession client={client}>
      <p>Private page</p>
      <Button onClick={() => void client.auth.signOut()}>Sign out</Button>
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
    cy.contains('[role=status]', 'Loading…').should((loading) => {
      // Where the app's name appears next: in the padding of the bar, and centered in its height.
      const { left, height } = loading.get(0).getBoundingClientRect()
      expect(left).to.equal(24)
      expect(height).to.equal(73)
    })
    cy.contains('Private page').should('not.exist')
    cy.get('form')
      .should('not.exist')
      .then(() => report(null))
    cy.get('form').should('be.visible')
    cy.contains('Private page').should('not.exist')
  })

  it('shows the page after signing in, and the form again after signing out', () => {
    const { client, signIn } = createFakeClient()
    mountGate(client)
    submitCredentials()
    cy.contains('Private page').should('be.visible')
    cy.wrap(signIn).should('have.been.calledWith', {
      email: 'weaver@example.com',
      password: 'correct horse',
    })
    cy.contains('button', 'Sign out').click()
    cy.contains('Private page').should('not.exist')
  })

  it('shows the page with the stored session while the server does not answer', () => {
    keepSignedIn()
    const { client } = createFakeClient({ isRestoring: true })
    mountGate(client)
    cy.contains('[role=status]', 'Loading…').should('be.visible')
    cy.contains('Private page').should('be.visible')
  })

  it('shows the page at once without a connection', () => {
    keepSignedIn()
    cy.stub(Navigator.prototype, 'onLine').get(() => false)
    const { client } = createFakeClient({ isRestoring: true })
    mountGate(client)
    // Sooner than it gives up on a server that does not answer.
    cy.contains('Private page', { timeout: 1500 }).should('be.visible')
  })

  it('stays signed in when the session could not be renewed, until it has ended', () => {
    keepSignedIn()
    // Reports no session at first, as Supabase does then.
    const { client, report } = createFakeClient()
    mountGate(client)
    cy.contains('Private page')
      .should('be.visible')
      .then(() => report(null, 'SIGNED_OUT'))
    cy.contains('h1', 'Sign in').should('be.visible')
  })

  it('removes what was saved for viewing offline once signed out', () => {
    cy.then(() => savePhoto('loom.jpg', async () => URL.createObjectURL(new Blob(['photo']))))
    cy.then(() => readSavedPhoto('loom.jpg')).should('not.equal', undefined)
    mountGate(createFakeClient().client)
    cy.get('form').should('be.visible')
    cy.wrap(null).should(async () => {
      expect(await readSavedPhoto('loom.jpg')).to.equal(undefined)
    })
  })

  it('tells the page whether this is the demo login', () => {
    const DemoCheck = () => <p>{useIsDemo() ? 'Demo' : 'Not a demo'}</p>
    const { client, report } = createFakeClient()
    cy.mount(
      <RequireSession client={client}>
        <DemoCheck />
      </RequireSession>,
    )
    submitCredentials()
    cy.contains('Not a demo')
      .should('be.visible')
      .then(() => report(demoSession))
    cy.contains(/^Demo$/).should('be.visible')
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

  it('emails a reset link, and returns to the sign-in form', () => {
    const { client, requestReset } = createFakeClient()
    mountGate(client)
    cy.contains('button', 'Forgot password?').click()
    cy.contains('h1', 'Reset password').should('be.visible')
    cy.contains('label', 'Email').find('input').type(' weaver@example.com ')
    cy.contains('button', 'Email me a link').click()
    cy.contains('[role=status]', 'If that address has an account').should('be.visible')
    cy.wrap(requestReset).should('have.been.calledWith', 'weaver@example.com', {
      redirectTo: window.location.origin,
    })
    cy.contains('button', 'Back to sign in').click()
    cy.contains('h1', 'Sign in').should('be.visible')
  })

  it('explains why a reset link could not be sent', () => {
    const { client } = createFakeClient({
      resetError: new AuthApiError('no', 429, 'over_email_send_rate_limit'),
    })
    mountGate(client)
    cy.contains('button', 'Forgot password?').click()
    cy.contains('label', 'Email').find('input').type('weaver@example.com')
    cy.contains('button', 'Email me a link').click()
    cy.contains('[role=alert]', 'Too many attempts').should('be.visible')
  })

  const submitNewPassword = (password: string, repeatedPassword: string) => {
    cy.contains('h1', 'Choose a new password').should('be.visible')
    cy.get('input[name=password]').clear()
    cy.get('input[name=password]').type(password)
    cy.get('input[name=repeatedPassword]').clear()
    cy.get('input[name=repeatedPassword]').type(repeatedPassword)
    cy.contains('button', 'Save password').click()
  }

  it('asks for a new password after opening a reset link, before showing the page', () => {
    const { client, report, updateUser } = createFakeClient()
    mountGate(client)
    cy.get('form').then(() => report(signedIn, 'PASSWORD_RECOVERY'))
    cy.contains('h1', 'Choose a new password')
      .should('be.visible')
      .then(() => report(signedIn, 'TOKEN_REFRESHED'))
    submitNewPassword('new password', 'another password')
    cy.contains('[role=alert]', 'The two passwords do not match.').should('be.visible')
    cy.get('input[name=repeatedPassword]').should('have.focus')
    cy.wrap(updateUser).should('not.have.been.called')
    cy.contains('Private page').should('not.exist')
    submitNewPassword('new password', 'new password')
    cy.contains('Private page').should('be.visible')
    cy.wrap(updateUser).should('have.been.calledOnceWith', { password: 'new password' })
  })

  it('explains why a new password was refused', () => {
    const { client, report } = createFakeClient({
      updateError: new AuthWeakPasswordError('no', 422, ['length']),
    })
    mountGate(client)
    cy.get('form').then(() => report(signedIn, 'PASSWORD_RECOVERY'))
    submitNewPassword('abc', 'abc')
    cy.contains('[role=alert]', 'Choose a stronger one').should('be.visible')
    cy.contains('Private page').should('not.exist')
  })

  it('stops listening when it is removed', () => {
    const { client, listeners } = createFakeClient()
    mountGate(client)
    cy.get('form').then(() => expect(listeners.size).to.equal(1))
    cy.mount(<p>Elsewhere</p>).then(() => expect(listeners.size).to.equal(0))
  })
})
