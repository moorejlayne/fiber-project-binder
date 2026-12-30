import { WifShed } from '../../enums/wifShed'
import { getDrawdown, getTieUp } from './drawdown'
import type { Color, Draft } from './parseWif'

const ink: Color = [43, 42, 40]
const paper: Color = [255, 255, 255]

/** Checking more crossings than this for one pixel, in each direction, would not change how it looks. */
const mostSamples = 8

/**
 * Draws a chart no larger than needed for a preview. Each pixel is the average of a square of cells, always
 * the same number of them. Leaving that to the browser would turn fine threads into false patterns.
 */
const drawCells = (
  canvas: HTMLCanvasElement,
  columnCount: number,
  rowCount: number,
  targetWidth: number,
  getColor: (columnIndex: number, rowIndex: number) => Color,
) => {
  const cellsPerPixel = Math.max(1, Math.floor(columnCount / targetWidth))
  const step = Math.ceil(cellsPerPixel / mostSamples)
  canvas.width = Math.max(1, Math.floor(columnCount / cellsPerPixel))
  canvas.height = Math.max(1, Math.floor(rowCount / cellsPerPixel))
  // A chart this small is enlarged, and its cells should keep sharp edges.
  canvas.style.imageRendering = columnCount < targetWidth / 2 ? 'pixelated' : ''
  const image = new ImageData(canvas.width, canvas.height)
  for (let imageY = 0; imageY < canvas.height; imageY += 1)
    for (let imageX = 0; imageX < canvas.width; imageX += 1) {
      const total = [0, 0, 0]
      let sampleCount = 0
      const firstRow = imageY * cellsPerPixel
      const firstColumn = imageX * cellsPerPixel
      const rowEnd = Math.min(rowCount, firstRow + cellsPerPixel)
      const columnEnd = Math.min(columnCount, firstColumn + cellsPerPixel)
      for (let rowIndex = firstRow; rowIndex < rowEnd; rowIndex += step)
        for (let columnIndex = firstColumn; columnIndex < columnEnd; columnIndex += step) {
          const color = getColor(columnIndex, rowIndex)
          for (const part of [0, 1, 2] as const) total[part]! += color[part]
          sampleCount += 1
        }
      const offset = (imageY * canvas.width + imageX) * 4
      for (const part of [0, 1, 2]) image.data[offset + part] = total[part]! / sampleCount
      image.data[offset + 3] = 255
    }
  canvas.getContext('2d')!.putImageData(image, 0, 0)
}

/** Draws the cloth, with end 1 at the right and pick 1 at the top. */
export const drawDrawdownPreview = (
  canvas: HTMLCanvasElement,
  draft: Draft,
  targetWidth: number,
) => {
  const isWarpOnTop = getDrawdown(draft)
  drawCells(canvas, draft.ends, draft.picks, targetWidth, (columnIndex, pickIndex) => {
    const endIndex = draft.ends - 1 - columnIndex
    return isWarpOnTop(endIndex, pickIndex)
      ? draft.warpColors[endIndex]!
      : draft.weftColors[pickIndex]!
  })
}

/** Draws the tie-up, for a rising shed if possible, with treadle 1 at the left and shaft 1 at the bottom. */
export const drawTieUpPreview = (canvas: HTMLCanvasElement, draft: Draft, targetWidth: number) => {
  const liftedShafts = getTieUp(draft, WifShed.rising).map((shafts) => new Set(shafts))
  drawCells(canvas, draft.treadles, draft.shafts, targetWidth, (treadleIndex, rowIndex) =>
    liftedShafts[treadleIndex]!.has(draft.shafts - rowIndex) ? ink : paper,
  )
}
