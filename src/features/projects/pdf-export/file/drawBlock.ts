import type { Pdf } from '../../../../services/pdf/openPdf'
import type { Box } from '../../../../services/pdf/stripChart'
import {
  layOutText,
  swatchSize,
  type TextLine,
  TextStyle,
  textStyles,
} from '../../../../services/pdf/textLayout'
import type { TextWriter } from '../../../../services/pdf/textRuns'
import type { ContentBlock } from '../content/contentTree'
import { type PageFormat, pageSizes, type BlockSize, BlockKind } from '../layout/pageFormats'
import type { Placement } from '../layout/pdfLayout'

/** In points. The bottom margin also has the page number. */
const margins = { letter: 36, a5: 25 }
const gap = 7
const padding = 7
const lineColor = '#dedad0'

const getBlockSize = (format: PageFormat, { columns, rows }: BlockSize) => {
  const page = pageSizes[format]
  const margin = margins[format]
  const columnWidth = (page.width - 2 * margin + gap) / page.columns
  const rowHeight = (page.height - 2 * margin + gap) / page.rows
  return {
    columnWidth,
    rowHeight,
    width: columns * columnWidth - gap,
    height: rows * rowHeight - gap,
  }
}

const getBox = (format: PageFormat, placement: Placement): Box => {
  const { columnWidth, rowHeight, width, height } = getBlockSize(format, placement)
  return {
    left: margins[format] + placement.column * columnWidth,
    top: margins[format] + placement.row * rowHeight,
    width,
    height,
  }
}

const shrink = ({ width, height }: { width: number; height: number }) => ({
  width: width - 2 * padding,
  height: height - 2 * padding,
})

const isPicture = ({ kind }: ContentBlock) => kind === BlockKind.image || kind.startsWith('wif')

/** Arranges the text of a block. Beside a picture it gets a third of the height at most. */
const layOutBlock = (
  block: ContentBlock,
  lines: TextLine[],
  size: { width: number; height: number },
  writer: TextWriter,
) => {
  const room = shrink(size)
  return layOutText(
    lines,
    isPicture(block) ? { ...room, height: room.height / 3 } : room,
    writer.measure,
  )
}

/** Whether some of a block's text is cut off at its size. */
export const isTextCut = (
  block: ContentBlock,
  lines: TextLine[],
  format: PageFormat,
  placement: Placement,
  writer: TextWriter,
) => layOutBlock(block, lines, getBlockSize(format, placement), writer).isCut

export type BlockPicture =
  { photo: ArrayBuffer } | { draw: (box: Box) => void; note: string | null }

/** Draws a block on the current page, with its picture below its text. */
export const drawBlock = (
  pdf: Pdf,
  writer: TextWriter,
  format: PageFormat,
  placement: Placement,
  block: ContentBlock,
  lines: TextLine[],
  picture: BlockPicture | null,
) => {
  const box = getBox(format, placement)
  const { document } = pdf
  document.roundedRect(box.left, box.top, box.width, box.height, 4).lineWidth(0.5).stroke(lineColor)
  const left = box.left + padding
  const top = box.top + padding
  const note = picture && 'note' in picture && picture.note
  const { placedLines } = layOutBlock(
    block,
    note ? [...lines, { text: note, style: TextStyle.label }] : lines,
    box,
    writer,
  )
  for (const line of placedLines) {
    const style = textStyles[line.style]
    const baseline = top + line.baseline
    if (line.swatch)
      document
        .rect(left, baseline - swatchSize + 2, swatchSize, swatchSize)
        .lineWidth(0.3)
        .fillAndStroke(line.swatch, '#6e6b63')
    writer.write(line.text, left + line.left, baseline, style)
    if (line.value) writer.write(line.value, left + line.valueLeft, baseline, style)
  }
  if (!picture) return

  const textHeight = placedLines.length > 0 ? placedLines.at(-1)!.baseline + 8 : 0
  const room = shrink(box)
  const pictureBox = { left, top: top + textHeight, ...room, height: room.height - textHeight }
  if ('draw' in picture) picture.draw(pictureBox)
  else
    document.image(picture.photo, pictureBox.left, pictureBox.top, {
      fit: [pictureBox.width, pictureBox.height],
      align: 'center',
      valign: 'center',
    })
}

/** Writes the project's name and the page number below the blocks. */
export const drawFooter = (
  writer: TextWriter,
  format: PageFormat,
  title: string,
  pageNumber: number,
  pageCount: number,
) => {
  const { width, height } = pageSizes[format]
  const margin = margins[format]
  const baseline = height - margin / 2 + 3
  const style = { font: 'body', size: 7, color: '#6e6b63' } as const
  const pageText = `Page ${pageNumber} of ${pageCount}`
  const pageTextWidth = writer.measure(pageText, style.font, style.size)
  const { placedLines } = layOutText(
    [{ text: title, style: TextStyle.label }],
    { width: width - 2 * margin - pageTextWidth - 20, height: 12 },
    writer.measure,
  )
  writer.write(placedLines[0]!.text, margin, baseline, style)
  writer.write(pageText, width - margin - pageTextWidth, baseline, style)
}
