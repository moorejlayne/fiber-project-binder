import type { FontName, FontPart, Pdf } from './openPdf'

/** Text that is written in one go. Without a font part, it is drawn as a picture. */
type Run = { text: string; fontPart?: FontPart }

const segmenter = new Intl.Segmenter()
/** Splits text into what people see as one character, such as an emoji made of several. */
export const splitCharacters = (text: string) =>
  Array.from(segmenter.segment(text), ({ segment }) => segment)

/** Sharp when printed, at about 300 dots per inch. */
const pixelsPerPoint = 4

const makePictureContext = (size: number) => {
  const context = document.createElement('canvas').getContext('2d')!
  const setFont = () => {
    context.font = `${size * pixelsPerPoint}px sans-serif`
    context.textBaseline = 'alphabetic'
  }
  setFont()
  return { context, setFont }
}

/**
 * Measures and writes text. The fonts in the PDF have no emoji, and no letters beyond the Latin ones, so
 * the browser draws those as small pictures. Nothing that someone wrote is left out.
 */
export const makeTextWriter = (pdf: Pdf) => {
  const partOfCharacter = new Map<string, FontPart | undefined>()
  const findPart = (character: string, font: FontName) => {
    const key = `${font}/${character}`
    if (!partOfCharacter.has(key)) partOfCharacter.set(key, pdf.findFontPart(font, character))
    return partOfCharacter.get(key)
  }

  const splitRuns = (text: string, font: FontName) => {
    const runs: Run[] = []
    for (const character of splitCharacters(text)) {
      const fontPart = findPart(character, font)
      const lastRun = runs.at(-1)
      if (lastRun && lastRun.fontPart === fontPart) lastRun.text += character
      else runs.push({ text: character, fontPart })
    }
    return runs
  }

  const measureRun = ({ text, fontPart }: Run, font: FontName, size: number) =>
    fontPart
      ? pdf.setFont(font, fontPart, size).widthOfString(text)
      : makePictureContext(size).context.measureText(text).width / pixelsPerPoint

  const drawPicture = (text: string, left: number, baseline: number, size: number) => {
    const { context, setFont } = makePictureContext(size)
    const { canvas } = context
    const ascent = size * 1.2
    canvas.width = Math.ceil(context.measureText(text).width) + 1
    canvas.height = Math.ceil(size * 1.6 * pixelsPerPoint)
    // A canvas forgets its settings when its size changes.
    setFont()
    context.fillText(text, 0, ascent * pixelsPerPoint)
    pdf.document.image(canvas.toDataURL(), left, baseline - ascent, {
      width: canvas.width / pixelsPerPoint,
    })
  }

  return {
    measure: (text: string, font: FontName, size: number) =>
      splitRuns(text, font).reduce((width, run) => width + measureRun(run, font, size), 0),
    write: (
      text: string,
      left: number,
      baseline: number,
      { font, size, color }: { font: FontName; size: number; color: string },
    ) => {
      let runLeft = left
      for (const run of splitRuns(text, font)) {
        const width = measureRun(run, font, size)
        if (run.fontPart)
          pdf
            .setFont(font, run.fontPart, size)
            .fillColor(color)
            .text(run.text, runLeft, baseline, { lineBreak: false, baseline: 'alphabetic' })
        else drawPicture(run.text, runLeft, baseline, size)
        runLeft += width
      }
    },
  }
}

export type TextWriter = ReturnType<typeof makeTextWriter>
