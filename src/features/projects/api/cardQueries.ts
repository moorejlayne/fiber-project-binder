import { queryOptions } from '@tanstack/react-query'
import { supabase } from '../../../services/supabase/client'

export const cardColumns =
  'id, section, kind, body, sort_key, photo:photos(id, storage_path, thumbnail_path, width, height), wif:wifs(id, filename, shafts, treadles, ends, picks)'

const loadCards = async (projectId: string, signal: AbortSignal) => {
  const { data } = await supabase
    .from('cards')
    .select(cardColumns)
    .eq('project_id', projectId)
    .order('sort_key')
    .abortSignal(signal)
    .throwOnError()
  return data
}

export type Card = Awaited<ReturnType<typeof loadCards>>[number]

/** Every card of a project, for all its tabs, in the order to show them. */
export const cardsQuery = (projectId: string) =>
  queryOptions({
    queryKey: ['projects', projectId, 'cards'],
    queryFn: ({ signal }) => loadCards(projectId, signal),
  })
