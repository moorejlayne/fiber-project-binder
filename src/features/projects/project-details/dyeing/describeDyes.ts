/** How much dye there is for the fiber, which is how recipes give it, or null without a weight for both. */
export const describePercentage = (dyeGrams: number | null, fiberGrams: number | null) =>
  dyeGrams === null || !fiberGrams
    ? null
    : `${((dyeGrams / fiberGrams) * 100).toLocaleString(undefined, { maximumFractionDigits: 2 })}% of fiber`
