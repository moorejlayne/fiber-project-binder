import { type QueryClient, queryOptions } from '@tanstack/react-query'
import { supabase } from '../../../services/supabase/client'

/** The cover, a photo or a WIF. Names the foreign key, because photos also belong to projects. */
const coverColumns =
  'cover_photo_id, cover_wif_id, cover_photo:photos!projects_cover_photo_id_fkey(thumbnail_path)' as const

/** What the project list shows of each project. */
const listColumns =
  `id, type, status, title, summary, project_date, fiber, favorite, sort_key, weaving_details(kind, shafts, holes_per_tablet), spinning_details(spinning_type, ply), dyeing_details(dye_type, method), ${coverColumns}` as const

/** What a project page loads from the projects table, for any type of project. */
export const sharedDetailColumns =
  `id, type, status, title, summary, description, project_date, fiber, fiber_size, fiber_details, favorite, sort_key, pdf_export_layouts, ${coverColumns}` as const
export const weavingDetailColumns =
  'kind, shafts, tablet_count, holes_per_tablet, structure, width_on_loom_in, total_ends, sett_epi, length_on_loom_in, picks_per_project, ppi, project_count, fringe_per_project_in, sampling_in, loom_waste_in, length_take_up_pct, width_take_up_pct, length_shrinkage_pct, width_shrinkage_pct, wet_finishing, pre_length_in, pre_width_in, post_length_in, post_width_in'
export const spinningDetailColumns =
  'spinning_type, ply, singles_thickness, yarn_thickness, yardage_yd, color, wet_finishing'
const spinningFiberColumns = 'id, name, weight_oz, sort_key'
export const dyeingDetailColumns =
  'dye_type, method, fiber_class, material_format, dry_weight_g, wet_finishing'
const dyeColumns = 'id, name, brand, hex, amount_g, form, liquid_ml, mixed_with, sort_key'
const stepColumns = 'id, name, description, temperature, duration, is_done, outcome, sort_key'
/** Everything a project page loads. The details of a type of project are null until their first edit. */
export const detailColumns =
  `${sharedDetailColumns}, weaving_details(${weavingDetailColumns}), spinning_details(${spinningDetailColumns}), spinning_fibers(${spinningFiberColumns}), dyeing_details(${dyeingDetailColumns}), dyes(${dyeColumns}), dyeing_steps(${stepColumns})` as const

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

/** Reloads the list after a change that can show there. */
export const reloadProjectList = (queryClient: QueryClient) =>
  void queryClient.invalidateQueries({ queryKey: projectListQuery.queryKey, exact: true })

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

/** Reloads a project and the list after its images or WIFs change, because the database may pick another cover. */
export const reloadCover = (queryClient: QueryClient, projectId: string) => {
  reloadProjectList(queryClient)
  void queryClient.invalidateQueries({ queryKey: projectQuery(projectId).queryKey, exact: true })
}
