import type { AuthenticationClient } from './useSession'

export const SignOutButton = ({ client }: { client: AuthenticationClient }) => (
  // "local" signs out this browser only, so a phone and a laptop stay independent.
  <button type="button" onClick={() => void client.auth.signOut({ scope: 'local' })}>
    Sign out
  </button>
)
