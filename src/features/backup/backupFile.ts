import type { Tables } from '../../services/supabase/database.types'

/** What the app reads from the rows of a backup. They also have the other columns, except owner_id. */
type BackupTables = {
  projects: Pick<Tables<'projects'>, 'id' | 'title' | 'pdf_export_layouts'>[]
  library_yarns: object[]
  photos: Pick<Tables<'photos'>, 'id' | 'project_id' | 'storage_path' | 'thumbnail_path'>[]
  wifs: Pick<Tables<'wifs'>, 'project_id' | 'filename' | 'wif_text'>[]
}

/** What the database function make_backup returns, and restore_backup takes. */
export type BackupData = { version: number; tables: BackupTables }

/** The contents of the data file in a backup. */
export type BackupContent = { madeAt: string; data: BackupData }

/** The names in the zip file. Older backups have them too, so they must never change. */
export const dataFileName = 'backup.json'
export const photoFolder = 'Photos/'

/** The name of a stored file without the account's folder, which another account does not have. */
export const getPhotoFileName = (path: string) => path.slice(path.indexOf('/') + 1)

export const listPhotoPaths = ({
  storage_path,
  thumbnail_path,
}: Pick<Tables<'photos'>, 'storage_path' | 'thumbnail_path'>) => [storage_path, thumbnail_path]

export const formatCounts = ({ projects, library_yarns, photos }: BackupTables) =>
  [
    [projects.length, 'project', 'projects'] as const,
    [photos.length, 'photo', 'photos'] as const,
    [library_yarns.length, 'library yarn', 'library yarns'] as const,
  ]
    .map(([count, one, several]) => `${count.toLocaleString()} ${count === 1 ? one : several}`)
    .join(', ')
