import { supabase } from '../../../services/supabase/client'
import type { Json } from '../../../services/supabase/database.types'
import { getAccountId, uploadFile } from '../../projects/api/photos/photoMutations'
import { photoStorage } from '../../projects/api/photos/photoStorage'
import { type BackupData, listPhotoPaths } from '../backupFile'
import type { Backup } from './readBackup'

const filesPerList = 1000
const uploadsAtOnce = 6
const dayInMilliseconds = 24 * 60 * 60 * 1000

/** The names of all files in the account's folder. */
const listStoredFiles = async (folder: string) => {
  const names = new Set<string>()
  for (let offset = 0; ; offset += filesPerList) {
    const { data, error } = await photoStorage().list(folder, { limit: filesPerList, offset })
    if (error) throw error
    for (const { name } of data) names.add(name)
    if (data.length < filesPerList) return names
  }
}

/** Uploads the photos of a backup that the storage does not have. */
const uploadMissingPhotos = async (
  photoFiles: Backup['photoFiles'],
  onProgress: (doneCount: number, photoCount: number) => void,
) => {
  const folder = await getAccountId()
  const { data: currentData } = await supabase.rpc('make_backup').throwOnError()
  const usedPaths = new Set((currentData as BackupData).tables.photos.flatMap(listPhotoPaths))
  // Files that no photo uses now could be on their way out, or stay behind if this stops halfway. Listing them
  // for tomorrow prevents both. Files in use must never be listed, because they would then be deleted.
  const unusedPaths = [...photoFiles.keys()]
    .map((name) => `${folder}/${name}`)
    .filter((path) => !usedPaths.has(path))
  const tomorrow = new Date(Date.now() + dayInMilliseconds).toISOString()
  if (unusedPaths.length > 0)
    await supabase
      .from('unused_files')
      .upsert(unusedPaths.map((path) => ({ path, remove_after: tomorrow })))
      .throwOnError()

  const storedFiles = await listStoredFiles(folder)
  const missingFiles = [...photoFiles].filter(([name]) => !storedFiles.has(name))
  for (let start = 0; start < missingFiles.length; start += uploadsAtOnce) {
    onProgress(start, missingFiles.length)
    await Promise.all(
      missingFiles
        .slice(start, start + uploadsAtOnce)
        .map(async ([name, read]) =>
          uploadFile(`${folder}/${name}`, new Blob([await read()], { type: 'image/jpeg' })),
        ),
    )
  }
}

/** Replaces everything in the account with a backup. Until the last step, nothing that is shown changes. */
export const restoreFromBackup = async (
  { data, photoFiles }: Backup,
  onProgress: (doneCount: number, photoCount: number) => void,
) => {
  await uploadMissingPhotos(photoFiles, onProgress)
  await supabase.rpc('restore_backup', { backup: data as unknown as Json }).throwOnError()
}
