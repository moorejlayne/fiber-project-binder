import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useSortedCards } from '../../api/cardMutations'
import { cardsQuery } from '../../api/cardQueries'
import { paletteSaveKey } from '../../api/palettes/paletteMutations'
import { palettesQuery } from '../../api/palettes/paletteQueries'
import { useProjectItems } from '../../api/projectItems'
import type { Project } from '../../api/projectQueries'
import { useSortedItems } from '../../api/useSortedItems'
import { listSaveKey, listYarns } from '../../api/yarns/yarnMutations'
import { projectYarnsQuery, YarnList } from '../../api/yarns/yarnQueries'
import { getContentItems } from './contentTree'

const useSortedYarns = (projectId: string, list: YarnList) => {
  const { data: yarns } = useQuery(projectYarnsQuery(projectId))
  const listedYarns = useMemo(() => listYarns(yarns ?? [], list), [yarns, list])
  return useSortedItems(listedYarns, ({ id }) => listSaveKey(projectId, id, list))
}

/** Loads what a project can print. The items are null until all of it is there. */
export const useProjectContent = (project: Project) => {
  const { id: projectId, type } = project
  const dyes = useProjectItems(project, 'dyes')
  const steps = useProjectItems(project, 'dyeing_steps')
  const cards = useQuery(cardsQuery(projectId))
  const palettes = useQuery(palettesQuery(projectId))
  const yarns = useQuery(projectYarnsQuery(projectId))
  const sortedCards = useSortedCards(projectId, cards.data ?? [])
  const sortedPalettes = useSortedItems(palettes.data ?? [], ({ id }) =>
    paletteSaveKey(projectId, id),
  )
  const yarnOptions = useSortedYarns(projectId, YarnList.option)
  const finalYarns = useSortedYarns(projectId, YarnList.finalDesign)
  const allYarns = cards.data && palettes.data && yarns.data

  return {
    hasFailed: [cards, palettes, yarns].some(({ isLoadingError }) => isLoadingError),
    items: useMemo(
      () =>
        allYarns
          ? getContentItems({
              type,
              cards: sortedCards,
              palettes: sortedPalettes,
              yarns: allYarns,
              yarnOptions,
              finalYarns,
              dyes,
              steps,
            })
          : null,
      [type, sortedCards, sortedPalettes, allYarns, yarnOptions, finalYarns, dyes, steps],
    ),
  }
}
