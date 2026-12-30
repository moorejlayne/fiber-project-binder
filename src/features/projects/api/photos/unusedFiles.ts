import { supabase } from '../../../../services/supabase/client'
import { photoStorage } from './photoStorage'

const batchSize = 50

/**
 * Deletes the photo files that the database lists as no longer used. What fails, such as without a
 * connection, stays on the list for the next time.
 */
export const removeUnusedFiles = async () => {
  let removedCount = batchSize
  // A full batch means there can be more.
  while (removedCount === batchSize) {
    const { data: files } = await supabase
      .from('unused_files')
      .select('path')
      // The database reads this word as its own current time.
      .lte('remove_after', 'now')
      .limit(batchSize)
      .throwOnError()
    if (files.length === 0) return
    const paths = files.map((file) => file.path)
    const { error } = await photoStorage().remove(paths)
    if (error) throw error
    await supabase.from('unused_files').delete().in('path', paths).throwOnError()
    removedCount = paths.length
  }
}

/** Runs it in the background. Nobody has to know if it fails, because it runs again later. */
export const removeUnusedFilesQuietly = () => void removeUnusedFiles().catch(() => undefined)
