import { createClient, type Session } from '@supabase/supabase-js'
import { holdWhileOffline } from '../connection/holdWhileOffline'
import type { Database } from './database.types'
import { selectProject } from './project'

const { url, publishableKey } = selectProject(import.meta.env.PROD)

/** Where the browser keeps the session. This is also Supabase's own choice of name. */
const sessionKey = `sb-${new URL(url).hostname.split('.')[0]}-auth-token`

export const supabase = createClient<Database>(url, publishableKey, {
  auth: { storageKey: sessionKey },
  global: { fetch: holdWhileOffline },
})

/**
 * The session as the browser keeps it, also when its token is too old to use. Supabase removes it when
 * someone signs out, or when the server says that it has ended.
 */
export const readStoredSession = () => {
  const storedSession = localStorage.getItem(sessionKey)
  return storedSession ? (JSON.parse(storedSession) as Session) : null
}

/** The address of a photo file, without the token that the server asks for. */
export const getPhotoAddress = (path: string) => `${url}/storage/v1/object/sign/photos/${path}`
