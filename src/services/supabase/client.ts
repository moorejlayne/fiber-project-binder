import { createClient } from '@supabase/supabase-js'
import { selectProject } from './project'

const { url, publishableKey } = selectProject(import.meta.env.PROD)

export const supabase = createClient(url, publishableKey)
