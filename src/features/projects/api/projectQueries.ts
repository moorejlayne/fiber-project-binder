import { queryOptions } from '@tanstack/react-query'
import { supabase } from '../../../services/supabase/client'

/** What the project list shows of each project. */
const listColumns =
  'id, type, status, title, summary, project_date, fiber, favorite, sort_key, weaving_details(kind, shafts, holes_per_tablet)'

/** What a project page loads from the projects table, for any type of project. */
export const sharedDetailColumns =
  'id, type, status, title, summary, description, project_date, fiber, fiber_size, fiber_details, favorite, sort_key'
export const weavingDetailColumns =
  'kind, shafts, tablet_count, holes_per_tablet, structure, width_on_loom_in, total_ends, sett_epi, length_on_loom_in, picks_per_project, ppi, project_count, fringe_per_project_in, sampling_in, loom_waste_in, length_take_up_pct, width_take_up_pct, length_shrinkage_pct, width_shrinkage_pct, wet_finishing, pre_length_in, pre_width_in, post_length_in, post_width_in'
/** Everything a project page loads. weaving_details is null until its first edit. */
export const detailColumns =
  `${sharedDetailColumns}, weaving_details(${weavingDetailColumns})` as const

export const projectListQuery = queryOptions({
  queryKey: ['projects'],
  queryFn: async ({ signal }) => {
    const { data } = await supabase
      .from('projects')
      .select(listColumns)
      .order('sort_key')
      .abortSignal(signal)
      .throwOnError()
    return data
  },
})

export type ListedProject = NonNullable<
  Awaited<ReturnType<NonNullable<typeof projectListQuery.queryFn>>>
>[number]

/** Postgres reports this when an id in the address is not a valid UUID. */
const invalidIdCode = '22P02'

const loadProject = async (projectId: string, signal: AbortSignal) => {
  const { data, error } = await supabase
    .from('projects')
    .select(detailColumns)
    .eq('id', projectId)
    .abortSignal(signal)
    .maybeSingle()
  if (error && error.code !== invalidIdCode) throw error
  return data
}

export type Project = NonNullable<Awaited<ReturnType<typeof loadProject>>>

/** Loads one project, or null if there is none with this id. */
export const projectQuery = (projectId: string) =>
  queryOptions({
    queryKey: ['projects', projectId],
    queryFn: ({ signal }) => loadProject(projectId, signal),
  })
