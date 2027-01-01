import { type ContentBlock, type ContentItem, getBlocks } from '../content/contentTree'
import { BlockKind, type BlockSize, type PageFormat, pageSizes, startingSizes } from './pageFormats'
import { addBlock, blankLayout, type PdfLayout } from './pdfLayout'

/** Adds blocks after the others, in the size that each kind starts with. Leaves those already there. */
export const addBlocks = (
  layout: PdfLayout,
  format: PageFormat,
  addedBlocks: ContentBlock[],
  allBlocks: ContentBlock[],
  getSize = ({ kind }: ContentBlock): BlockSize => startingSizes[format][kind],
): PdfLayout =>
  addedBlocks.reduce((changedLayout, block) => {
    const { id, startsPage } = block
    if (changedLayout.placements[id]) return changedLayout
    return addBlock(changedLayout, pageSizes[format], id, getSize(block), {
      startsPage:
        startsPage &&
        !allBlocks.some((other) => other.startsPage && changedLayout.placements[other.id]),
    })
  }, layout)

/**
 * What a project prints until its layout is changed: its details, the Final Design, or Planning for a project
 * without one, and what was completed. The preview of a WIF is left out, because its parts show the same and more.
 */
export const getDefaultBlocks = (items: ContentItem[]) =>
  getBlocks(
    items.filter((item) =>
      'block' in item
        ? item.block.id === 'metadata'
        : ['planning', 'finalDesign', 'completed'].includes(item.id),
    ),
  ).filter(({ kind }) => kind !== BlockKind.wifPreview)

export const getDefaultLayout = (items: ContentItem[], format: PageFormat): PdfLayout => {
  const blocks = getDefaultBlocks(items)
  return addBlocks(blankLayout, format, blocks, blocks)
}
