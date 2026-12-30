import { useQuery } from '@tanstack/react-query'
import { CardKind } from '../../../enums/cardKind'
import type { FileKind } from './fileMutations'
import { projectQuery } from './projectQueries'
import { useProjectAutosave } from './projectSaving'

/**
 * Whether an image or a WIF is its project's cover, and ways to change that. The database makes the first
 * image added the cover if none is chosen, and picks another when the cover is deleted. A project without
 * a cover shows its first WIF.
 */
export const useCoverChoice = (projectId: string, kind: FileKind, fileId: string) => {
  const { data: project } = useQuery(projectQuery(projectId))
  const { changes, change } = useProjectAutosave(projectId)
  const { cover_photo_id, cover_wif_id } = { ...project, ...changes }
  const chosenId = cover_photo_id ?? cover_wif_id
  return {
    isCover: fileId === (chosenId ?? project?.wifs[0]?.id),
    chooseCover: () => {
      // The first WIF can still be chosen, so that an image added later does not take its place.
      if (chosenId !== fileId)
        change({
          cover_photo_id: kind === CardKind.image ? fileId : null,
          cover_wif_id: kind === CardKind.wif ? fileId : null,
        })
    },
    /** For a deleted file: an unsaved choice of it could never be saved, so this goes back to the cover before. */
    forgetChoice: () => {
      if ((changes.cover_photo_id ?? changes.cover_wif_id) === fileId)
        change({ cover_photo_id: project?.cover_photo_id, cover_wif_id: project?.cover_wif_id })
    },
  }
}
