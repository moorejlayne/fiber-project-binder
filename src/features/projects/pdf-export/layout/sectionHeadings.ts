import type { ContentBlock } from '../content/contentTree'
import type { BlockSize } from './pageFormats'
import type { PdfLayout, Placement } from './pdfLayout'

/** The name of a section, above its first block on a page. */
export type SectionHeading = { label: string } & Pick<Placement, 'row' | 'column' | 'columns'>

/** Finds the sections on a page. Each has a heading there, as wide as the room before the next one. */
export const getSectionHeadings = (
  { placements }: PdfLayout,
  grid: BlockSize,
  blocks: ContentBlock[],
  page: number,
): SectionHeading[] => {
  const placedBlocks = blocks
    .flatMap(({ id, section }) => {
      const placement = placements[id]
      return section && placement?.page === page ? [{ label: section, ...placement }] : []
    })
    .sort((first, second) => first.row - second.row || first.column - second.column)
  return placedBlocks
    .filter(
      ({ label }, index) => placedBlocks.findIndex((placed) => placed.label === label) === index,
    )
    .map(({ label, row, column }, index, headings) => {
      const next = headings[index + 1]
      const end = next?.row === row ? next.column : grid.columns
      return { label, row, column, columns: end - column }
    })
}

/** Whether a block starts in a row with a heading. All of them move down for it, so that they stay in line. */
export const isBelowHeading = (headings: SectionHeading[], { row }: Pick<Placement, 'row'>) =>
  headings.some((heading) => heading.row === row)
