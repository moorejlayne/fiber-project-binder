import type { BlockSize } from './pageFormats'

/** Where a block is. The page, column and row of its top left corner are counted from 0. */
export type Placement = BlockSize & {
  page: number
  column: number
  row: number
  /** Only for a threading, which then runs from top to bottom. */
  isRotated?: boolean
}

/** The blocks of one paper size, by the id of what they show. */
export type PdfLayout = { placements: Record<string, Placement>; pageCount: number }

export const blankLayout: PdfLayout = { placements: {}, pageCount: 1 }

export const isSamePlacement = (first?: Placement, second?: Placement) =>
  first === second ||
  (first !== undefined &&
    second !== undefined &&
    first.page === second.page &&
    first.column === second.column &&
    first.row === second.row &&
    first.columns === second.columns &&
    first.rows === second.rows)

type Cell = { column: number; row: number }

const overlaps = (first: Placement, second: Placement) =>
  first.page === second.page &&
  first.column < second.column + second.columns &&
  second.column < first.column + first.columns &&
  first.row < second.row + second.rows &&
  second.row < first.row + first.rows

/** Whether a block can be here: on a page, and not over a block other than itself. */
export const isFree = (
  { placements, pageCount }: PdfLayout,
  grid: BlockSize,
  blockId: string,
  placement: Placement,
) =>
  placement.page >= 0 &&
  placement.page < pageCount &&
  placement.column >= 0 &&
  placement.row >= 0 &&
  placement.columns >= 1 &&
  placement.rows >= 1 &&
  placement.column + placement.columns <= grid.columns &&
  placement.row + placement.rows <= grid.rows &&
  Object.entries(placements).every(([id, other]) => id === blockId || !overlaps(placement, other))

const setPlacement = (layout: PdfLayout, blockId: string, placement: Placement): PdfLayout => ({
  ...layout,
  placements: { ...layout.placements, [blockId]: placement },
})

const cellsIn = (grid: BlockSize): Cell[] =>
  Array.from({ length: grid.columns * grid.rows }, (_cell, index) => ({
    column: index % grid.columns,
    row: Math.floor(index / grid.columns),
  }))

/**
 * Adds a block in the next place with room after the last block, so that gaps left earlier stay as they
 * are. Adds a page if no page has room.
 */
export const addBlock = (
  layout: PdfLayout,
  grid: BlockSize,
  blockId: string,
  size: BlockSize,
  { startsPage = false } = {},
): PdfLayout => {
  const cells = cellsIn(grid)
  const positionsAfter = Object.values(layout.placements).map(
    ({ page, column, row, columns, rows }) =>
      page * cells.length + (row + rows - 1) * grid.columns + column + columns,
  )
  const nextPosition = Math.max(0, ...positionsAfter)
  const firstPosition = startsPage
    ? Math.ceil(nextPosition / cells.length) * cells.length
    : nextPosition
  // One more page than there are. A block always fits on an empty one.
  const extended = { ...layout, pageCount: layout.pageCount + 1 }
  for (let position = firstPosition; ; position += 1) {
    const placement = {
      page: Math.floor(position / cells.length),
      ...cells[position % cells.length]!,
      ...size,
    }
    if (isFree(extended, grid, blockId, placement))
      return {
        ...setPlacement(layout, blockId, placement),
        pageCount: Math.max(layout.pageCount, placement.page + 1),
      }
  }
}

/** Removes a page and what is on it. The pages after it move up. One page always stays. */
export const deletePage = ({ placements, pageCount }: PdfLayout, page: number): PdfLayout => ({
  pageCount: Math.max(1, pageCount - 1),
  placements: Object.fromEntries(
    Object.entries(placements)
      .filter(([, placement]) => placement.page !== page)
      .map(([id, placement]) => [
        id,
        placement.page > page ? { ...placement, page: placement.page - 1 } : placement,
      ]),
  ),
})

export const isPageEmpty = ({ placements }: PdfLayout, page: number) =>
  Object.values(placements).every((placement) => placement.page !== page)

/** Removes a block, and its page if nothing is left on it. */
export const removeBlock = (layout: PdfLayout, blockId: string): PdfLayout => {
  const { [blockId]: removed, ...placements } = layout.placements
  if (!removed) return layout
  const remaining = { ...layout, placements }
  return isPageEmpty(remaining, removed.page) ? deletePage(remaining, removed.page) : remaining
}

/**
 * Puts a block with its top left corner in a cell. If it is too large for the free space there, it gets
 * as wide as it can, and then as tall. Returns the same
 * layout if another block covers the cell, or if it is already there.
 */
export const placeBlock = (
  layout: PdfLayout,
  grid: BlockSize,
  blockId: string,
  block: BlockSize & Pick<Placement, 'isRotated'>,
  place: Cell & { page: number },
): PdfLayout => {
  const placement: Placement = { ...block, ...place, columns: 1, rows: 1 }
  const fits = (size: Partial<BlockSize>) =>
    isFree(layout, grid, blockId, { ...placement, ...size })
  if (!fits({})) return layout
  while (placement.columns < block.columns && fits({ columns: placement.columns + 1 }))
    placement.columns += 1
  while (placement.rows < block.rows && fits({ rows: placement.rows + 1 })) placement.rows += 1
  return isSamePlacement(layout.placements[blockId], placement)
    ? layout
    : setPlacement(layout, blockId, placement)
}

/** What the buttons beside the pages change. */
export type AdjustableField = 'page' | 'column' | 'row' | 'columns' | 'rows'

/**
 * Moves or resizes a block by one step, or returns null if there is no room. A move passes over blocks in
 * its way to the next free place.
 */
export const adjustBlock = (
  layout: PdfLayout,
  grid: BlockSize,
  blockId: string,
  field: AdjustableField,
  step: 1 | -1,
): PdfLayout | null => {
  const placement = layout.placements[blockId]!
  const isMove = field === 'page' || field === 'column' || field === 'row'
  const limit = { page: layout.pageCount, column: grid.columns, row: grid.rows }
  const lastValue = isMove ? limit[field] : placement[field] + 1
  for (let value = placement[field] + step; value >= 0 && value <= lastValue; value += step) {
    const adjusted = { ...placement, [field]: value }
    if (isFree(layout, grid, blockId, adjusted)) return setPlacement(layout, blockId, adjusted)
    if (!isMove) return null
  }
  return null
}

/** Turns a block by 90 degrees in its place, or returns null if there is no room. */
export const rotateBlock = (
  layout: PdfLayout,
  grid: BlockSize,
  blockId: string,
): PdfLayout | null => {
  const placement = layout.placements[blockId]!
  const rotated = {
    ...placement,
    columns: placement.rows,
    rows: placement.columns,
    isRotated: !placement.isRotated,
  }
  return isFree(layout, grid, blockId, rotated) ? setPlacement(layout, blockId, rotated) : null
}

const isCount = (value: unknown): value is number => Number.isInteger(value) && Number(value) >= 0

/**
 * Reads a saved layout. Leaves out blocks whose content is gone, and anything that does not fit the page,
 * so that a damaged layout cannot stop the page from opening.
 */
export const readLayout = (
  saved: unknown,
  grid: BlockSize,
  hasContent: (blockId: string) => boolean,
): PdfLayout => {
  const { placements, pageCount } = (saved ?? {}) as { placements?: object; pageCount?: unknown }
  let layout: PdfLayout = { placements: {}, pageCount: isCount(pageCount) ? pageCount || 1 : 1 }
  for (const [blockId, value] of Object.entries(placements ?? {})) {
    const { page, column, row, columns, rows, isRotated } = (value ?? {}) as Partial<Placement>
    if (![page, column, row, columns, rows].every(isCount) || !hasContent(blockId)) continue
    const placement = {
      page,
      column,
      row,
      columns,
      rows,
      ...(isRotated === true && { isRotated }),
    } as Placement
    if (isFree(layout, grid, blockId, placement)) layout = setPlacement(layout, blockId, placement)
  }
  return layout
}
