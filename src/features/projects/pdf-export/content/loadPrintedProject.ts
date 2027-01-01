import type { QueryClient } from '@tanstack/react-query'
import { type Card, cardsQuery } from '../../api/cardQueries'
import { defaultDyeingDetails } from '../../api/dyeing/dyeingSaving'
import { palettesQuery } from '../../api/palettes/paletteQueries'
import { projectQuery } from '../../api/projectQueries'
import { defaultWeavingDetails } from '../../api/projectSaving'
import { compareSortKeys } from '../../api/sortKeys'
import { defaultSpinningDetails } from '../../api/spinning/spinningSaving'
import { listYarns } from '../../api/yarns/yarnMutations'
import { projectYarnsQuery, YarnList } from '../../api/yarns/yarnQueries'
import type { PrintedProject } from '../file/describeBlock'
import { type ContentItem, getContentItems } from './contentTree'

/**
 * Loads what a project can print, as the database has it now. For outside the project's pages, where hooks
 * also show edits that are not saved yet.
 */
export const loadPrintedProject = async (
  queryClient: QueryClient,
  projectId: string,
  isShown: (card: Card) => boolean,
): Promise<{ printed: PrintedProject; items: ContentItem[] }> => {
  const [project, cards, palettes, yarns] = await Promise.all([
    queryClient.fetchQuery({ ...projectQuery(projectId), staleTime: 0 }),
    queryClient.fetchQuery({ ...cardsQuery(projectId), staleTime: 0 }),
    queryClient.fetchQuery({ ...palettesQuery(projectId), staleTime: 0 }),
    queryClient.fetchQuery({ ...projectYarnsQuery(projectId), staleTime: 0 }),
  ])
  if (!project) throw new Error('The project is gone.')
  return {
    printed: {
      project,
      details: { ...defaultWeavingDetails, ...project.weaving_details },
      spinningDetails: { ...defaultSpinningDetails, ...project.spinning_details },
      dyeingDetails: { ...defaultDyeingDetails, ...project.dyeing_details },
      fibers: project.spinning_fibers.toSorted(compareSortKeys),
    },
    items: getContentItems({
      type: project.type,
      cards: cards.filter(isShown).sort(compareSortKeys),
      palettes: palettes.toSorted(compareSortKeys),
      yarns,
      yarnOptions: listYarns(yarns, YarnList.option).sort(compareSortKeys),
      finalYarns: listYarns(yarns, YarnList.finalDesign).sort(compareSortKeys),
      dyes: project.dyes.toSorted(compareSortKeys),
      steps: project.dyeing_steps.toSorted(compareSortKeys),
    }),
  }
}
