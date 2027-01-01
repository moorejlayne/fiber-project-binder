import { type Calculation, type CalculationInput, getYarnYards } from './weavingCalculations'

export const inputLabels: Record<CalculationInput, string> = {
  width_on_loom_in: 'Width of project on loom (in)',
  total_ends: 'Total ends',
  sett_epi: 'Sett (epi)',
  length_on_loom_in: 'Length of project on loom (in)',
  picks_per_project: 'Picks per project',
  ppi: 'Picks per inch (ppi)',
  project_count: 'Total projects',
  fringe_per_project_in: 'Total fringe per project (in)',
  sampling_in: 'Sampling (in)',
  loom_waste_in: 'Loom waste (in)',
  length_take_up_pct: 'Length take-up (%)',
  width_take_up_pct: 'Width take-up (%)',
  length_shrinkage_pct: 'Length shrinkage (%)',
  width_shrinkage_pct: 'Width shrinkage (%)',
}

const formatNumber = (value: number) =>
  value.toLocaleString(undefined, { maximumFractionDigits: 1 })
export const formatInches = (value: number) => `${formatNumber(value)} in`
export const formatYards = (value: number) => `${formatNumber(value)} yd`

export const describeMissing = (missingInputs: CalculationInput[]) =>
  missingInputs.length > 2
    ? `Needs ${missingInputs.length} more numbers`
    : `Needs ${missingInputs.map((input) => inputLabels[input]).join(' and ')}`

/** The whole yards of one yarn, as its share of all the warp or weft, or what is missing to work that out. */
export const describeYarnYards = (
  allYards: Calculation,
  yarnThreads: number | null,
  allThreads: number | null,
) => {
  if (yarnThreads === null) return ''
  if (allYards.value === null || allThreads === null)
    return `${describeMissing(allYards.missingInputs)} in Calculations`
  return formatYards(Math.round(getYarnYards(allYards.value, yarnThreads, allThreads)))
}
