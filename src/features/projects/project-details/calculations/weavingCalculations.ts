import type { WeavingDetails } from '../../api/projectSaving'

/** The numbers someone enters. Lengths are in inches. */
export type CalculationInputs = Pick<
  WeavingDetails,
  /** For all the ends together, before take-up. */
  | 'width_on_loom_in'
  | 'total_ends'
  | 'sett_epi'
  /** For one project, without its fringe. */
  | 'length_on_loom_in'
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

/** Someone enters one of size and threads. The other follows from the threads per inch. */
const pairs = [
  { size: 'length_on_loom_in', threads: 'picks_per_project', threadsPerInch: 'ppi' },
  { size: 'width_on_loom_in', threads: 'total_ends', threadsPerInch: 'sett_epi' },
] as const satisfies Record<string, CalculationInput>[]

const findPair = (input: CalculationInput) =>
  pairs.find(({ size, threads }) => size === input || threads === input)

const findPartner = (input: CalculationInput) => {
  const pair = findPair(input)
  return pair && (pair.size === input ? pair.threads : pair.size)
}

/** Whether the app works this input out, because its partner was entered instead. */
export const isCalculated = (entered: CalculationInputs, input: CalculationInput) => {
  const partner = findPartner(input)
  return entered[input] === null && partner !== undefined && entered[partner] !== null
}

/** What to save when an input is edited. A new number replaces its partner, which is then worked out. */
export const changeInput = (
  input: CalculationInput,
  value: number | null,
): Partial<CalculationInputs> => {
  const partner = findPartner(input)
  return { [input]: value, ...(value !== null && partner && { [partner]: null }) }
}

/** Adds the partner of each entered size or number of threads. Threads are whole. */
export const fillInPairs = (entered: CalculationInputs): CalculationInputs => {
  const filled = { ...entered }
  for (const { size, threads, threadsPerInch } of pairs) {
    const enteredSize = entered[size]
    const enteredThreads = entered[threads]
    const perInch = entered[threadsPerInch]
    if (perInch === null) continue
    if (enteredSize !== null) filled[threads] = Math.round(enteredSize * perInch)
    else if (enteredThreads !== null) filled[size] = enteredThreads / perInch
  }
  return filled
}

const warpLengthNeeds = [
  'length_on_loom_in',
  'project_count',
  'sampling_in',
  'length_take_up_pct',
  'fringe_per_project_in',
  'loom_waste_in',
] as const satisfies CalculationInput[]

/** Only woven cloth takes up warp. Fringe and loom waste stay unwoven. */
const getWarpLength = (numbers: EnteredNumbers<(typeof warpLengthNeeds)[number]>) =>
  beforePercentage(
    numbers.length_on_loom_in * numbers.project_count + numbers.sampling_in,
    numbers.length_take_up_pct,
  ) +
  numbers.fringe_per_project_in * numbers.project_count +
  numbers.loom_waste_in

const warpYardsNeeds = [...warpLengthNeeds, 'total_ends'] as const satisfies CalculationInput[]

const getWarpYards = (numbers: EnteredNumbers<(typeof warpYardsNeeds)[number]>) =>
  (getWarpLength(numbers) * numbers.total_ends) / inchesPerYard

const weftYardsNeeds = [
  'width_on_loom_in',
  'picks_per_project',
  'ppi',
  'project_count',
  'sampling_in',
  'width_take_up_pct',
] as const satisfies CalculationInput[]

/** Includes the weft for sampling, woven at the same picks per inch. */
const getWeftYards = (numbers: EnteredNumbers<(typeof weftYardsNeeds)[number]>) => {
  const picks =
    numbers.picks_per_project * numbers.project_count + numbers.sampling_in * numbers.ppi
  return (
    (picks * beforePercentage(numbers.width_on_loom_in, numbers.width_take_up_pct)) / inchesPerYard
  )
}

export type Calculation = {
  /** Null while an input is missing, so that a blank is never taken for zero. */
  value: number | null
  /** What to enter. For a pair, that is its size, or the threads per inch if one of them is entered. */
  missingInputs: CalculationInput[]
}

const calculate = <Needed extends CalculationInput>(
  inputs: CalculationInputs,
  neededInputs: readonly Needed[],
  formula: (numbers: EnteredNumbers<Needed>) => number,
): Calculation => {
  const missingInputs = neededInputs
    .filter((input) => inputs[input] === null)
    .map((input): CalculationInput => {
      const pair = findPair(input)
      if (!pair) return input
      return isCalculated(inputs, input) ? pair.threadsPerInch : pair.size
    })
  return {
    value: missingInputs.length === 0 ? formula(inputs as EnteredNumbers<Needed>) : null,
    missingInputs: [...new Set(missingInputs)],
  }
}

/** Works out the yarn needed and the finished size of a weaving project. */
export const calculateWeaving = (entered: CalculationInputs) => {
  const inputs = fillInPairs(entered)
  return {
    warpLengthInches: calculate(inputs, warpLengthNeeds, getWarpLength),
    warpYards: calculate(inputs, warpYardsNeeds, getWarpYards),
    weftYards: calculate(inputs, weftYardsNeeds, getWeftYards),
    totalYards: calculate(
      inputs,
      // The warp needs the ends and the weft the width, so one of them is never enough without the sett.
      [...warpYardsNeeds, ...weftYardsNeeds, 'sett_epi'],
      (numbers) => getWarpYards(numbers) + getWeftYards(numbers),
    ),
    /** One project, with its fringe. */
    finalLengthInches: calculate(
      inputs,
      ['length_on_loom_in', 'fringe_per_project_in', 'length_shrinkage_pct'],
      (numbers) =>
        lessPercentage(
          numbers.length_on_loom_in + numbers.fringe_per_project_in,
          numbers.length_shrinkage_pct,
        ),
    ),
    finalWidthInches: calculate(
      inputs,
      ['width_on_loom_in', 'width_take_up_pct', 'width_shrinkage_pct'],
      (numbers) =>
        lessPercentage(
          lessPercentage(numbers.width_on_loom_in, numbers.width_take_up_pct),
          numbers.width_shrinkage_pct,
        ),
    ),
  }
}

/**
 * The yards of one yarn, as its share of all the warp or weft: its ends out of the total ends, or its
 * picks per project out of all the picks per project.
 */
export const getYarnYards = (allYards: number, yarnThreads: number, allThreads: number) =>
  allThreads === 0 ? 0 : (allYards * yarnThreads) / allThreads
