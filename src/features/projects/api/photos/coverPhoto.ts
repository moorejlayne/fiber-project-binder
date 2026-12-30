import { useQuery } from '@tanstack/react-query'
import { type ListedProject, projectQuery } from '../projectQueries'
import { useProjectAutosave } from '../projectSaving'

/** Where the thumbnail of a listed project's cover is: the chosen photo, or else its first image. */
export const getCoverPath = ({ cover_photo, images }: ListedProject) =>
  (cover_photo ?? images[0]?.photo)?.thumbnail_path

/** Whether a photo was chosen as its project's cover, and a way to choose it or go back to the first image. */
export const useCoverChoice = (projectId: string, photoId: string) => {
  const { data: project } = useQuery(projectQuery(projectId))
  const { changes, change } = useProjectAutosave(projectId)
  const coverId = { ...project, ...changes }.cover_photo_id
  return {
    isCover: coverId === photoId,
    setIsCover: (isCover: boolean) => change({ cover_photo_id: isCover ? photoId : null }),
  }
}
