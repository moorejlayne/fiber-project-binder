import { useState } from 'react'
import { Button } from '../../../components/button/Button'
import { AuthenticationField, AuthenticationForm, AuthenticationPage } from './AuthenticationForm'
import { describeError } from './describeError'
import type { AuthenticationClient } from '../session/useSession'

/** Emails a link that signs in and opens NewPasswordForm. */
export const ForgotPasswordForm = ({
  client,
  onBack,
}: {
  client: AuthenticationClient
  onBack: () => void
}) => {
  const [isSent, setIsSent] = useState(false)
  const backButton = (
    <Button variant="tertiary" onClick={onBack}>
      Back to sign in
    </Button>
  )

  if (isSent)
    return (
      <AuthenticationPage heading="Check your email">
        {/* Supabase answers the same for unknown addresses, so this cannot promise an email. */}
        <p role="status">
          If that address has an account, a link to choose a new password is on its way.
        </p>
        {backButton}
      </AuthenticationPage>
    )

  return (
    <AuthenticationForm
      heading="Reset password"
      submitLabel="Email me a link"
      submittingLabel="Sending…"
      onSubmit={async (form) => {
        const { error } = await client.auth.resetPasswordForEmail(
          String(form.get('email')).trim(),
          { redirectTo: window.location.origin },
        )
        if (error) return describeError(error, 'Could not send the email.')
        setIsSent(true)
      }}
      footer={backButton}
    >
      <AuthenticationField label="Email" name="email" type="email" autoComplete="username" />
    </AuthenticationForm>
  )
}
