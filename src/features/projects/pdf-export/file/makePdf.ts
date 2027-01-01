import type { QueryClient } from '@tanstack/react-query'
import { openPdf } from '../../../../services/pdf/openPdf'
import { makeTextWriter } from '../../../../services/pdf/textRuns'
import { loadPhotoFile } from '../../api/photos/photoStorage'
import { wifTextQuery } from '../../api/wifs/wifQueries'
import { parseWif } from '../../../../services/wif/parseWif'
import { titleOrPlaceholder } from '../../projectLabels'
import type { ContentBlock } from '../content/contentTree'
import { type BlockSize, type PageFormat, pageSizes } from '../layout/pageFormats'
import type { PdfLayout } from '../layout/pdfLayout'
import { getSectionHeadings, isBelowHeading } from '../layout/sectionHeadings'
import { describeBlock, type PrintedProject } from './describeBlock'
import { type BlockPicture, drawBlock, drawFooter, drawHeading, isTextCut } from './drawBlock'
import { describeDraftPart, drawDraft } from './drawDraft'

export type PdfContent = {
  printed: PrintedProject
  blocks: ContentBlock[]
  format: PageFormat
  layout: PdfLayout
}

/** Makes the PDF of a layout. Fails if a photo or draft cannot be loaded, rather than leaving it out. */
export const makePdf = async (
  { printed, blocks, format, layout }: PdfContent,
  queryClient: QueryClient,
  /** Gets a photo file. A backup already has them. */
  loadPhoto: (path: string) => Promise<Blob> = loadPhotoFile,
) => {
  const title = titleOrPlaceholder(printed.project.title)
  const pdf = await openPdf(title)
  const writer = makeTextWriter(pdf)
  const placedBlocks = blocks.flatMap((block) => {
    const placement = layout.placements[block.id]
    return placement ? [{ block, placement }] : []
  })
  const loadPicture = async (
    block: ContentBlock,
    isRotated: boolean,
  ): Promise<BlockPicture | null> => {
    if (block.kind === 'image')
      return { photo: await (await loadPhoto(block.card.photo!.storage_path)).arrayBuffer() }
    if (!('wif' in block)) return null
    const draft = parseWif(await queryClient.ensureQueryData(wifTextQuery(block.wif.id)))
    return (
      draft && {
        draw: (box) => drawDraft(pdf, block, draft, box, isRotated),
        note: describeDraftPart(block, draft),
      }
    )
  }
  const loadedBlocks = await Promise.all(
    placedBlocks.map(async ({ block, placement }) => ({
      block,
      placement,
      picture: await loadPicture(block, placement.isRotated ?? false),
    })),
  )

  const { width, height } = pageSizes[format]
  for (let page = 0; page < layout.pageCount; page += 1) {
    pdf.document.addPage({ size: [width, height], margin: 0 })
    const headings = getSectionHeadings(layout, pageSizes[format], blocks, page)
    for (const heading of headings) drawHeading(writer, format, heading)
    for (const { block, placement, picture } of loadedBlocks)
      if (placement.page === page)
        drawBlock(
          pdf,
          writer,
          format,
          placement,
          isBelowHeading(headings, placement),
          block,
          describeBlock(block, printed),
          picture,
        )
    drawFooter(writer, format, title, page + 1, layout.pageCount)
  }
  return pdf.finish()
}

/** Makes a function that finds the blocks whose text does not fit, without making a PDF. */
export const makeCutFinder = async () => {
  const writer = makeTextWriter(await openPdf(''))
  return ({ printed, blocks, format, layout }: PdfContent) =>
    blocks.flatMap((block) => {
      const placement = layout.placements[block.id]
      if (!placement) return []
      const headings = getSectionHeadings(layout, pageSizes[format], blocks, placement.page)
      const lines = describeBlock(block, printed)
      const isCut = isTextCut(
        block,
        lines,
        format,
        placement,
        isBelowHeading(headings, placement),
        writer,
      )
      return isCut ? [block.id] : []
    })
}

/** Makes a function that says whether a block of some size would cut off its text. */
export const makeCutChecker = async () => {
  const writer = makeTextWriter(await openPdf(''))
  return (printed: PrintedProject, format: PageFormat, block: ContentBlock, size: BlockSize) =>
    // As if it was below a heading, where it has the least room.
    isTextCut(
      block,
      describeBlock(block, printed),
      format,
      { page: 0, column: 0, row: 0, ...size },
      true,
      writer,
    )
}
