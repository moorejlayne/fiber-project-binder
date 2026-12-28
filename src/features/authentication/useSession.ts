import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'

export type AuthenticationClient = Pick<SupabaseClient, 'auth'>

/** The current session: undefined while it is being restored, null when signed out. */
export const useSession = (client: AuthenticationClient): Session | null | undefined => {
  const [session, setSession] = useState<Session | null>()

  useEffect(() => {
    // Supabase reports the restored session straight after subscribing, then every change.
    const { data } = client.auth.onAuthStateChange((_event, currentSession) =>
      setSession(currentSession),
    )
    return () => data.subscription.unsubscribe()
  }, [client])

  return session
}
