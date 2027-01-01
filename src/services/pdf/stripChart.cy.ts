import type { Pdf } from './openPdf'
import { drawStripChart, fitStrips, type StripChart } from './stripChart'

/** A document that only remembers the marks and numbers drawn on it. */
const makeRecorder = () => {
  const marks: number[][] = []
  const numbers: { text: string; top: number }[] = []
  const document: Record<string, unknown> = {
    rect: (...mark: number[]) => marks.push(mark.map(Math.round)),
    text: (text: string, _left: number, top: number) => numbers.push({ text, top }),
    widthOfString: () => 0,
  }
  for (const method of ['lineWidth', 'strokeColor', 'moveTo', 'lineTo', 'stroke', 'fill'])
    document[method] = () => document
  return { pdf: { document, setFont: () => document } as unknown as Pdf, marks, numbers }
}

const threading: StripChart = {
  longCount: 4,
  crossCount: 2,
  marks: [[1], [2], [1], [2]],
  isLongDown: false,
  isLongReversed: true,
  isCrossReversed: true,
}
const draw = (chart: StripChart, width: number, height: number) => {
  const recorder = makeRecorder()
  drawStripChart(recorder.pdf, chart, { left: 0, top: 0, width, height })
  return recorder
}

describe('Strips', () => {
  it('are as many as give the largest squares', () => {
    const wide = { longCount: 485, crossCount: 32 }
    const { stripCount, square } = fitStrips(wide, 526, 340)
    expect(stripCount).to.equal(3)
    expect(square).to.be.closeTo(2.94, 0.01)
    expect(fitStrips({ ...wide, isWhole: true }, 526, 340).stripCount).to.equal(1)
    expect(fitStrips({ longCount: 4, crossCount: 2 }, 526, 340)).to.deep.equal({
      stripCount: 1,
      square: 14,
    })
  })

  it('start at the right and bottom for a threading', () => {
    // Squares of 10.
    const { marks, numbers } = draw(threading, 54, 34)
    expect(marks).to.deep.equal([
      [30, 10, 10, 10],
      [20, 0, 10, 10],
      [10, 10, 10, 10],
      [0, 0, 10, 10],
    ])
    expect(numbers.map(({ text }) => text)).to.include.members(['1', '4'])
  })

  it('continue below each other, and a shorter last one keeps the same edge', () => {
    const { marks } = draw({ ...threading, longCount: 3, marks: [[1], [1], [1]] }, 22, 56)
    const [first, second, third] = marks
    expect(first![1]).to.be.lessThan(third![1]!)
    expect(second![0]).to.be.lessThan(first![0]!)
    expect(third![0]).to.equal(first![0])
  })

  it('run down the page for a treadling', () => {
    const treadling = {
      ...threading,
      isLongDown: true,
      isLongReversed: false,
      isCrossReversed: false,
    }
    expect(draw(treadling, 34, 54).marks.slice(0, 2)).to.deep.equal([
      [0, 0, 10, 10],
      [10, 10, 10, 10],
    ])
  })

  it('draw nothing without threads or room', () => {
    expect(draw({ ...threading, longCount: 0, marks: [] }, 100, 100).marks).to.deep.equal([])
    expect(draw(threading, 100, 5).marks).to.deep.equal([])
  })
})
