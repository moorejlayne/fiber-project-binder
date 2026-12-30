import { type ChartLayout, ChartPart, type ChartPlace, getLabels } from './chartLayout'
import type { DraftChart } from './draftChart'

/** The part of the drawing to show, in pixels. */
export type Viewport = { left: number; top: number; width: number; height: number }

export type ChartColors = {
  ink: string
  inkMuted: string
  lines: string
  background: string
  highlight: string
  font: string
}

/** Below this size, lines between the cells would hide them. */
const smallestCellWithLines = 6

/** A range of columns or rows, counted from 0. The last one is not part of it. */
type Range = { first: number; end: number }

const getVisible = (start: number, viewSize: number, count: number, cellSize: number): Range => ({
  first: Math.min(count, Math.max(0, Math.floor(-start / cellSize))),
  end: Math.max(0, Math.min(count, Math.ceil((viewSize - start) / cellSize))),
})

const indexesIn = ({ first, end }: Range) =>
  Array.from({ length: Math.max(0, end - first) }, (_cell, index) => first + index)

/** Where a chart is on the canvas, and which of its cells can be seen. */
type Grid = {
  left: number
  top: number
  columnCount: number
  rowCount: number
  columns: Range
  rows: Range
}

/**
 * Makes a function that draws the visible part of a draft. Drawing only that part keeps a draft of any size
 * fast, and within the size that browsers allow for a canvas. The cloth is kept for the next time, so
 * moving the pointer only draws the highlight again.
 */
export const makeChartDrawer = (chart: DraftChart, colors: ChartColors) => {
  const cloth = document.createElement('canvas')
  let clothKey = ''

  /** One pixel per cell, which the browser then enlarges without smoothing. */
  const drawClothPixels = ({ columns, rows }: Grid) => {
    const key = [columns.first, columns.end, rows.first, rows.end].join()
    if (key === clothKey) return
    clothKey = key
    cloth.width = columns.end - columns.first
    cloth.height = rows.end - rows.first
    const image = new ImageData(cloth.width, cloth.height)
    let offset = 0
    for (let pickIndex = rows.first; pickIndex < rows.end; pickIndex += 1)
      for (let column = columns.first; column < columns.end; column += 1) {
        const endIndex = chart.ends - 1 - column
        const color = chart.isWarpOnTop(endIndex, pickIndex)
          ? chart.warpColors[endIndex]!
          : chart.weftColors[pickIndex]!
        image.data[offset] = color[0]
        image.data[offset + 1] = color[1]
        image.data[offset + 2] = color[2]
        image.data[offset + 3] = 255
        offset += 4
      }
    cloth.getContext('2d')!.putImageData(image, 0, 0)
  }

  return (
    canvas: HTMLCanvasElement,
    layout: ChartLayout,
    viewport: Viewport,
    place: ChartPlace | null,
    pixelRatio: number,
  ) => {
    const { cellSize } = layout
    canvas.width = Math.round(viewport.width * pixelRatio)
    canvas.height = Math.round(viewport.height * pixelRatio)
    const context = canvas.getContext('2d')!
    context.scale(pixelRatio, pixelRatio)
    context.imageSmoothingEnabled = false
    // Whole pixels of the screen, or the cells would be blurred.
    const toPixel = (position: number) => Math.round(position * pixelRatio) / pixelRatio

    const makeGrid = (left: number, top: number, columnCount: number, rowCount: number): Grid => {
      const gridLeft = toPixel(left - viewport.left)
      const gridTop = toPixel(top - viewport.top)
      return {
        left: gridLeft,
        top: gridTop,
        columnCount,
        rowCount,
        columns: getVisible(gridLeft, viewport.width, columnCount, cellSize),
        rows: getVisible(gridTop, viewport.height, rowCount, cellSize),
      }
    }
    const isVisible = ({ columns, rows }: Grid) =>
      columns.end > columns.first && rows.end > rows.first

    const fillCells = (
      { left, top }: Grid,
      column: number,
      row: number,
      columnSpan = 1,
      rowSpan = 1,
      inset = 0,
    ) =>
      context.fillRect(
        left + column * cellSize + inset,
        top + row * cellSize + inset,
        columnSpan * cellSize - 2 * inset,
        rowSpan * cellSize - 2 * inset,
      )

    const drawLines = (grid: Grid, color: string, opacity = 1) => {
      const { left, top, columns, rows, columnCount, rowCount } = grid
      context.globalAlpha = opacity
      context.fillStyle = color
      const lineWidth = 1 / pixelRatio
      const width = (columns.end - columns.first) * cellSize
      const height = (rows.end - rows.first) * cellSize
      const firstLeft = left + columns.first * cellSize
      const firstTop = top + rows.first * cellSize
      const hasEveryLine = cellSize >= smallestCellWithLines
      for (const column of indexesIn({ first: columns.first, end: columns.end + 1 }))
        if (hasEveryLine || column === 0 || column === columnCount)
          context.fillRect(left + column * cellSize, firstTop, lineWidth, height)
      for (const row of indexesIn({ first: rows.first, end: rows.end + 1 }))
        if (hasEveryLine || row === 0 || row === rowCount)
          context.fillRect(firstLeft, top + row * cellSize, width, lineWidth)
      context.globalAlpha = 1
    }

    /** Draws a chart of marks, given the rows to mark in a column or the columns to mark in a row. */
    const drawMarks = (grid: Grid, marks: [column: number, row: number][]) => {
      if (!isVisible(grid)) return
      context.fillStyle = colors.background
      fillCells(
        grid,
        grid.columns.first,
        grid.rows.first,
        grid.columns.end - grid.columns.first,
        grid.rows.end - grid.rows.first,
      )
      drawLines(grid, colors.lines)
      context.fillStyle = colors.ink
      const inset = cellSize >= smallestCellWithLines ? Math.max(1, cellSize * 0.18) : 0
      for (const [column, row] of marks) fillCells(grid, column, row, 1, 1, inset)
    }

    /** Tints whole columns and rows, except where they cross, so that those cells keep their own color. */
    const tint = (
      { left, top, columnCount, rowCount }: Grid,
      columns: number[],
      rows: number[],
    ) => {
      context.beginPath()
      for (const column of columns)
        context.rect(left + column * cellSize, top, cellSize, rowCount * cellSize)
      for (const row of rows)
        context.rect(left, top + row * cellSize, columnCount * cellSize, cellSize)
      // Rows of tiny cells are thin, and would be lost in the cloth.
      context.globalAlpha = cellSize >= smallestCellWithLines ? 0.45 : 0.9
      context.fillStyle = colors.highlight
      // Leaves out what is covered twice.
      context.fill('evenodd')
      context.globalAlpha = 1
    }

    /** Draws lines along both sides of whole columns and rows, which leaves the color of every cell. */
    const outlineWhole = (
      { left, top, columnCount, rowCount }: Grid,
      columns: number[],
      rows: number[],
    ) => {
      const width = cellSize >= smallestCellWithLines ? 2 : 1
      const drawEdges = (cellLeft: number, cellTop: number, columnSpan: number, rowSpan: number) =>
        context.strokeRect(
          cellLeft - width / 2,
          cellTop - width / 2,
          columnSpan * cellSize + width,
          rowSpan * cellSize + width,
        )
      context.strokeStyle = colors.highlight
      context.lineWidth = width
      for (const column of columns) drawEdges(left + column * cellSize, top, 1, rowCount)
      for (const row of rows) drawEdges(left, top + row * cellSize, columnCount, 1)
    }

    /** Draws a border around a cell, dark and light so that it shows on any color. */
    const outlineCell = ({ left, top }: Grid, column: number, row: number, width: number) => {
      for (const [color, distance] of [
        [colors.ink, width / 2],
        [colors.background, width * 1.5],
      ] as const) {
        context.strokeStyle = color
        context.lineWidth = width
        context.strokeRect(
          left + column * cellSize - distance,
          top + row * cellSize - distance,
          cellSize + 2 * distance,
          cellSize + 2 * distance,
        )
      }
    }

    const threading = makeGrid(layout.clothLeft, layout.shaftsTop, chart.ends, chart.shafts)
    const tieUp = makeGrid(
      layout.rightLeft,
      layout.shaftsTop,
      chart.tieUp ? chart.rightCount : 0,
      chart.shafts,
    )
    const drawdown = makeGrid(layout.clothLeft, layout.clothTop, chart.ends, chart.picks)
    const right = makeGrid(layout.rightLeft, layout.clothTop, chart.rightCount, chart.picks)

    drawMarks(
      threading,
      indexesIn(threading.columns).flatMap((column) =>
        chart.threading[chart.ends - 1 - column]!.map((shaft): [number, number] => [
          column,
          chart.shafts - shaft,
        ]),
      ),
    )
    if (chart.tieUp)
      drawMarks(
        tieUp,
        indexesIn(tieUp.columns).flatMap((column) =>
          chart.tieUp![column]!.map((shaft): [number, number] => [column, chart.shafts - shaft]),
        ),
      )
    drawMarks(
      right,
      indexesIn(right.rows).flatMap((row) =>
        chart.rightMarks[row]!.map((mark): [number, number] => [mark - 1, row]),
      ),
    )
    if (isVisible(drawdown)) {
      drawClothPixels(drawdown)
      context.drawImage(
        cloth,
        drawdown.left + drawdown.columns.first * cellSize,
        drawdown.top + drawdown.rows.first * cellSize,
        cloth.width * cellSize,
        cloth.height * cellSize,
      )
      if (cellSize >= smallestCellWithLines) drawLines(drawdown, colors.ink, 0.15)
    }

    if (place) {
      const endColumns = place.end === null ? [] : [chart.ends - place.end]
      const pickRows = place.pick === null ? [] : [place.pick - 1]
      const shaftRows = place.shafts.map((shaft) => chart.shafts - shaft)
      const rightColumns = (chart.tieUp ? place.treadles : place.shafts).map((mark) => mark - 1)
      const crossings = [
        { part: ChartPart.threading, grid: threading, columns: endColumns, rows: shaftRows },
        { part: ChartPart.drawdown, grid: drawdown, columns: endColumns, rows: pickRows },
        { part: ChartPart.right, grid: right, columns: rightColumns, rows: pickRows },
        ...(chart.tieUp
          ? [{ part: ChartPart.tieUp, grid: tieUp, columns: rightColumns, rows: shaftRows }]
          : []),
      ]
      for (const { grid, columns, rows } of crossings)
        if (grid === drawdown || grid === tieUp) outlineWhole(grid, columns, rows)
        else tint(grid, columns, rows)
      for (const { part, grid, columns, rows } of crossings)
        for (const column of columns)
          for (const row of rows) outlineCell(grid, column, row, part === place.part ? 2 : 1)
    }

    context.fillStyle = colors.inkMuted
    context.font = `10px ${colors.font}`
    context.textBaseline = 'middle'
    /** Writes numbers along the top or bottom edge of a grid. */
    const writeAcross = (
      grid: Grid,
      top: number,
      smallestStep: number,
      getColumn: (label: number) => number,
    ) => {
      context.textAlign = 'center'
      for (const label of getLabels(
        grid.columnCount,
        cellSize,
        smallestStep === 1 ? 14 : 34,
        smallestStep,
      ))
        context.fillText(String(label), grid.left + (getColumn(label) + 0.5) * cellSize, top)
    }
    /** Writes numbers beside a grid. */
    const writeDown = (
      grid: Grid,
      left: number,
      align: CanvasTextAlign,
      smallestStep: number,
      getRow: (label: number) => number,
    ) => {
      context.textAlign = align
      for (const label of getLabels(grid.rowCount, cellSize, 11, smallestStep))
        context.fillText(String(label), left, grid.top + (getRow(label) + 0.5) * cellSize)
    }
    const getRight = ({ left, columnCount }: Grid) => left + columnCount * cellSize
    const getBottom = ({ top, rowCount }: Grid) => top + rowCount * cellSize
    const getEndColumn = (end: number) => chart.ends - end
    const getShaftRow = (shaft: number) => chart.shafts - shaft
    writeAcross(threading, getBottom(threading) + 9, 10, getEndColumn)
    writeAcross(drawdown, getBottom(drawdown) + 9, 10, getEndColumn)
    writeAcross(right, right.top - 9, 1, (mark) => mark - 1)
    writeAcross(right, getBottom(right) + 9, 1, (mark) => mark - 1)
    writeDown(threading, threading.left - 5, 'right', 1, getShaftRow)
    if (chart.tieUp) writeDown(tieUp, getRight(tieUp) + 5, 'left', 1, getShaftRow)
    writeDown(drawdown, drawdown.left - 5, 'right', 10, (pick) => pick - 1)
    writeDown(right, getRight(right) + 5, 'left', 10, (pick) => pick - 1)
  }
}
