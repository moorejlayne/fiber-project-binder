import type { Project } from '../../api/projectQueries'
import { useProjectAutosave } from '../../api/projectSaving'
import { type ContentItem, getBlocks } from '../content/contentTree'
import { getDefaultLayout } from './defaultLayout'
import { type PageFormat, pageSizes } from './pageFormats'
import { type PdfLayout, readLayout } from './pdfLayout'

type SavedLayouts = Partial<Record<PageFormat, PdfLayout>>

/** The layout that was saved for one paper size, without what is gone since. Null if it was never changed. */
export const readSavedLayout = (
  savedLayouts: Project['pdf_export_layouts'],
  format: PageFormat,
  items: ContentItem[],
) => {
  const savedLayout = (savedLayouts as SavedLayouts)[format]
  if (!savedLayout) return null
  const blockIds = new Set(getBlocks(items).map(({ id }) => id))
  return readLayout(savedLayout, pageSizes[format], (id) => blockIds.has(id))
}

/** A project's layout for one paper size, which is the default one until it is changed, and a way to change it, which also saves it. */
export const useLayout = (project: Project, format: PageFormat, items: ContentItem[]) => {
  const { changes, change } = useProjectAutosave(project.id)
  const savedLayouts = changes.pdf_export_layouts ?? project.pdf_export_layouts
  return {
    layout: readSavedLayout(savedLayouts, format, items) ?? getDefaultLayout(items, format),
    setLayout: (layout: PdfLayout) =>
      change({ pdf_export_layouts: { ...(savedLayouts as SavedLayouts), [format]: layout } }),
  }
}
