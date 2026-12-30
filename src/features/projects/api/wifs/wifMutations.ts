import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query'
import { CardKind } from '../../../../enums/cardKind'
import type { CardSection } from '../../../../enums/cardSection'
import { supabase } from '../../../../services/supabase/client'
import { parseWif, readWifFile } from '../../../../services/wif/parseWif'
import { useDropCard } from '../cardMutations'
import type { Card } from '../cardQueries'
import { reloadCover } from '../projectQueries'
import { wifTextQuery } from './wifQueries'

/** Adds a WIF file and a card for it. Fails if there is no draft in the file. */
export const addWif = async (
  queryClient: QueryClient,
  projectId: string,
  section: CardSection,
  sortKey: string,
  file: File,
) => {
  const text = await readWifFile(file)
  const draft = parseWif(text)
  if (!draft) throw new Error('There is no draft in this file.')
  const { shafts, treadles, ends, picks, shed, drive } = draft
  const wif = { id: crypto.randomUUID(), filename: file.name, shafts, treadles, ends, picks }
  const card: Card = {
    id: crypto.randomUUID(),
    section,
    kind: CardKind.wif,
    body: '',
    sort_key: sortKey,
    photo: null,
    wif,
  }
  await supabase
    .rpc('add_wif_card', {
      card_id: card.id,
      wif_id: wif.id,
      project_id: projectId,
      section,
      sort_key: sortKey,
      filename: file.name,
      wif_text: text,
      shafts,
      treadles,
      ends,
      picks,
      ...(shed && { shed }),
      ...(drive && { drive }),
    })
    .throwOnError()
  queryClient.setQueryData(wifTextQuery(wif.id).queryKey, text)
  reloadCover(queryClient, projectId)
  return card
}

/** Deletes a WIF file with its card. */
export const useDeleteWif = (projectId: string, card: Card) => {
  const queryClient = useQueryClient()
  const dropCard = useDropCard(projectId, card.id)
  return useMutation({
    mutationFn: async () => {
      await supabase.from('wifs').delete().eq('id', card.wif!.id).throwOnError()
    },
    onSuccess: () => {
      reloadCover(queryClient, projectId)
      return dropCard()
    },
  })
}
