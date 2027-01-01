import { getLabels } from '../wif/chart/chartLayout'
import type { Pdf } from './openPdf'

export type Box = { left: number; top: number; width: number; height: number }

/**
 * A grid with marks, such as a threading. Its long side is what it has many of, such as ends. It is split
 * into strips when that gives larger squares.
 */
export type StripChart = {
  longCount: number
  crossCount: number
  /** What to mark for each number of the long side. Both are counted from 1. */
  marks: number[][]
  /** Whether the long side runs from top to bottom. */
  isLongDown: boolean
  /** Whether number 1 of the long side is at the right or bottom. */
  isLongReversed: boolean
  isCrossReversed: boolean
  /** A tie-up stays whole, because it is read in both directions. */
  isWhole?: boolean
}

/** Room for the numbers along a strip, and between strips. */
const labelRoom = 14
const stripGap = 8
/** Larger squares would not be easier to read. */
const largestSquare = 14
/** About 2.5 millimeters. More strips are not worth it for larger squares than this. */
const comfortableSquare = 7
const inkColor = '#2b2a28'
const lineColor = '#c9c5ba'
const strongLineColor = '#8f8b80'

/** Finds how many strips give the largest squares, or squares that are large enough, and their size. */
export const fitStrips = (
  {
    longCount,
    crossCount,
    isWhole = false,
  }: Pick<StripChart, 'longCount' | 'crossCount' | 'isWhole'>,
  longRoom: number,
  crossRoom: number,
) => {
  let best = { stripCount: 1, square: 0 }
  for (let stripCount = 1; stripCount <= (isWhole ? 1 : longCount); stripCount += 1) {
    const roomForSquares = crossRoom - stripCount * labelRoom - (stripCount - 1) * stripGap
    if (roomForSquares <= 0) break
    const square = Math.min(
      largestSquare,
      (longRoom - labelRoom) / Math.ceil(longCount / stripCount),
      roomForSquares / (stripCount * crossCount),
    )
    if (square > best.square) best = { stripCount, square }
    if (square >= comfortableSquare) break
  }
  return best
}

/** Draws a chart in its place, as large as fits. */
export const drawStripChart = ({ document, setFont }: Pdf, chart: StripChart, box: Box) => {
  const { longCount, crossCount, marks, isLongDown, isLongReversed, isCrossReversed } = chart
  if (longCount === 0 || crossCount === 0) return
  const [longRoom, crossRoom] = isLongDown ? [box.height, box.width] : [box.width, box.height]
  const { stripCount, square } = fitStrips(chart, longRoom, crossRoom)
  if (square <= 0) return
  const perStrip = Math.ceil(longCount / stripCount)
  const crossLength = crossCount * square

  for (let strip = 0; strip < stripCount; strip += 1) {
    const firstNumber = strip * perStrip + 1
    const count = Math.min(perStrip, longCount - strip * perStrip)
    const longLength = count * square
    const stripStart = strip * (crossLength + labelRoom + stripGap)
    // Number 1 of a reversed side is at the far edge, so a shorter last strip keeps that edge.
    const longStart = isLongReversed ? perStrip * square - longLength : 0

    /** Turns a place along and across the strip into one on the page. */
    const toPage = (long: number, cross: number): [left: number, top: number] =>
      isLongDown
        ? [box.left + stripStart + cross, box.top + long]
        : [box.left + long, box.top + stripStart + cross]
    const placeLong = (index: number) =>
      longStart + (isLongReversed ? count - 1 - index : index) * square
    const placeCross = (number: number) =>
      (isCrossReversed ? crossCount - number : number - 1) * square

    const drawLines = (color: string, width: number, everyLong: number, everyCross: number) => {
      document.lineWidth(width).strokeColor(color)
      for (let index = 0; index <= count; index += 1) {
        // Counted from number 1 of the whole chart, so that every strip has the same strong lines.
        const isShown =
          index === 0 || index === count || (firstNumber - 1 + index) % everyLong === 0
        if (!isShown) continue
        const long = longStart + (isLongReversed ? count - index : index) * square
        document.moveTo(...toPage(long, 0)).lineTo(...toPage(long, crossLength))
      }
      for (let index = 0; index <= crossCount; index += 1)
        if (index % everyCross === 0 || index === crossCount) {
          const cross = (isCrossReversed ? crossCount - index : index) * square
          document
            .moveTo(...toPage(longStart, cross))
            .lineTo(...toPage(longStart + longLength, cross))
        }
      document.stroke()
    }
    // Lines between tiny squares would hide them.
    if (square >= 1.5) drawLines(lineColor, 0.2, 1, 1)
    drawLines(strongLineColor, 0.4, 10, crossCount)

    for (let index = 0; index < count; index += 1)
      for (const mark of marks[firstNumber - 1 + index]!)
        document.rect(...toPage(placeLong(index), placeCross(mark)), square, square)
    document.fill(inkColor)

    setFont('body', 'latin', 6)
    const writeNumber = (number: number, long: number, cross: number) => {
      const [left, top] = toPage(long, cross)
      document.text(String(number), left - document.widthOfString(String(number)) / 2, top, {
        lineBreak: false,
        baseline: 'middle',
      })
    }
    const middle = square / 2
    for (const number of getLabels(longCount, square, 16, longCount > 30 ? 10 : 1))
      if (number >= firstNumber && number < firstNumber + count)
        writeNumber(number, placeLong(number - firstNumber) + middle, crossLength + labelRoom / 2)
    for (const number of getLabels(crossCount, square, isLongDown ? 9 : 7, 1))
      writeNumber(number, longStart + longLength + labelRoom / 2, placeCross(number) + middle)
  }
}
