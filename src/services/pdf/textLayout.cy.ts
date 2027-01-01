import { layOutText, type TextLine, wrapText } from './textLayout'

/** Every character is this wide, whatever its size. */
const characterWidth = 5
const measure = (text: string) => text.length * characterWidth
const line = (text: string, fields: Partial<TextLine> = {}): TextLine => ({
  text,
  style: 'body',
  ...fields,
})

describe('Wrapping text', () => {
  it('breaks between words, and keeps the line breaks', () => {
    expect(wrapText('one two three\n\nfour', 40, measure)).to.deep.equal([
      'one two',
      'three',
      '',
      'four',
    ])
  })

  it('breaks a word that is too long, but never within a character', () => {
    expect(wrapText('a longestword', 30, measure)).to.deep.equal(['a', 'longes', 'tword'])
    expect(wrapText('👩‍👩‍👧', 10, measure)).to.deep.equal(['👩‍👩‍👧'])
  })
})

describe('Laying out text', () => {
  it('leaves room for a swatch and a value, on the first line only', () => {
    const { placedLines, isCut } = layOutText(
      [line('one two three', { swatch: '#35496B', value: '12' })],
      { width: 73, height: 100 },
      measure,
    )
    expect(isCut).to.equal(false)
    expect(placedLines.map(({ text }) => text)).to.deep.equal(['one two', 'three'])
    expect(placedLines[0]).to.deep.include({ left: 15, value: '12', valueLeft: 63 })
    expect(placedLines[1]).to.deep.include({ left: 15, value: undefined, swatch: undefined })
  })

  it('cuts off what does not fit', () => {
    const size = { width: 100, height: 26 }
    const { placedLines, isCut } = layOutText(
      ['one', 'two', 'three'].map((text) => line(text)),
      size,
      measure,
    )
    expect(isCut).to.equal(true)
    expect(placedLines.map(({ text }) => text)).to.deep.equal(['one', 'two…'])
    expect(layOutText([line('one')], { width: 100, height: 1 }, measure)).to.deep.equal({
      placedLines: [],
      isCut: true,
    })
  })
})
