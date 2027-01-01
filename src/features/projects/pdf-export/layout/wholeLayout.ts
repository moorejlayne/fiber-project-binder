import {
  type ContentBlock,
  type ContentItem,
  getBlocks,
  getMainBlocks,
} from '../content/contentTree'
import { addBlocks, getDefaultBlocks } from './defaultLayout'
import { type BlockSize, type PageFormat, pageSizes, startingSizes } from './pageFormats'
import { addBlock, blankLayout, type PdfLayout } from './pdfLayout'

/** The sizes to try for a block: how it starts, then as wide as the page, and then taller each time. */
const listSizes = (block: ContentBlock, format: PageFormat): BlockSize[] => {
  const startingSize = startingSizes[format][block.kind]
  const { columns, rows } = pageSizes[format]
  return [
    startingSize,
    ...Array.from({ length: rows - startingSize.rows + 1 }, (_size, index) => ({
      columns,
      rows: startingSize.rows + index,
    })),
  ]
}

/**
 * A layout with everything in a project: the saved one, or else the default one, and then new pages with what
 * it leaves out. Of a WIF that is left out, only the preview. Blocks that were not placed by hand are as large
 * as their text needs, up to a page.
 */
export const getWholeLayout = (
  savedLayout: PdfLayout | null,
  items: ContentItem[],
  format: PageFormat,
  isCut: (block: ContentBlock, size: BlockSize) => boolean,
): PdfLayout => {
  const getSize = (block: ContentBlock) => {
    const sizes = listSizes(block, format)
    return sizes.find((size) => !isCut(block, size)) ?? sizes.at(-1)!
  }
  const blocks = getBlocks(items)
  const layout =
    savedLayout ?? addBlocks(blankLayout, format, getDefaultBlocks(items), blocks, getSize)
  const isPlaced = ({ id }: ContentBlock) => id in layout.placements
  const placedWifs = blocks.flatMap((block) =>
    'wif' in block && isPlaced(block) ? [block.wif.id] : [],
  )
  return getMainBlocks(items)
    .filter((block) => !isPlaced(block) && !('wif' in block && placedWifs.includes(block.wif.id)))
    .reduce(
      (wholeLayout, block, index) =>
        addBlock(wholeLayout, pageSizes[format], block.id, getSize(block), {
          startsPage: index === 0,
        }),
      layout,
    )
}
