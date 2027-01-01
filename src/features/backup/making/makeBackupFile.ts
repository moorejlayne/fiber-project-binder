import type { QueryClient } from '@tanstack/react-query'
import { cleanFileName } from '../../../services/files/downloadFile'
import { supabase } from '../../../services/supabase/client'
import { makeZip, type NamedFile } from '../../../services/zip/makeZip'
import { loadPhotoFile } from '../../projects/api/photos/photoStorage'
import { loadPrintedProject } from '../../projects/pdf-export/content/loadPrintedProject'
import { getBlocks } from '../../projects/pdf-export/content/contentTree'
import { makeCutChecker, makePdf } from '../../projects/pdf-export/file/makePdf'
import { PageFormat, pageFormatLabels } from '../../projects/pdf-export/layout/pageFormats'
import { readSavedLayout } from '../../projects/pdf-export/layout/useLayout'
import { getWholeLayout } from '../../projects/pdf-export/layout/wholeLayout'
import { titleOrPlaceholder } from '../../projects/projectLabels'
import {
  type BackupContent,
  type BackupData,
  dataFileName,
  getPhotoFileName,
  listPhotoPaths,
  photoFolder,
} from '../backupFile'

/** Two projects can have the same title. Some computers do not tell capitals apart in file names. */
const makeNameChooser = () => {
  const usedNames = new Set<string>()
  return (folder: string, name: string, extension: string) => {
    const cleanName = cleanFileName(name)
    let chosenName = `${folder}/${cleanName}${extension}`
    for (let number = 2; usedNames.has(chosenName.toLowerCase()); number += 1)
      chosenName = `${folder}/${cleanName} (${number})${extension}`
    usedNames.add(chosenName.toLowerCase())
    return chosenName
  }
}

/** The file, or null if the storage does not have it. Any other failure stops the backup. */
const loadPhotoIfStored = async (path: string) => {
  try {
    return await loadPhotoFile(path)
  } catch (error) {
    if ((error as { statusCode?: string }).statusCode === '404') return null
    throw error
  }
}

/**
 * Makes one zip file with everything in the account: the data and photos that a restore needs, and WIF files and
 * PDFs that can be used without the app.
 */
export const makeBackupFile = async (
  queryClient: QueryClient,
  onProgress: (doneCount: number, projectCount: number) => void,
) => {
  const madeAt = new Date()
  const { data: answer } = await supabase.rpc('make_backup').throwOnError()
  const data = answer as BackupData
  const { projects, photos, wifs } = data.tables
  const content: BackupContent = { madeAt: madeAt.toISOString(), data }
  const files: NamedFile[] = [{ name: dataFileName, content: new Blob([JSON.stringify(content)]) }]
  /** What the backup goes without, in words for the person who made it. */
  const problems: string[] = []
  const chooseName = makeNameChooser()
  const isCut = await makeCutChecker()

  for (const [index, project] of projects.entries()) {
    onProgress(index, projects.length)
    const title = titleOrPlaceholder(project.title)
    const photoFiles = new Map<string, Blob>()
    const paths = photos
      .filter(({ project_id }) => project_id === project.id)
      .flatMap(listPhotoPaths)
    await Promise.all(
      paths.map(async (path) => {
        const file = await loadPhotoIfStored(path)
        if (file) photoFiles.set(path, file)
        else if (!path.endsWith('-thumbnail.jpg'))
          problems.push(`A photo of “${title}” is missing.`)
      }),
    )
    for (const [path, file] of photoFiles)
      files.push({ name: `${photoFolder}${getPhotoFileName(path)}`, content: file })
    for (const wif of wifs.filter(({ project_id }) => project_id === project.id))
      files.push({
        name: chooseName('WIFs', `${title} - ${wif.filename.replace(/\.wif$/i, '')}`, '.wif'),
        content: new Blob([wif.wif_text]),
      })

    try {
      const { printed, items } = await loadPrintedProject(
        queryClient,
        project.id,
        ({ photo }) => !photo || photoFiles.has(photo.storage_path),
      )
      const savedFormats = Object.values(PageFormat).filter((format) =>
        readSavedLayout(project.pdf_export_layouts, format, items),
      )
      for (const format of savedFormats.length > 0 ? savedFormats : [PageFormat.letter]) {
        const layout = getWholeLayout(
          readSavedLayout(project.pdf_export_layouts, format, items),
          items,
          format,
          (block, size) => isCut(printed, format, block, size),
        )
        const pdf = await makePdf(
          { printed, blocks: getBlocks(items), format, layout },
          queryClient,
          async (path) => photoFiles.get(path) ?? loadPhotoFile(path),
        )
        const name = chooseName('PDFs', `${title} (${pageFormatLabels[format]})`, '.pdf')
        files.push({ name, content: pdf })
      }
    } catch {
      // The PDFs are only an extra, so one that fails must not stop the rest.
      problems.push(`The PDF of “${title}” could not be made.`)
    }
  }
  onProgress(projects.length, projects.length)
  return { file: await makeZip(files, madeAt), madeAt, tables: data.tables, problems }
}
