import type { Project } from '../../api/projectQueries'
import { useProjectAutosave } from '../../api/projectSaving'
import type { ContentBlock } from '../content/contentTree'
import { type PageFormat, pageSizes } from './pageFormats'
import { type PdfLayout, readLayout } from './pdfLayout'

/** A project's layout for one paper size, and a way to change it, which also saves it. */
export const useLayout = (project: Project, format: PageFormat, blocks: ContentBlock[]) => {
  const { changes, change } = useProjectAutosave(project.id)
  const savedLayouts = (changes.pdf_export_layouts ?? project.pdf_export_layouts) as Partial<
    Record<PageFormat, PdfLayout>
  >
  const blockIds = new Set(blocks.map(({ id }) => id))
  return {
    layout: readLayout(savedLayouts[format], pageSizes[format], (id) => blockIds.has(id)),
    setLayout: (layout: PdfLayout) =>
      change({ pdf_export_layouts: { ...savedLayouts, [format]: layout } }),
  }
}
