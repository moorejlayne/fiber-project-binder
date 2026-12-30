import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query'
import { generateKeyBetween } from 'fractional-indexing'
import { useMemo, useSyncExternalStore } from 'react'
import { CardKind } from '../../../enums/cardKind'
import type { CardSection } from '../../../enums/cardSection'
import { useAutosave, useAutosaveStore } from '../../../services/autosave/useAutosave'
import { supabase } from '../../../services/supabase/client'
import { type Card, cardColumns, cardsQuery } from './cardQueries'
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

type CardChanges = Partial<Pick<Card, 'body' | 'sort_key'>>

const saveCard = async (
  queryClient: QueryClient,
  projectId: string,
  cardId: string,
  changes: CardChanges,
) => {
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
}

/** Saves a card's text as it is edited. */
export const useCardAutosave = (projectId: string, cardId: string) => {
  const queryClient = useQueryClient()
  return useAutosave<CardChanges>(cardSaveKey(projectId, cardId), (changes) =>
    saveCard(queryClient, projectId, cardId, changes),
  )
}

/** The cards in their order, including moves that are not saved yet. */
export const useSortedCards = (projectId: string, cards: Card[]) => {
  const autosaveStore = useAutosaveStore()
  // One text for all the sort keys, so that React can tell whether any of them changed.
  const sortKeys = useSyncExternalStore(autosaveStore.subscribe, () =>
    JSON.stringify(
      cards.map(
        ({ id, sort_key }) =>
          (autosaveStore.getChanges(cardSaveKey(projectId, id)) as CardChanges).sort_key ??
          sort_key,
      ),
    ),
  )
  return useMemo(() => {
    const currentSortKeys = JSON.parse(sortKeys) as string[]
    return cards
      .map((card, index) => ({ ...card, sort_key: currentSortKeys[index] ?? card.sort_key }))
      .sort((first, second) => compareSortKeys(first.sort_key, second.sort_key))
  }, [cards, sortKeys])
}

/** As the database orders them: by character code, not by the rules of a language. */
const compareSortKeys = (first: string, second: string) =>
  first === second ? 0 : first < second ? -1 : 1

/** Moves a card to another place among the sorted cards of its section, and saves that. */
export const useMoveCard = (projectId: string) => {
  const queryClient = useQueryClient()
  const autosaveStore = useAutosaveStore()
  return (sortedCards: Card[], oldIndex: number, newIndex: number) => {
    const movedCard = sortedCards[oldIndex]
    if (!movedCard) return
    const otherCards = sortedCards.toSpliced(oldIndex, 1)
    const previousSortKey = otherCards[newIndex - 1]?.sort_key ?? null
    // Cards added on two devices at once can share a sort key, and nothing fits between those.
    const nextCard = otherCards
      .slice(newIndex)
      .find((card) => previousSortKey === null || card.sort_key > previousSortKey)
    autosaveStore.change(
      cardSaveKey(projectId, movedCard.id),
      { sort_key: generateKeyBetween(previousSortKey, nextCard?.sort_key ?? null) },
      (changes) => saveCard(queryClient, projectId, movedCard.id, changes),
    )
  }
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
