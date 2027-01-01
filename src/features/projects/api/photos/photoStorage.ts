import { readSavedPhoto } from '../../../../services/offline/savedPhotos'
import { supabase } from '../../../../services/supabase/client'

/** The private place for photo files. Migrations create it and decide who can reach what. */
export const photoStorage = () => supabase.storage.from('photos')

/** A photo file, from this device if it is saved here. */
export const loadPhotoFile = async (path: string) => {
  const savedPhoto = await readSavedPhoto(path)
  if (savedPhoto) return savedPhoto
  const { data, error } = await photoStorage().download(path)
  if (error) throw error
  return data
}
