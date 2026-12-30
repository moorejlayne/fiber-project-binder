import type { WeavingDetails } from '../../api/projectSaving'

/** The numbers someone enters. Lengths are in inches. */
export type CalculationInputs = Pick<
  WeavingDetails,
  | 'total_ends'
  | 'sett_epi'
  | 'picks_per_project'
  /** Measured on the loom, so shrinkage changes only the finished size and not the warp needed. */
  | 'ppi'
  | 'project_count'
  /** Both ends of one project together. */
  | 'fringe_per_project_in'
  | 'sampling_in'
  | 'loom_waste_in'
  | 'length_take_up_pct'
  | 'width_take_up_pct'
  | 'length_shrinkage_pct'
  | 'width_shrinkage_pct'
>
export type CalculationInput = keyof CalculationInputs
type EnteredNumbers<Needed extends CalculationInput> = Record<Needed, number>

export const inchesPerYard = 36

/** What is left after losing a percentage: 100 less 10% is 90. */
const lessPercentage = (length: number, percentage: number) => length * (1 - percentage / 100)

/** What to start with so that this much is left after losing a percentage: 90 after 10% needs 100. */
const beforePercentage = (length: number, percentage: number) => length / (1 - percentage / 100)

const warpLengthNeeds = [
  'picks_per_project',
  'ppi',
  'project_count',
  'sampling_in',
  'length_take_up_pct',
  'fringe_per_project_in',
  'loom_waste_in',
] as const satisfies CalculationInput[]

/** Only woven cloth takes up warp. Fringe and loom waste stay unwoven. */
const getWarpLength = (numbers: EnteredNumbers<(typeof warpLengthNeeds)[number]>) =>
  beforePercentage(
    (numbers.picks_per_project / numbers.ppi) * numbers.project_count + numbers.sampling_in,
    numbers.length_take_up_pct,
  ) +
  numbers.fringe_per_project_in * numbers.project_count +
  numbers.loom_waste_in

const warpYardsNeeds = [...warpLengthNeeds, 'total_ends'] as const satisfies CalculationInput[]

const getWarpYards = (numbers: EnteredNumbers<(typeof warpYardsNeeds)[number]>) =>
  (getWarpLength(numbers) * numbers.total_ends) / inchesPerYard

const weftYardsNeeds = [
  'total_ends',
  'sett_epi',
  'picks_per_project',
  'ppi',
  'project_count',
  'sampling_in',
  'width_take_up_pct',
] as const satisfies CalculationInput[]

/** Includes the weft for sampling, woven at the same picks per inch. */
const getWeftYards = (numbers: EnteredNumbers<(typeof weftYardsNeeds)[number]>) => {
  const widthInReed = numbers.total_ends / numbers.sett_epi
  const picks =
    numbers.picks_per_project * numbers.project_count + numbers.sampling_in * numbers.ppi
  return (picks * beforePercentage(widthInReed, numbers.width_take_up_pct)) / inchesPerYard
}

export type Calculation = {
  /** Null while an input is missing, so that a blank is never taken for zero. */
  value: number | null
  missingInputs: CalculationInput[]
}

const calculate = <Needed extends CalculationInput>(
  inputs: CalculationInputs,
  neededInputs: readonly Needed[],
  formula: (numbers: EnteredNumbers<Needed>) => number,
): Calculation => {
  const missingInputs = [...new Set(neededInputs)].filter((input) => inputs[input] === null)
  return {
    value: missingInputs.length === 0 ? formula(inputs as EnteredNumbers<Needed>) : null,
    missingInputs,
  }
}

/** Works out the yarn needed and the finished size of a weaving project. */
export const calculateWeaving = (inputs: CalculationInputs) => ({
  warpLengthInches: calculate(inputs, warpLengthNeeds, getWarpLength),
  warpYards: calculate(inputs, warpYardsNeeds, getWarpYards),
  weftYards: calculate(inputs, weftYardsNeeds, getWeftYards),
  totalYards: calculate(
    inputs,
    [...warpYardsNeeds, ...weftYardsNeeds],
    (numbers) => getWarpYards(numbers) + getWeftYards(numbers),
  ),
  /** One project, with its fringe. */
  finalLengthInches: calculate(
    inputs,
    ['picks_per_project', 'ppi', 'fringe_per_project_in', 'length_shrinkage_pct'],
    (numbers) =>
      lessPercentage(
        numbers.picks_per_project / numbers.ppi + numbers.fringe_per_project_in,
        numbers.length_shrinkage_pct,
      ),
  ),
  finalWidthInches: calculate(
    inputs,
    ['total_ends', 'sett_epi', 'width_take_up_pct', 'width_shrinkage_pct'],
    (numbers) =>
      lessPercentage(
        lessPercentage(numbers.total_ends / numbers.sett_epi, numbers.width_take_up_pct),
        numbers.width_shrinkage_pct,
      ),
  ),
})

/**
 * The yards of one yarn, as its share of all the warp or weft: its ends out of the total ends, or its
 * picks per project out of all the picks per project.
 */
export const getYarnYards = (allYards: number, yarnThreads: number, allThreads: number) =>
  allThreads === 0 ? 0 : (allYards * yarnThreads) / allThreads
