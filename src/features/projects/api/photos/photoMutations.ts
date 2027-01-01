import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query'
import { CardKind } from '../../../../enums/cardKind'
import type { CardSection } from '../../../../enums/cardSection'
import { prepareImage } from '../../../../services/images/prepareImage'
import { supabase } from '../../../../services/supabase/client'
import { useDropCard } from '../cardMutations'
import type { Card } from '../cardQueries'
import { reloadCover } from '../projectQueries'
import { photoStorage } from './photoStorage'
import { removeUnusedFilesQuietly } from './unusedFiles'

/** The files never change, so browsers can keep them for a year. */
const uploadOptions = { contentType: 'image/jpeg', cacheControl: '31536000' }

export const uploadFile = async (path: string, file: Blob) => {
  const { error } = await photoStorage().upload(path, file, uploadOptions)
  if (error) throw error
}

export const getAccountId = async () => {
  const { data, error } = await supabase.auth.getSession()
  if (!data.session) throw error ?? new Error('Signed out.')
  return data.session.user.id
}

/** Adds an image file and a card for it. */
export const addImage = async (
  queryClient: QueryClient,
  projectId: string,
  section: CardSection,
  sortKey: string,
  file: File,
) => {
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
    wif: null,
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
  reloadCover(queryClient, projectId)
  return card
}

/** Deletes a photo with its card. The database lists the files, which are then removed. */
export const useDeleteImage = (projectId: string, card: Card) => {
  const queryClient = useQueryClient()
  const dropCard = useDropCard(projectId, card.id)
  return useMutation({
    mutationFn: async () => {
      await supabase.from('photos').delete().eq('id', card.photo!.id).throwOnError()
    },
    onSuccess: () => {
      removeUnusedFilesQuietly()
      reloadCover(queryClient, projectId)
      return dropCard()
    },
  })
}
