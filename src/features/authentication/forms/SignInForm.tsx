import { useEffect, useState } from 'react'
import { Button } from '../../../components/button/Button'
import { AuthenticationField, AuthenticationForm } from './AuthenticationForm'
import { describeError } from './describeError'
import type { AuthenticationClient } from '../session/useSession'

/** Supabase adds the error to the address when an emailed link has expired or was already used. */
const describeLinkError = () =>
  new URLSearchParams(window.location.hash.slice(1)).has('error_code')
    ? 'That link has expired or was already used. Choose “Forgot password?” for a new one.'
    : ''

export const SignInForm = ({
  client,
  onForgotPassword,
}: {
  client: AuthenticationClient
  onForgotPassword: () => void
}) => {
  const [linkError] = useState(describeLinkError)

  useEffect(() => {
    // Otherwise the message would come back after a reload.
    if (linkError) window.history.replaceState(null, '', window.location.pathname)
  }, [linkError])

  return (
    <AuthenticationForm
      heading="Sign in"
      submitLabel="Sign in"
      submittingLabel="Signing in…"
      initialMessage={linkError}
      onSubmit={async (form) => {
        const { error } = await client.auth.signInWithPassword({
          email: String(form.get('email')).trim(),
          password: String(form.get('password')),
        })
        return error ? describeError(error, 'Could not sign in.') : undefined
      }}
      footer={
        <Button variant="tertiary" onClick={onForgotPassword}>
          Forgot password?
        </Button>
      }
    >
      <AuthenticationField label="Email" name="email" type="email" autoComplete="username" />
      <AuthenticationField
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
      />
    </AuthenticationForm>
  )
}
