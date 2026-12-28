import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'
import { selectProject } from './project'

const { url, publishableKey } = selectProject(import.meta.env.PROD)

export const supabase = createClient<Database>(url, publishableKey)
