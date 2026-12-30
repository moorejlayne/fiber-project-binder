import type { ReactNode } from 'react'
import { Swatch } from '../../../components/swatch/Swatch'
import { fiberLabels } from '../../projects/projectLabels'
import type { LibraryYarn } from '../api/libraryQueries'
import styles from './YarnSummary.module.css'

/** A yarn's color, name and details, to read. */
export const YarnSummary = ({
  yarn,
  isLineShown,
  children,
}: {
  yarn: LibraryYarn
  isLineShown: boolean
  /** One more line of details. */
  children?: ReactNode
}) => {
  const details = [yarn.color_number, yarn.size, yarn.fiber && fiberLabels[yarn.fiber]]
  return (
    <span className={styles.yarn}>
      <Swatch hex={yarn.hex} />
      <span>
        <span className={styles.name}>{yarn.color_name}</span>
        {isLineShown && yarn.line && <span className={styles.line}>{yarn.line}</span>}
        <span className={styles.details}>{details.filter(Boolean).join(' · ')}</span>
        {children && <span className={styles.details}>{children}</span>}
      </span>
    </span>
  )
}
