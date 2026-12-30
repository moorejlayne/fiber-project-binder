import type { DraftChart } from './draftChart'

/** Room for the numbers beside and below the charts, in pixels. */
const axisWidth = 34
const axisHeight = 18
const gap = 10
/** Room above the highest shaft, for half of its number. */
const topMargin = 6

/** The size of a cell at 100%, in pixels. */
export const normalCellSize = 14
export const largestCellSize = normalCellSize * 3

/**
 * Where each part of the drawing starts, in pixels from its top left corner:
 *
 *     threading | tie-up
 *     drawdown  | treadling or liftplan
 */
export type ChartLayout = {
  cellSize: number
  /** The left edge of the threading and the drawdown. */
  clothLeft: number
  /** The left edge of the tie-up and the treadling. */
  rightLeft: number
  /** The top edge of the threading and the tie-up. */
  shaftsTop: number
  /** The top edge of the drawdown and the treadling. */
  clothTop: number
  width: number
  height: number
}

export const getLayout = (
  { ends, picks, shafts, rightCount }: DraftChart,
  cellSize: number,
): ChartLayout => {
  const rightLeft = axisWidth + ends * cellSize + gap
  const clothTop = topMargin + shafts * cellSize + axisHeight
  return {
    cellSize,
    clothLeft: axisWidth,
    rightLeft,
    shaftsTop: topMargin,
    clothTop,
    width: rightLeft + rightCount * cellSize + axisWidth,
    height: clothTop + picks * cellSize + axisHeight,
  }
}

/** Rounds to whole pixels of the screen. Otherwise some cells would be wider than others. */
export const roundCellSize = (cellSize: number, pixelRatio: number) =>
  Math.max(1, Math.round(cellSize * pixelRatio)) / pixelRatio

/**
 * The largest cells with which the drawing fits from side to side, but no larger than normal. Drafts are
 * often too long to also fit from top to bottom.
 */
export const getFittingCellSize = (chart: DraftChart, viewWidth: number, pixelRatio: number) => {
  const { width } = getLayout(chart, 0)
  const cellSize = Math.min(
    normalCellSize,
    (viewWidth - width) / Math.max(1, chart.ends + chart.rightCount),
  )
  // Rounded down, or it would not fit.
  return Math.max(1, Math.floor(cellSize * pixelRatio)) / pixelRatio
}

/** Keeps a cell size between the one that fits, or half the normal size, and the largest. */
export const limitCellSize = (cellSize: number, fittingCellSize: number) =>
  Math.min(largestCellSize, Math.max(Math.min(normalCellSize / 2, fittingCellSize), cellSize))

/** Where a pixel stays when the cells change size. The numbers and gaps between the charts do not grow. */
const movePosition = (
  position: number,
  starts: [before: number, after: number][],
  scale: number,
) => {
  const [before, after] = starts.findLast(([start]) => position >= start) ?? [0, 0]
  return after + (position - before) * scale
}

/** Where a point of the drawing goes when the layout changes. */
export const movePoint = (
  point: { left: number; top: number },
  before: ChartLayout,
  after: ChartLayout,
) => {
  const scale = after.cellSize / before.cellSize
  return {
    left: movePosition(
      point.left,
      [
        [before.clothLeft, after.clothLeft],
        [before.rightLeft, after.rightLeft],
      ],
      scale,
    ),
    top: movePosition(
      point.top,
      [
        [before.shaftsTop, after.shaftsTop],
        [before.clothTop, after.clothTop],
      ],
      scale,
    ),
  }
}

/** The part of the drawing that the pointer is over. */
export const ChartPart = {
  threading: 'threading',
  tieUp: 'tieUp',
  drawdown: 'drawdown',
  right: 'right',
} as const
export type ChartPart = keyof typeof ChartPart

/** What the pointer is over. Everything is counted from 1. Lists are empty when the part does not tell. */
export type ChartPlace = {
  part: ChartPart
  end: number | null
  pick: number | null
  shafts: number[]
  treadles: number[]
}

/** Finds what is at a point of the drawing, or null for the numbers and gaps around the charts. */
export const findPlace = (
  chart: DraftChart,
  layout: ChartLayout,
  left: number,
  top: number,
): ChartPlace | null => {
  const { cellSize, clothLeft, rightLeft, shaftsTop, clothTop } = layout
  const endColumn = Math.floor((left - clothLeft) / cellSize)
  const rightColumn = Math.floor((left - rightLeft) / cellSize) + 1
  const shaft = chart.shafts - Math.floor((top - shaftsTop) / cellSize)
  const pick = Math.floor((top - clothTop) / cellSize) + 1
  const isInCloth = endColumn >= 0 && endColumn < chart.ends
  const isInRight = rightColumn >= 1 && rightColumn <= chart.rightCount
  const isInShafts = shaft >= 1 && shaft <= chart.shafts
  const isInPicks = pick >= 1 && pick <= chart.picks
  const end = chart.ends - endColumn

  if (isInCloth && isInShafts)
    return { part: ChartPart.threading, end, pick: null, shafts: [shaft], treadles: [] }
  if (isInCloth && isInPicks)
    return {
      part: ChartPart.drawdown,
      end,
      pick,
      shafts: chart.threading[end - 1]!,
      treadles: chart.tieUp ? chart.rightMarks[pick - 1]! : [],
    }
  if (isInRight && isInShafts && chart.tieUp)
    return {
      part: ChartPart.tieUp,
      end: null,
      pick: null,
      shafts: [shaft],
      treadles: [rightColumn],
    }
  if (isInRight && isInPicks)
    return {
      part: ChartPart.right,
      end: null,
      pick,
      ...(chart.tieUp
        ? { shafts: [], treadles: [rightColumn] }
        : { shafts: [rightColumn], treadles: [] }),
    }
  return null
}

const labelSteps = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000]

/**
 * Picks the numbers to write along an axis: the first, the last, and every so many between them, as close
 * together as there is room for.
 */
export const getLabels = (
  count: number,
  cellSize: number,
  /** Pixels from one label to the next. */
  room: number,
  smallestStep: number,
) => {
  if (count === 0) return []
  const step = labelSteps.find((size) => size >= smallestStep && size * cellSize >= room)!
  const labels = [1]
  for (let label = step; label < count; label += step)
    if ((label - 1) * cellSize >= room && (count - label) * cellSize >= room) labels.push(label)
  if (count > 1 && (count - 1) * cellSize >= room) labels.push(count)
  return labels
}
