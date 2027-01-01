import type { SpinningFiber } from '../../api/spinning/spinningSaving'

export const formatOunces = (ounces: number) =>
  `${ounces.toLocaleString(undefined, { maximumFractionDigits: 2 })} oz`

/** The weight of all the fibers together. Those without a weight do not count. */
export const describeTotalWeight = (fibers: SpinningFiber[]) =>
  `Total ${formatOunces(fibers.reduce((total, { weight_oz }) => total + (weight_oz ?? 0), 0))}`
