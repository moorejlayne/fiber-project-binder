import type { Pdf } from './openPdf'

/** Lets a canvas take what draws a strip chart in a PDF, so that the screen shows what is printed. */
export const makeCanvasPdf = (context: CanvasRenderingContext2D): Pdf => {
  const document = {
    lineWidth: (width: number) => {
      context.lineWidth = width
      return document
    },
    strokeColor: (color: string) => {
      context.strokeStyle = color
      return document
    },
    moveTo: (left: number, top: number) => {
      context.moveTo(left, top)
      return document
    },
    lineTo: (left: number, top: number) => {
      context.lineTo(left, top)
      return document
    },
    rect: (left: number, top: number, width: number, height: number) => {
      context.rect(left, top, width, height)
      return document
    },
    // A PDF starts a new path after each of these, and a canvas does not.
    stroke: () => {
      context.stroke()
      context.beginPath()
    },
    fill: (color: string) => {
      context.fillStyle = color
      context.fill()
      context.beginPath()
    },
    widthOfString: (text: string) => context.measureText(text).width,
    text: (text: string, left: number, top: number) => {
      context.textBaseline = 'middle'
      context.fillText(text, left, top)
    },
  }
  return {
    document,
    setFont: (_name: string, _part: string, size: number) => {
      context.font = `${size}px 'Inter Variable', sans-serif`
      return document
    },
    // Only what a strip chart uses.
  } as unknown as Pdf
}
