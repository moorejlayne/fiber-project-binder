import { liftplanWif, twillWif } from '../../../../cypress/support/madeUpWif'
import { parseWif } from '../parseWif'
import {
  ChartPart,
  findPlace,
  getFittingCellSize,
  getLabels,
  getLayout,
  limitCellSize,
  movePoint,
  roundCellSize,
} from './chartLayout'
import { DraftView, getDraftChart, getViews } from './draftChart'

const treadledChart = getDraftChart(parseWif(twillWif)!, DraftView.rising)
const liftplanChart = getDraftChart(parseWif(liftplanWif)!, DraftView.liftplan)

describe('Views of a draft', () => {
  it('are both sheds and a liftplan, unless the file does not allow it', () => {
    const oneTreadle = parseWif(twillWif.replace('3=1,2', '3=1'))!
    expect(getViews(oneTreadle)).to.deep.equal(['rising', 'sinking', 'liftplan'])
    expect(getViews(parseWif(twillWif)!)).to.deep.equal(['rising', 'liftplan'])
    expect(getViews(parseWif(liftplanWif)!)).to.deep.equal(['liftplan'])
    expect(getViews(parseWif('[THREADING]\n1=1')!)).to.deep.equal(['rising'])
  })

  it('show the lifted shafts instead of the treadles in a liftplan', () => {
    const chart = getDraftChart(parseWif(twillWif)!, DraftView.liftplan)
    expect(chart).to.deep.include({
      tieUp: null,
      rightMarks: [[1, 2], [3], [1, 2, 3]],
      rightCount: 3,
    })
  })
})

describe('Chart layout', () => {
  const layout = getLayout(treadledChart, 10)
  const { clothLeft, rightLeft, shaftsTop, clothTop } = layout

  it('finds what is at a point', () => {
    const find = (left: number, top: number) => findPlace(treadledChart, layout, left, top)
    // The threading: the first column is the last end, and the first row the last shaft.
    expect(find(clothLeft + 1, shaftsTop + 1)).to.deep.equal({
      part: ChartPart.threading,
      end: 4,
      pick: null,
      shafts: [3],
      treadles: [],
    })
    expect(find(clothLeft + 31, clothTop + 21)).to.deep.equal({
      part: ChartPart.drawdown,
      end: 1,
      pick: 3,
      shafts: [1],
      treadles: [1, 2],
    })
    expect(find(rightLeft + 11, shaftsTop + 21)).to.deep.equal({
      part: ChartPart.tieUp,
      end: null,
      pick: null,
      shafts: [1],
      treadles: [2],
    })
    expect(find(rightLeft + 1, clothTop + 1)).to.deep.equal({
      part: ChartPart.right,
      end: null,
      pick: 1,
      shafts: [],
      treadles: [1],
    })
    expect(find(clothLeft - 1, clothTop + 1)).to.equal(null)
    expect(find(rightLeft - 1, clothTop + 1)).to.equal(null)
    expect(find(clothLeft + 1, clothTop - 1)).to.equal(null)
    expect(find(clothLeft + 1, layout.height)).to.equal(null)
    expect(find(layout.width, clothTop + 1)).to.equal(null)
  })

  it('finds shafts in a liftplan, which has nothing in place of the tie-up', () => {
    const liftplanLayout = getLayout(liftplanChart, 10)
    const left = liftplanLayout.rightLeft + 11
    expect(
      findPlace(liftplanChart, liftplanLayout, left, liftplanLayout.clothTop + 1),
    ).to.deep.include({ pick: 1, shafts: [2], treadles: [] })
    expect(findPlace(liftplanChart, liftplanLayout, left, liftplanLayout.shaftsTop + 1)).to.equal(
      null,
    )
    expect(
      findPlace(
        liftplanChart,
        liftplanLayout,
        liftplanLayout.clothLeft + 1,
        liftplanLayout.clothTop + 1,
      ),
    ).to.deep.include({ end: 2, pick: 1, treadles: [] })
  })

  it('keeps the same cell under a point when the size changes', () => {
    const larger = getLayout(treadledChart, 30)
    for (const [left, top] of [
      [clothLeft + 25, clothTop + 15],
      [rightLeft + 5, shaftsTop + 5],
    ] as const) {
      const moved = movePoint({ left, top }, layout, larger)
      expect(findPlace(treadledChart, larger, moved.left, moved.top)).to.deep.equal(
        findPlace(treadledChart, layout, left, top),
      )
    }
    expect(movePoint({ left: 3, top: 2 }, layout, layout)).to.deep.equal({ left: 3, top: 2 })
  })

  it('fits the width in whole pixels, and limits the size of the cells', () => {
    const wideChart = { ...treadledChart, ends: 400 }
    const fitting = getFittingCellSize(wideChart, 1000, 2)
    expect(fitting).to.equal(2)
    expect(getLayout(wideChart, fitting).width).to.be.at.most(1000)
    expect(getFittingCellSize(treadledChart, 1000, 2)).to.equal(14)
    expect(getFittingCellSize(wideChart, 0, 1)).to.equal(1)
    expect(roundCellSize(10.3, 2)).to.equal(10.5)
    expect(limitCellSize(1, 2)).to.equal(2)
    expect(limitCellSize(1, 14)).to.equal(7)
    expect(limitCellSize(100, 2)).to.equal(42)
  })

  it('writes the first and last number, and as many between as fit', () => {
    expect(getLabels(0, 14, 11, 1)).to.deep.equal([])
    expect(getLabels(1, 14, 11, 1)).to.deep.equal([1])
    expect(getLabels(4, 14, 11, 1)).to.deep.equal([1, 2, 3, 4])
    expect(getLabels(35, 14, 34, 10)).to.deep.equal([1, 10, 20, 30, 35])
    // 40 is too close to 41.
    expect(getLabels(41, 14, 34, 10)).to.deep.equal([1, 10, 20, 30, 41])
    expect(getLabels(500, 1, 34, 10)).to.deep.equal([
      1, 50, 100, 150, 200, 250, 300, 350, 400, 450, 500,
    ])
    expect(getLabels(5, 1, 34, 1)).to.deep.equal([1])
  })
})
