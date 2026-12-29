import { queryOptions } from '@tanstack/react-query'
import { supabase } from '../../../services/supabase/client'

/** What the pages load for each project. */
export const projectColumns = 'id, type, status, title, sort_key'

export const projectListQuery = queryOptions({
  queryKey: ['projects'],
  queryFn: async ({ signal }) => {
    const { data } = await supabase
      .from('projects')
      .select(projectColumns)
      .order('sort_key')
      .abortSignal(signal)
      .throwOnError()
    return data
  },
})

/** Postgres reports this when an id in the address is not a valid UUID. */
const invalidIdCode = '22P02'

/** Loads one project, or null if there is none with this id. */
export const projectQuery = (projectId: string) =>
  queryOptions({
    queryKey: ['projects', projectId],
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase
        .from('projects')
        .select(projectColumns)
        .eq('id', projectId)
        .abortSignal(signal)
        .maybeSingle()
      if (error && error.code !== invalidIdCode) throw error
      return data
    },
  })
