import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { readStoredSession } from '../../../services/supabase/client'

/** How long to wait for the server, in milliseconds, before showing what is on this device. */
const longestWait = 3000

export type AuthenticationClient = Pick<SupabaseClient, 'auth'>

type SessionState = {
  /** Undefined while it is being restored, null when signed out. */
  session: Session | null | undefined
  /** True from opening an emailed reset link until a new password is saved. */
  isResettingPassword: boolean
}

export const useSession = (client: AuthenticationClient): SessionState => {
  const [state, setState] = useState<SessionState>({
    session: undefined,
    isResettingPassword: false,
  })

  useEffect(() => {
    // Renewing a session takes up to half a minute to fail without a good connection, and offline it waits
    // for one. The session that the browser keeps is enough to see what is saved on this device.
    const showStoredSession = () =>
      setState((previous) => {
        const storedSession = previous.session === undefined && readStoredSession()
        return storedSession ? { ...previous, session: storedSession } : previous
      })
    const waiting = window.setTimeout(showStoredSession, navigator.onLine ? longestWait : 0)

    // Supabase reports the restored session straight after subscribing, then every change.
    const { data } = client.auth.onAuthStateChange((event, session) =>
      setState((previous) => ({
        // At first, Supabase also reports no session if it only could not renew it.
        session: session ?? (event === 'INITIAL_SESSION' ? readStoredSession() : null),
        isResettingPassword:
          event === 'PASSWORD_RECOVERY' ||
          (previous.isResettingPassword && event !== 'USER_UPDATED' && event !== 'SIGNED_OUT'),
      })),
    )
    return () => {
      window.clearTimeout(waiting)
      data.subscription.unsubscribe()
    }
  }, [client])

  return state
}
