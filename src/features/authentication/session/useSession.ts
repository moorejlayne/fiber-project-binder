import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'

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
    // Supabase reports the restored session straight after subscribing, then every change.
    const { data } = client.auth.onAuthStateChange((event, session) =>
      setState((previous) => ({
        session,
        isResettingPassword:
          event === 'PASSWORD_RECOVERY' ||
          (previous.isResettingPassword && event !== 'USER_UPDATED' && event !== 'SIGNED_OUT'),
      })),
    )
    return () => data.subscription.unsubscribe()
  }, [client])

  return state
}
