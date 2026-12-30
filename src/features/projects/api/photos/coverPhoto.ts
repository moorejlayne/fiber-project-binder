import { useQuery } from '@tanstack/react-query'
import { CardKind } from '../../../../enums/cardKind'
import { CardSection } from '../../../../enums/cardSection'
import type { Card } from '../cardQueries'
import { type ListedProject, projectQuery } from '../projectQueries'
import { useProjectAutosave } from '../projectSaving'

/** Where the thumbnail of a listed project's cover is: the chosen photo, or else its first image. */
export const getCoverPath = ({ cover_photo, images }: ListedProject) =>
  (cover_photo ?? images[0]?.photo)?.thumbnail_path

/** The image that is the cover while none is chosen: the first one, with the sections in the order of the tabs. */
export const getFirstImage = (sortedCards: Card[]) => {
  const images = sortedCards.filter((card) => card.kind === CardKind.image)
  return Object.values(CardSection)
    .map((section) => images.find((image) => image.section === section))
    .find(Boolean)
}

/** Whether an image is its project's cover, and a way to choose it or go back to the first image. */
export const useCoverChoice = (projectId: string, photoId: string, isFirstImage: boolean) => {
  const { data: project } = useQuery(projectQuery(projectId))
  const { changes, change } = useProjectAutosave(projectId)
  const chosenId = { ...project, ...changes }.cover_photo_id
  const isChosen = chosenId === photoId
  return {
    isCover: chosenId ? isChosen : isFirstImage,
    isChosen,
    setIsChosen: (shouldChoose: boolean) =>
      change({ cover_photo_id: shouldChoose ? photoId : null }),
  }
}
