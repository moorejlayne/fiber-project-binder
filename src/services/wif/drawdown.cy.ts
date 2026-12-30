import { twillWif } from '../../../cypress/support/madeUpWif'
import { WifShed } from '../../enums/wifShed'
import { canFlipTieUp, getDrawdown, getLiftedShafts, getTieUp } from './drawdown'
import { type Draft, parseWif } from './parseWif'

/** One treadle on every pick. */
const singleTreadle = parseWif(twillWif.replace('3=1,2', '3=1'))!
const twoTreadles = parseWif(twillWif)!

const draw = (draft: Draft) => {
  const isWarpOnTop = getDrawdown(draft)
  return draft.treadling.map((_treadles, pickIndex) =>
    draft.threading.map((_shafts, endIndex) => isWarpOnTop(endIndex, pickIndex)),
  )
}

describe('Tie-ups for the other kind of shed', () => {
  it('have the opposite marks, and weave the same cloth', () => {
    const tieUp = getTieUp(singleTreadle, WifShed.sinking)
    expect(tieUp).to.deep.equal([[3], [1, 2]])
    expect(getTieUp(singleTreadle, WifShed.rising)).to.equal(singleTreadle.tieUp)
    const onSinkingShed = { ...singleTreadle, shed: WifShed.sinking, tieUp }
    expect(draw(onSinkingShed)).to.deep.equal(draw(singleTreadle))
    expect(getLiftedShafts(onSinkingShed)).to.deep.equal(getLiftedShafts(singleTreadle))
    expect(getTieUp(onSinkingShed, WifShed.rising)).to.deep.equal(singleTreadle.tieUp)
  })

  it('do not exist with two treadles on a pick, because the opposite marks weave another cloth', () => {
    const tieUp = getTieUp(singleTreadle, WifShed.sinking)
    expect(draw({ ...twoTreadles, shed: WifShed.sinking, tieUp })).to.not.deep.equal(
      draw(twoTreadles),
    )
    expect(canFlipTieUp(twoTreadles)).to.equal(false)
    expect(getTieUp(twoTreadles, WifShed.sinking)).to.equal(twoTreadles.tieUp)
    expect(getLiftedShafts(twoTreadles)).to.deep.equal([[1, 2], [3], [1, 2, 3]])
  })
})
