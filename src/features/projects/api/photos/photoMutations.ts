import { useMutation, useQueryClient } from '@tanstack/react-query'
import { generateKeyBetween } from 'fractional-indexing'
import { useState } from 'react'
import { CardKind } from '../../../../enums/cardKind'
import type { CardSection } from '../../../../enums/cardSection'
import { useAutosaveStore } from '../../../../services/autosave/useAutosave'
import { prepareImage } from '../../../../services/images/prepareImage'
import { supabase } from '../../../../services/supabase/client'
import { cardSaveKey } from '../cardMutations'
import { type Card, cardsQuery } from '../cardQueries'
import { updateLoadedData } from '../loadedData'
import { reloadCover } from '../projectQueries'
import { photoStorage } from './photoStorage'
import { removeUnusedFilesQuietly } from './unusedFiles'

/** The files never change, so browsers can keep them for a year. */
const uploadOptions = { contentType: 'image/jpeg', cacheControl: '31536000' }

const uploadFile = async (path: string, file: Blob) => {
  const { error } = await photoStorage().upload(path, file, uploadOptions)
  if (error) throw error
}

const getAccountId = async () => {
  const { data, error } = await supabase.auth.getSession()
  if (!data.session) throw error ?? new Error('Signed out.')
  return data.session.user.id
}

const addImage = async (projectId: string, section: CardSection, sortKey: string, file: File) => {
  const { photo, thumbnail, width, height } = await prepareImage(file)
  const pathStart = `${await getAccountId()}/${crypto.randomUUID()}`
  const paths = { photo: `${pathStart}.jpg`, thumbnail: `${pathStart}-thumbnail.jpg` }
  // Listed first, so that the files are removed later if this stops before the card is added.
  await supabase
    .from('unused_files')
    .insert([{ path: paths.photo }, { path: paths.thumbnail }])
    .throwOnError()
  await Promise.all([uploadFile(paths.photo, photo), uploadFile(paths.thumbnail, thumbnail)])
  const card: Card = {
    id: crypto.randomUUID(),
    section,
    kind: CardKind.image,
    body: '',
    sort_key: sortKey,
    photo: {
      id: crypto.randomUUID(),
      storage_path: paths.photo,
      thumbnail_path: paths.thumbnail,
      width,
      height,
    },
  }
  await supabase
    .rpc('add_image_card', {
      card_id: card.id,
      photo_id: card.photo!.id,
      project_id: projectId,
      section,
      sort_key: sortKey,
      storage_path: paths.photo,
      thumbnail_path: paths.thumbnail,
      width,
      height,
    })
    .throwOnError()
  return card
}

const askBeforeClosing = (event: BeforeUnloadEvent) => event.preventDefault()

/**
 * Adds image files as cards, one after another, following the card whose sort key it takes. A file that
 * fails does not stop the others. The result lists the names of the ones that failed.
 */
export const useAddImages = (projectId: string, section: CardSection) => {
  const queryClient = useQueryClient()
  const [progress, setProgress] = useState('')
  const mutation = useMutation({
    mutationFn: async ({ files, lastSortKey }: { files: File[]; lastSortKey: string | null }) => {
      const failedNames: string[] = []
      let previousSortKey = lastSortKey
      window.addEventListener('beforeunload', askBeforeClosing)
      try {
        for (const [index, file] of files.entries()) {
          setProgress(files.length === 1 ? 'Adding…' : `Adding ${index + 1} of ${files.length}…`)
          try {
            const card = await addImage(
              projectId,
              section,
              generateKeyBetween(previousSortKey, null),
              file,
            )
            previousSortKey = card.sort_key
            await updateLoadedData(queryClient, cardsQuery(projectId).queryKey, (cards) => [
              ...cards,
              card,
            ])
            reloadCover(queryClient, projectId)
          } catch {
            failedNames.push(file.name)
          }
        }
      } finally {
        window.removeEventListener('beforeunload', askBeforeClosing)
      }
      return failedNames
    },
  })
  return { ...mutation, progress, failedNames: mutation.data ?? [] }
}

/** Deletes a photo with its card. The database lists the files, which are then removed. */
export const useDeleteImage = (projectId: string, card: Card) => {
  const queryClient = useQueryClient()
  const autosaveStore = useAutosaveStore()
  return useMutation({
    mutationFn: async () => {
      await supabase.from('photos').delete().eq('id', card.photo!.id).throwOnError()
    },
    onSuccess: () => {
      removeUnusedFilesQuietly()
      reloadCover(queryClient, projectId)
      autosaveStore.forget(cardSaveKey(projectId, card.id))
      return updateLoadedData(queryClient, cardsQuery(projectId).queryKey, (cards) =>
        cards.filter((otherCard) => otherCard.id !== card.id),
      )
    },
  })
}
