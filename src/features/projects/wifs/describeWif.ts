import type { Card } from '../api/cardQueries'
import { formatCount } from '../projectLabels'

/** The counts of a WIF file, such as "8 shafts · 10 treadles · 330 ends · 600 picks". */
export const describeWif = ({ shafts, treadles, ends, picks }: NonNullable<Card['wif']>) =>
  [
    formatCount(shafts, 'shaft'),
    // A liftplan has none.
    formatCount(treadles || null, 'treadle'),
    formatCount(ends, 'end'),
    formatCount(picks, 'pick'),
  ]
    .filter(Boolean)
    .join(' · ')
