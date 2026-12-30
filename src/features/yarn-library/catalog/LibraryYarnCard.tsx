import { Card } from '../../../components/card/Card'
import { Swatch } from '../../../components/swatch/Swatch'
import { fiberLabels } from '../../projects/projectLabels'
import type { LibraryYarn } from '../api/libraryQueries'
import styles from './LibraryYarnCard.module.css'

/** One color. Its brand and line are the titles above it. */
export const LibraryYarnCard = ({ yarn }: { yarn: LibraryYarn }) => {
  const details = [yarn.color_number, yarn.size, yarn.fiber && fiberLabels[yarn.fiber]]
  return (
    <Card>
      <div className={styles.yarn}>
        <Swatch hex={yarn.hex} />
        <div>
          <div className={styles.name}>{yarn.color_name}</div>
          <div className={styles.details}>{details.filter(Boolean).join(' · ')}</div>
        </div>
      </div>
    </Card>
  )
}
