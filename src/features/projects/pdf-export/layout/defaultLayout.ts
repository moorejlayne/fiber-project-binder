import { type ContentBlock, type ContentItem, getBlocks } from '../content/contentTree'
import { BlockKind, type PageFormat, pageSizes, startingSizes } from './pageFormats'
import { addBlock, blankLayout, type PdfLayout } from './pdfLayout'

/** Adds blocks after the others, in the size that each kind starts with. Leaves those already there. */
export const addBlocks = (
  layout: PdfLayout,
  format: PageFormat,
  addedBlocks: ContentBlock[],
  allBlocks: ContentBlock[],
): PdfLayout =>
  addedBlocks.reduce((changedLayout, { id, kind, startsPage }) => {
    if (changedLayout.placements[id]) return changedLayout
    return addBlock(changedLayout, pageSizes[format], id, startingSizes[format][kind], {
      startsPage:
        startsPage &&
        !allBlocks.some((block) => block.startsPage && changedLayout.placements[block.id]),
    })
  }, layout)

/**
 * What a project prints until its layout is changed: its details, the Final Design, or Planning for a project
 * without one, and what was completed. The preview of a WIF is left out, because its parts show the same and more.
 */
export const getDefaultLayout = (items: ContentItem[], format: PageFormat): PdfLayout => {
  const blocks = getBlocks(
    items.filter((item) =>
      'block' in item
        ? item.block.id === 'metadata'
        : ['planning', 'finalDesign', 'completed'].includes(item.id),
    ),
  ).filter(({ kind }) => kind !== BlockKind.wifPreview)
  return addBlocks(blankLayout, format, blocks, blocks)
}
