import type { Project } from '../../api/projectQueries'
import { useProjectAutosave } from '../../api/projectSaving'
import { type ContentItem, getBlocks } from '../content/contentTree'
import { getDefaultLayout } from './defaultLayout'
import { type PageFormat, pageSizes } from './pageFormats'
import { type PdfLayout, readLayout } from './pdfLayout'

/** A project's layout for one paper size, which is the default one until it is changed, and a way to change it, which also saves it. */
export const useLayout = (project: Project, format: PageFormat, items: ContentItem[]) => {
  const { changes, change } = useProjectAutosave(project.id)
  const savedLayouts = (changes.pdf_export_layouts ?? project.pdf_export_layouts) as Partial<
    Record<PageFormat, PdfLayout>
  >
  const blockIds = new Set(getBlocks(items).map(({ id }) => id))
  return {
    layout: savedLayouts[format]
      ? readLayout(savedLayouts[format], pageSizes[format], (id) => blockIds.has(id))
      : getDefaultLayout(items, format),
    setLayout: (layout: PdfLayout) =>
      change({ pdf_export_layouts: { ...savedLayouts, [format]: layout } }),
  }
}
