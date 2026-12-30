import { liftplanWif, makeSection, makeWif, twillWif } from '../../../cypress/support/madeUpWif'
import { drawDrawdownPreview, drawTieUpPreview } from './drawPreview'
import { parseWif } from './parseWif'

/** The red, green and blue of every pixel, row by row. */
const getPixels = (canvas: HTMLCanvasElement) => {
  const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height)
  return Array.from({ length: canvas.height }, (_row, rowIndex) =>
    Array.from({ length: canvas.width }, (_column, columnIndex) => {
      const offset = (rowIndex * canvas.width + columnIndex) * 4
      return [...data.slice(offset, offset + 3)].join(' ')
    }),
  )
}

const red = '255 0 0'
const blue = '0 0 255'
const ink = '43 42 40'
const paper = '255 255 255'

describe('Draft previews', () => {
  it('show the cloth with end 1 at the right and pick 1 at the top', () => {
    const canvas = document.createElement('canvas')
    drawDrawdownPreview(canvas, parseWif(twillWif)!, 100)
    expect(getPixels(canvas)).to.deep.equal([
      [red, blue, red, red],
      [blue, red, blue, blue],
      [red, red, red, red],
    ])
  })

  it('show the tie-up with treadle 1 at the left and shaft 1 at the bottom', () => {
    const canvas = document.createElement('canvas')
    drawTieUpPreview(canvas, parseWif(twillWif)!, 100)
    const expected = [
      [paper, ink],
      [ink, paper],
      [ink, paper],
    ]
    expect(getPixels(canvas)).to.deep.equal(expected)
    // The same cloth on a sinking shed has the opposite marks, and the preview is always for a rising one.
    const sinkingWif = twillWif.replace('=true', '=false').replace('3=1,2', '3=1')
    drawTieUpPreview(canvas, parseWif(sinkingWif)!, 100)
    expect(getPixels(canvas)).to.deep.equal(
      expected.map((row) => row.map((color) => (color === ink ? paper : ink))),
    )
  })

  it('average the cells of a large draft evenly', () => {
    const count = 400
    const plainWeave = makeWif(
      '[WARP]\nColor=1',
      '[WEFT]\nColor=2',
      liftplanWif.slice(liftplanWif.indexOf('[COLOR PALETTE]'), liftplanWif.indexOf('[THREADING]')),
      makeSection(
        'THREADING',
        Array.from({ length: count }, (_end, index) => (index % 2) + 1),
      ),
      makeSection(
        'LIFTPLAN',
        Array.from({ length: count }, (_pick, index) => (index % 2) + 1),
      ),
    )
    const canvas = document.createElement('canvas')
    drawDrawdownPreview(canvas, parseWif(plainWeave)!, 100)
    expect([canvas.width, canvas.height]).to.deep.equal([100, 100])
    expect([...new Set(getPixels(canvas).flat())]).to.deep.equal(['128 0 128'])
  })
})
