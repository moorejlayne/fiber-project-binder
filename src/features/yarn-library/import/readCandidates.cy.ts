import { Fiber } from '../../../enums/fiber'
import { getLineKey, readCandidates } from './readCandidates'

const indigo = {
  brand: 'Made Up Mill',
  line: 'Linen 8/2',
  color_name: 'Indigo',
  color_number: '12',
  hex: '#35496b',
  fiber: 'Linen',
  size: '8/2',
  source_url: 'https://example.com/yarn',
  is_complete_pull: true,
  notes: 'Approximate.',
}
const weld = { ...indigo, color_name: 'Weld', color_number: '13' }
const read = (...entries: unknown[]) => readCandidates([JSON.stringify(entries)])

describe('Reading an import file', () => {
  it('reads every field, and turns the name of the fiber into its code', () => {
    expect(read(indigo).yarns).to.deep.equal([
      {
        brand: 'Made Up Mill',
        line: 'Linen 8/2',
        color_name: 'Indigo',
        color_number: '12',
        hex: '#35496B',
        fiber: Fiber.linen,
        size: '8/2',
        source_url: 'https://example.com/yarn',
        notes: 'Approximate.',
      },
    ])
  })

  it('leaves optional fields blank, and reads a number that is not in quotes', () => {
    const { brand, line, color_name, hex } = indigo
    expect(read({ brand, line, color_name, hex, color_number: 7 }).yarns[0]).to.include({
      color_number: '7',
      fiber: null,
      size: '',
      source_url: null,
      notes: null,
    })
  })

  it('joins several files', () => {
    const texts = [indigo, weld].map((entry) => JSON.stringify([entry]))
    expect(readCandidates(texts).yarns).to.have.length(2)
  })

  it('counts a line as complete only if all of its colors say so', () => {
    expect([...read(indigo, weld).completeLines]).to.deep.equal([getLineKey(indigo)])
    expect(read(indigo, { ...weld, is_complete_pull: false }).completeLines.size).to.equal(0)
  })

  it('says what is wrong with a file', () => {
    expect(() => readCandidates(['not JSON'])).to.throw('not a JSON file')
    expect(() => readCandidates(['{}'])).to.throw('no list of colors')
    expect(() => read()).to.throw('no list of colors')
    expect(() => read(indigo, 'Weld')).to.throw('Color 2 is not a color')
    expect(() => read({ ...indigo, brand: ' ' })).to.throw('Color 1 has no brand')
    expect(() => read({ ...indigo, size: {} })).to.throw('Color 1 has a size that is not text')
    expect(() => read({ ...indigo, hex: 'blue' })).to.throw('hex code "blue"')
    expect(() => read({ ...indigo, fiber: 'Hemp' })).to.throw('fiber "Hemp"')
    expect(() => read(indigo, { ...indigo, brand: 'made up mill ' })).to.throw('more than once')
  })
})
