import interLatinExtended from '@fontsource-variable/inter/files/inter-latin-ext-wght-normal.woff2?url'
import interLatin from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url'
import serifLatinExtended from '@fontsource-variable/source-serif-4/files/source-serif-4-latin-ext-wght-normal.woff2?url'
import serifLatin from '@fontsource-variable/source-serif-4/files/source-serif-4-latin-wght-normal.woff2?url'
import PDFDocument from 'pdfkit'
import { toBlob } from 'pdfkit/output'

/**
 * The app's own fonts. A font on the web comes in parts, each with the letters of some languages. Each file
 * is used in one weight only, because PDFKit takes two weights of the same file for the same font.
 */
const fonts = {
  body: { weight: 400, files: { latin: interLatin, latinExtended: interLatinExtended } },
  heading: { weight: 600, files: { latin: serifLatin, latinExtended: serifLatinExtended } },
}
export type FontName = keyof typeof fonts
export type FontPart = keyof (typeof fonts)[FontName]['files']
const fontParts: FontPart[] = ['latin', 'latinExtended']

const loadFont = async (address: string) => {
  const response = await fetch(address)
  if (!response.ok) throw new Error('A font could not be loaded.')
  return response.arrayBuffer()
}

/** What the library knows about its current font, which its types leave out. */
type CurrentFont = { _font: { font: { hasGlyphForCodePoint: (codePoint: number) => boolean } } }

/** Starts a PDF without pages. Sizes and positions are in points, 72 to an inch. */
export const openPdf = async (title: string) => {
  const loadedFonts = await Promise.all(
    (Object.keys(fonts) as FontName[]).flatMap((name) =>
      fontParts.map(async (part) => ({
        id: `${name}/${part}`,
        weight: fonts[name].weight,
        file: await loadFont(fonts[name].files[part]),
      })),
    ),
  )
  const document = new PDFDocument({
    autoFirstPage: false,
    margin: 0,
    // Otherwise it starts with Helvetica, which the browser version does not have.
    font: '',
    info: { Title: title },
  })
  const blob = toBlob(document)
  for (const { id, weight, file } of loadedFonts)
    // The published types do not know variable fonts yet.
    document.registerFont(id, file, { wght: weight } as unknown as string)

  return {
    document,
    setFont: (name: FontName, part: FontPart, size: number) =>
      document.font(`${name}/${part}`).fontSize(size),
    /** The part of the font that has every one of these characters, if any. */
    findFontPart: (name: FontName, text: string) =>
      fontParts.find((part) => {
        document.font(`${name}/${part}`)
        const { font } = (document as unknown as CurrentFont)._font
        return Array.from(text).every((letter) => font.hasGlyphForCodePoint(letter.codePointAt(0)!))
      }),
    /** Ends the file. Nothing can be added after this. */
    finish: () => {
      document.end()
      return blob
    },
  }
}

export type Pdf = Awaited<ReturnType<typeof openPdf>>
