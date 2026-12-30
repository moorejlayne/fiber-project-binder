import { queryOptions } from '@tanstack/react-query'
import { supabase } from '../../../../services/supabase/client'

const describingColumns = 'brand, line, color_name, color_number, hex, fiber, size' as const

const yarnColumns =
  `id, library_yarn_id, ${describingColumns}, in_stash, library_yarn:library_yarns(${describingColumns}), option:yarn_options(sort_key), final_design:final_design_yarns(sort_key, yardage_role, ends, picks), swatches:palette_swatches(palette_id, sort_key)` as const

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

/** How the Final Design uses a yarn. */
export type FinalDesignEntry = NonNullable<ProjectYarn['final_design']>

/** The lists of a project that a yarn can be in, by the field of ProjectYarn that is not null then. */
export const YarnList = { option: 'option', finalDesign: 'final_design' } as const
export type YarnList = (typeof YarnList)[keyof typeof YarnList]

export const projectYarnsQuery = (projectId: string) =>
  queryOptions({
    queryKey: ['projects', projectId, 'yarns'],
    queryFn: ({ signal }) => loadYarns(projectId, signal),
  })
