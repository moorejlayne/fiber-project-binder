import { queryOptions } from '@tanstack/react-query'
import { supabase } from '../../../../services/supabase/client'

const describingColumns = 'brand, line, color_name, color_number, hex, fiber, size' as const

const yarnColumns =
  `id, library_yarn_id, ${describingColumns}, in_stash, library_yarn:library_yarns(${describingColumns}), option:yarn_options(sort_key)` as const

const loadYarns = async (projectId: string, signal: AbortSignal) => {
  const { data } = await supabase
    .from('project_yarns')
    .select(yarnColumns)
    .eq('project_id', projectId)
    .abortSignal(signal)
    .throwOnError()
  return data
}

/** A yarn of a project. Every list in the project that has it shows this one record. */
export type ProjectYarn = Awaited<ReturnType<typeof loadYarns>>[number]

export const projectYarnsQuery = (projectId: string) =>
  queryOptions({
    queryKey: ['projects', projectId, 'yarns'],
    queryFn: ({ signal }) => loadYarns(projectId, signal),
  })
