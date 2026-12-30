import {
  type Calculation,
  type CalculationInputs,
  calculateWeaving,
  changeInput,
  fillInPairs,
  getYarnYards,
} from './weavingCalculations'

/**
 * Two towels, with numbers that are easy to check by hand: 90 woven inches each, 10 inches of sampling,
 * and 20 inches wide in the reed.
 */
const towels: CalculationInputs = {
  width_on_loom_in: null,
  total_ends: 360,
  sett_epi: 18,
  length_on_loom_in: null,
  picks_per_project: 1800,
  ppi: 20,
  project_count: 2,
  fringe_per_project_in: 10,
  sampling_in: 10,
  loom_waste_in: 30,
  length_take_up_pct: 5,
  width_take_up_pct: 10,
  length_shrinkage_pct: 8,
  width_shrinkage_pct: 5,
}

const expectValue = ({ value }: Calculation, expected: number) =>
  expect(value).to.be.closeTo(expected, 0.001)

describe('weaving calculations', () => {
  it('works out every result', () => {
    const results = calculateWeaving(towels)
    // (90 × 2 + 10) ÷ 0.95 = 200, then 20 of fringe and 30 of loom waste.
    expectValue(results.warpLengthInches, 250)
    // 250 × 360 ÷ 36
    expectValue(results.warpYards, 2500)
    // 3,600 picks and 200 for sampling, each 20 ÷ 0.9 inches: 3,800 × 22.222 ÷ 36
    expectValue(results.weftYards, 2345.679)
    expectValue(results.totalYards, 4845.679)
    // (90 + 10) × 0.92, for one towel
    expectValue(results.finalLengthInches, 92)
    // 20 × 0.9 × 0.95
    expectValue(results.finalWidthInches, 17.1)
  })

  it('agrees with a published example', () => {
    // https://handwovenmagazine.com/calculating-yarn/ gets 108 inches, 480 yards of warp and 318 of weft.
    // It adds 10% where this divides by 0.9, and rounds, so the results differ by up to 1%.
    const results = calculateWeaving({
      ...towels,
      total_ends: 160,
      sett_epi: 20,
      picks_per_project: 1300,
      ppi: 20,
      project_count: 1,
      fringe_per_project_in: 0,
      sampling_in: 0,
      loom_waste_in: 36,
      length_take_up_pct: 10,
      width_take_up_pct: 10,
    })
    expect(results.warpLengthInches.value).to.be.closeTo(108, 1.08)
    expect(results.warpYards.value).to.be.closeTo(480, 4.8)
    expect(results.weftYards.value).to.be.closeTo(318, 3.18)
  })

  it('gives no result while a number it needs is missing, and says which', () => {
    const results = calculateWeaving({ ...towels, sett_epi: null, loom_waste_in: null })
    expect(results.warpLengthInches).to.deep.equal({
      value: null,
      missingInputs: ['loom_waste_in'],
    })
    expect(results.weftYards).to.deep.equal({ value: null, missingInputs: ['sett_epi'] })
    expect(results.totalYards).to.deep.equal({
      value: null,
      missingInputs: ['loom_waste_in', 'sett_epi'],
    })
    expectValue(results.finalLengthInches, 92)
  })

  it('gives the same results from the size on the loom', () => {
    const fromSize = {
      ...towels,
      ...changeInput('length_on_loom_in', 90),
      ...changeInput('width_on_loom_in', 20),
    }
    expect(fromSize.picks_per_project).to.equal(null)
    expect(fromSize.total_ends).to.equal(null)
    expect(calculateWeaving(fromSize)).to.deep.equal(calculateWeaving(towels))
  })

  it('works out the other of size and threads, in whole threads', () => {
    expect(fillInPairs(towels)).to.include({ length_on_loom_in: 90, width_on_loom_in: 20 })
    const uneven = { ...towels, ...changeInput('width_on_loom_in', 20.3) }
    // 20.3 × 18 = 365.4
    expect(fillInPairs(uneven)).to.include({ width_on_loom_in: 20.3, total_ends: 365 })
  })

  it('keeps the partner when an input is cleared', () => {
    expect(changeInput('picks_per_project', null)).to.deep.equal({ picks_per_project: null })
    expect(changeInput('sampling_in', 5)).to.deep.equal({ sampling_in: 5 })
  })

  it('asks for the size, or for the threads per inch when that is what is missing', () => {
    const missing = (inputs: Partial<CalculationInputs>) =>
      calculateWeaving({ ...towels, ...inputs }).totalYards.missingInputs
    expect(missing({ total_ends: null })).to.deep.equal(['width_on_loom_in'])
    expect(missing({ total_ends: null, sett_epi: null })).to.deep.equal([
      'width_on_loom_in',
      'sett_epi',
    ])
    expect(missing({ ppi: null })).to.deep.equal(['ppi'])
  })

  it('counts an entered zero as a number', () => {
    const results = calculateWeaving({ ...towels, sampling_in: 0, fringe_per_project_in: 0 })
    // 180 ÷ 0.95 + 30
    expectValue(results.warpLengthInches, 219.474)
  })

  it('gives each yarn its share, which add up to the whole', () => {
    expect(getYarnYards(2500, 90, 360)).to.equal(625)
    expect(getYarnYards(2500, 90, 360) + getYarnYards(2500, 270, 360)).to.equal(2500)
    expect(getYarnYards(0, 0, 0)).to.equal(0)
  })
})
