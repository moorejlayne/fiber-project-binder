import { type ReactNode, useState } from 'react'
import { AppLoading } from '../../../components/layout/app-layout/AppLoading'
import { ForgotPasswordForm } from '../forms/ForgotPasswordForm'
import { NewPasswordForm } from '../forms/NewPasswordForm'
import { SignInForm } from '../forms/SignInForm'
import { SessionContext } from './useIsDemo'
import { type AuthenticationClient, useSession } from './useSession'

/**
 * Shows its children only while signed in. The login forms appear in place, without a redirect,
 * so signing in returns to the page that was asked for.
 */
export const RequireSession = ({
  client,
  children,
}: {
  client: AuthenticationClient
  children: ReactNode
}) => {
  const { session, isResettingPassword } = useSession(client)
  if (session === undefined) return <AppLoading />
  if (!session) return <SignedOutForms client={client} />
  if (isResettingPassword) return <NewPasswordForm client={client} />
  return <SessionContext value={session}>{children}</SessionContext>
}

const SignedOutForms = ({ client }: { client: AuthenticationClient }) => {
  const [hasForgottenPassword, setHasForgottenPassword] = useState(false)
  return hasForgottenPassword ? (
    <ForgotPasswordForm client={client} onBack={() => setHasForgottenPassword(false)} />
  ) : (
    <SignInForm client={client} onForgotPassword={() => setHasForgottenPassword(true)} />
  )
}
