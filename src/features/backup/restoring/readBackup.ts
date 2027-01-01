import { openZip } from '../../../services/zip/openZip'
import {
  type BackupContent,
  dataFileName,
  getPhotoFileName,
  listPhotoPaths,
  photoFolder,
} from '../backupFile'

const isBackup = (content: Partial<BackupContent> | null): content is BackupContent => {
  const tables = content?.data?.tables
  return [tables?.projects, tables?.library_yarns, tables?.photos].every(Array.isArray)
}

/**
 * Reads the data of a backup, and finds its photos. Safari on a Mac unpacks downloads, and zipping the folder
 * again puts everything one folder deeper, which is fine. Fails if the file is not a backup, or is damaged.
 */
export const readBackup = async (file: File) => {
  const zippedFiles = await openZip(file)
  const dataPath = [...zippedFiles.keys()].find(
    // A Mac adds its own files in this folder, with the same names.
    (name) => `/${name}`.endsWith(`/${dataFileName}`) && !name.startsWith('__MACOSX/'),
  )
  if (!dataPath) throw new Error('The zip file is not a backup.')
  const content = JSON.parse(
    await (await zippedFiles.get(dataPath)!()).text(),
  ) as Partial<BackupContent> | null
  if (!isBackup(content)) throw new Error('The data file is not a backup.')

  const folder = `${dataPath.slice(0, -dataFileName.length)}${photoFolder}`
  const { photos } = content.data.tables
  const photoFiles = new Map(
    photos.flatMap(listPhotoPaths).flatMap((path) => {
      const name = getPhotoFileName(path)
      const read = zippedFiles.get(`${folder}${name}`)
      return read ? [[name, read] as const] : []
    }),
  )
  const missingPhotoCount = photos.filter(
    ({ storage_path }) => !photoFiles.has(getPhotoFileName(storage_path)),
  ).length
  return { ...content, photoFiles, missingPhotoCount }
}

export type Backup = Awaited<ReturnType<typeof readBackup>>
