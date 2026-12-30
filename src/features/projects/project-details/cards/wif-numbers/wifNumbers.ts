import { WeavingKind } from '../../../../../enums/weavingKind'
import type { Card } from '../../../api/cardQueries'
import type { WeavingChanges, WeavingDetails } from '../../../api/projectSaving'
import { changeInput, fillInPairs, isCalculated } from '../../calculations/weavingCalculations'

type NumberField = 'shafts' | 'total_ends' | 'picks_per_project'

/** A project field that differs from the WIF. */
export type WifNumber = {
  field: NumberField
  /** What the project has, or null if nothing was typed. */
  current: number | null
  /** Whether the project's number follows from a size that was typed instead. */
  isCalculated: boolean
  /** What the WIF has. */
  next: number
  /** What to save to use it. */
  changes: WeavingChanges
}

type ComparedNumber = Omit<WifNumber, 'next'> & { next: number | null }

/** Compares a WIF with its project, and lists the fields that differ. */
export const compareNumbers = (
  wif: NonNullable<Card['wif']>,
  details: WeavingDetails,
): WifNumber[] => {
  const filledDetails = fillInPairs(details)
  const threads = (
    field: 'total_ends' | 'picks_per_project',
    count: number | null,
  ): ComparedNumber => ({
    field,
    current: filledDetails[field],
    isCalculated: isCalculated(details, field),
    next: count,
    changes: changeInput(field, count),
  })
  const shafts: ComparedNumber = {
    field: 'shafts',
    current: details.shafts,
    isCalculated: false,
    next: wif.shafts,
    changes: { shafts: wif.shafts },
  }
  const numbers = [
    // Other kinds of weaving have no field for shafts.
    ...(details.kind === WeavingKind.multiShaft ? [shafts] : []),
    threads('total_ends', wif.ends),
    threads('picks_per_project', wif.picks),
  ]
  // A file without a treadling has 0 picks, which says nothing about the project.
  return numbers.filter(
    (number): number is WifNumber => Boolean(number.next) && number.next !== number.current,
  )
}

/** Whether using the WIF's number loses nothing that was typed. */
export const isBlank = ({ current, isCalculated }: WifNumber) => current === null && !isCalculated
