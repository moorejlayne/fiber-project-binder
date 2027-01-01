import type { FontName } from './openPdf'
import { splitCharacters, type TextWriter } from './textRuns'

export const TextStyle = { title: 'title', label: 'label', body: 'body' } as const
export type TextStyle = keyof typeof TextStyle

export const textStyles: Record<TextStyle, { font: FontName; size: number; color: string }> = {
  [TextStyle.title]: { font: 'heading', size: 11, color: '#2b2a28' },
  [TextStyle.label]: { font: 'body', size: 8, color: '#6e6b63' },
  [TextStyle.body]: { font: 'body', size: 9, color: '#2b2a28' },
}

export type TextLine = {
  text: string
  style: TextStyle
  /** Goes at the right edge, such as the number that the text is the name of. */
  value?: string
  /** A square of this color goes before the text. */
  swatch?: string
}

export const swatchSize = 10
const swatchGap = 5
const valueGap = 8
const lineSpacing = 1.4

type PlacedLine = TextLine & {
  /** From the left edge of the text's place. */
  left: number
  baseline: number
  valueLeft: number
}

type Measure = Pick<TextWriter, 'measure'>['measure']

/** Breaks text where it has to, between words, or within a word that is too long for a line. */
export const wrapText = (text: string, width: number, measure: (text: string) => number) => {
  const lines: string[] = []
  for (const paragraph of text.split('\n')) {
    let line = ''
    for (const word of paragraph.split(/(?<=\s)/)) {
      if (measure((line + word).trimEnd()) <= width) {
        line += word
        continue
      }
      if (line) lines.push(line.trimEnd())
      line = ''
      for (const character of splitCharacters(word)) {
        if (line && measure((line + character).trimEnd()) > width) {
          lines.push(line)
          line = ''
        }
        line += character
      }
    }
    lines.push(line.trimEnd())
  }
  return lines
}

/** Arranges text in a place, and cuts off what does not fit, with "…" where that starts. */
export const layOutText = (
  lines: TextLine[],
  { width, height }: { width: number; height: number },
  measure: Measure,
) => {
  const placedLines: PlacedLine[] = []
  let top = 0
  for (const line of lines) {
    const { font, size } = textStyles[line.style]
    const measureLine = (text: string) => measure(text, font, size)
    const left = line.swatch ? swatchSize + swatchGap : 0
    const valueWidth = line.value ? measureLine(line.value) : 0
    const textWidth = Math.max(size, width - left - (valueWidth && valueWidth + valueGap))
    for (const [index, text] of wrapText(line.text, textWidth, measureLine).entries()) {
      if (top + size * lineSpacing > height + 0.01) {
        const lastLine = placedLines.at(-1)
        if (lastLine) lastLine.text = `${lastLine.text}…`
        return { placedLines, isCut: true }
      }
      placedLines.push({
        ...line,
        text,
        ...(index > 0 && { value: undefined, swatch: undefined }),
        left,
        baseline: top + size * 1.1,
        valueLeft: width - valueWidth,
      })
      top += size * lineSpacing
    }
  }
  return { placedLines, isCut: false }
}
