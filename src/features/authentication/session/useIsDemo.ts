import type { Session } from '@supabase/supabase-js'
import { createContext, useContext } from 'react'

export const SessionContext = createContext<Session | null>(null)

/** Whether this is the shared demo login, which the database limits. */
export const useIsDemo = () => useContext(SessionContext)?.user.app_metadata.is_demo === true
