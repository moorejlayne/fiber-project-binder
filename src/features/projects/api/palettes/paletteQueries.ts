import { queryOptions } from '@tanstack/react-query'
import { supabase } from '../../../../services/supabase/client'

const loadPalettes = async (projectId: string, signal: AbortSignal) => {
  const { data } = await supabase
    .from('palettes')
    .select('id, name, sort_key')
    .eq('project_id', projectId)
    .abortSignal(signal)
    .throwOnError()
  return data
}

/** A named group of colors. Which yarns are in it is in the swatches of each ProjectYarn. */
export type Palette = Awaited<ReturnType<typeof loadPalettes>>[number]

export const palettesQuery = (projectId: string) =>
  queryOptions({
    queryKey: ['projects', projectId, 'palettes'],
    queryFn: ({ signal }) => loadPalettes(projectId, signal),
  })
