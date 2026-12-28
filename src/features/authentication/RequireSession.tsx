import type { ReactNode } from 'react'
import { SignInForm } from './SignInForm'
import { type AuthenticationClient, useSession } from './useSession'

/**
 * Shows its children only while signed in. The sign-in form appears in place, without a redirect,
 * so signing in returns to the page that was asked for.
 */
export const RequireSession = ({
  client,
  children,
}: {
  client: AuthenticationClient
  children: ReactNode
}) => {
  const session = useSession(client)
  if (session === undefined) return <p role="status">Loading…</p>
  return session ? children : <SignInForm client={client} />
}
