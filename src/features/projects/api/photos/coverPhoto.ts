import { useQuery } from '@tanstack/react-query'
import { projectQuery } from '../projectQueries'
import { useProjectAutosave } from '../projectSaving'

/**
 * Whether an image is its project's cover, and ways to change that. The database makes the first image
 * added the cover, and picks another when the cover is deleted.
 */
export const useCoverChoice = (projectId: string, photoId: string) => {
  const { data: project } = useQuery(projectQuery(projectId))
  const { changes, change } = useProjectAutosave(projectId)
  const isCover = { ...project, ...changes }.cover_photo_id === photoId
  return {
    isCover,
    chooseCover: () => {
      if (!isCover) change({ cover_photo_id: photoId })
    },
    /** For a deleted image: an unsaved choice of it could never be saved, so this goes back to the cover before. */
    forgetChoice: () => {
      if (changes.cover_photo_id === photoId) change({ cover_photo_id: project?.cover_photo_id })
    },
  }
}
