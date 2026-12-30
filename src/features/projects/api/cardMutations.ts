import { useMutation, useQueryClient } from '@tanstack/react-query'
import { generateKeyBetween } from 'fractional-indexing'
import { CardKind } from '../../../enums/cardKind'
import type { CardSection } from '../../../enums/cardSection'
import { useAutosave, useAutosaveStore } from '../../../services/autosave/useAutosave'
import { supabase } from '../../../services/supabase/client'
import { cardColumns, cardsQuery } from './cardQueries'
import { updateLoadedData } from './loadedData'
import { projectSaveKey } from './projectSaving'

/** Starts with the project's key, so deleting the project drops its cards' unsaved edits too. */
const cardSaveKey = (projectId: string, cardId: string) =>
  `${projectSaveKey(projectId)}cards/${cardId}`

/**
 * Adds a blank note after the section's last card, whose sort key it takes. onAdded runs just before
 * the note appears.
 */
export const useAddNote = (
  projectId: string,
  section: CardSection,
  onAdded: (cardId: string) => void,
) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (lastSortKey: string | null) => {
      const { data } = await supabase
        .from('cards')
        .insert({
          id: crypto.randomUUID(),
          project_id: projectId,
          section,
          kind: CardKind.note,
          sort_key: generateKeyBetween(lastSortKey, null),
        })
        .select(cardColumns)
        .single()
        .throwOnError()
      return data
    },
    onSuccess: (card) => {
      onAdded(card.id)
      return updateLoadedData(queryClient, cardsQuery(projectId).queryKey, (cards) => [
        ...cards,
        card,
      ])
    },
  })
}

/** Saves a card's text as it is edited. */
export const useCardAutosave = (projectId: string, cardId: string) => {
  const queryClient = useQueryClient()
  return useAutosave<{ body: string }>(cardSaveKey(projectId, cardId), async (changes) => {
    const { data } = await supabase
      .from('cards')
      .update(changes)
      .eq('id', cardId)
      .select(cardColumns)
      .single()
      .throwOnError()
    await updateLoadedData(queryClient, cardsQuery(projectId).queryKey, (cards) =>
      cards.map((card) => (card.id === cardId ? data : card)),
    )
  })
}

export const useDeleteCard = (projectId: string, cardId: string) => {
  const queryClient = useQueryClient()
  const autosaveStore = useAutosaveStore()
  return useMutation({
    mutationFn: async () => {
      await supabase.from('cards').delete().eq('id', cardId).throwOnError()
    },
    onSuccess: () => {
      autosaveStore.forget(cardSaveKey(projectId, cardId))
      return updateLoadedData(queryClient, cardsQuery(projectId).queryKey, (cards) =>
        cards.filter((card) => card.id !== cardId),
      )
    },
  })
}
