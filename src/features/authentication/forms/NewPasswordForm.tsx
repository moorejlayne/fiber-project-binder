import { useRef } from 'react'
import { focusField } from '../../../components/form/focusField'
import { AuthenticationField, AuthenticationForm } from './AuthenticationForm'
import { describeError } from './describeError'
import type { AuthenticationClient } from '../session/useSession'

/** Shown after opening an emailed reset link, which has already signed the person in. */
export const NewPasswordForm = ({ client }: { client: AuthenticationClient }) => {
  const repeatedPasswordReference = useRef<HTMLInputElement>(null)
  return (
    <AuthenticationForm
      heading="Choose a new password"
      submitLabel="Save password"
      submittingLabel="Saving…"
      onSubmit={async (form) => {
        const password = String(form.get('password'))
        if (password !== form.get('repeatedPassword')) {
          if (repeatedPasswordReference.current) focusField(repeatedPasswordReference.current)
          return 'The two passwords do not match.'
        }
        const { error } = await client.auth.updateUser({ password })
        return error ? describeError(error, 'Could not save the password.') : undefined
      }}
    >
      <AuthenticationField
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
      />
      <AuthenticationField
        label="Repeat new password"
        name="repeatedPassword"
        ref={repeatedPasswordReference}
        type="password"
        autoComplete="new-password"
      />
    </AuthenticationForm>
  )
}
