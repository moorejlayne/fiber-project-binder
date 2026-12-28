import { queryOptions } from '@tanstack/react-query'
import { supabase } from '../../services/supabase/client'

export const projectListQuery = queryOptions({
  queryKey: ['projects'],
  queryFn: async ({ signal }) => {
    const { data } = await supabase
      .from('projects')
      .select('id, type, status, title')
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
        .select('id, type, status, title')
        .eq('id', projectId)
        .abortSignal(signal)
        .maybeSingle()
      if (error && error.code !== invalidIdCode) throw error
      return data
    },
  })
