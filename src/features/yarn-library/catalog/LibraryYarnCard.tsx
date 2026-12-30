import { useState } from 'react'
import { Button } from '../../../components/button/Button'
import { Card } from '../../../components/card/Card'
import { PencilIcon } from '../../../components/icon/PencilIcon'
import { TrashIcon } from '../../../components/icon/TrashIcon'
import { Swatch } from '../../../components/swatch/Swatch'
import { YarnOrigin } from '../../../enums/yarnOrigin'
import { fiberLabels, formatCount } from '../../projects/projectLabels'
import { useDeleteYarn } from '../api/libraryMutations'
import { countProjects, type LibraryYarn } from '../api/libraryQueries'
import { YarnDialog } from '../editing/YarnDialog'
import styles from './LibraryYarnCard.module.css'

/** One color of the library, to edit or delete. */
export const LibraryYarnCard = ({
  yarn,
  isLineShown = false,
}: {
  yarn: LibraryYarn
  /** For a card without the line as a title above it. */
  isLineShown?: boolean
}) => {
  const [isEditing, setIsEditing] = useState(false)
  const deleteYarn = useDeleteYarn(yarn)
  const projectCount = countProjects(yarn)
  const details = [yarn.color_number, yarn.size, yarn.fiber && fiberLabels[yarn.fiber]]
  const consequence =
    yarn.origin === YarnOrigin.custom
      ? 'This cannot be undone.'
      : 'A later import can bring it back.'

  return (
    <Card
      actions={
        <>
          <Button icon={<PencilIcon />} onClick={() => setIsEditing(true)}>
            Edit yarn
          </Button>
          <Button
            variant="warning"
            icon={<TrashIcon />}
            busyLabel="Deleting…"
            confirmation={{
              title: `Delete ${yarn.color_name}?`,
              message:
                projectCount > 0
                  ? `The ${formatCount(projectCount, 'project')} using it will keep a copy. ${consequence}`
                  : consequence,
              failureMessage: 'The yarn could not be deleted. Try again.',
              onConfirm: () => deleteYarn.mutateAsync(),
            }}
          >
            Delete yarn
          </Button>
        </>
      }
    >
      <div className={styles.yarn}>
        <Swatch hex={yarn.hex} />
        <div>
          <div className={styles.name}>{yarn.color_name}</div>
          {isLineShown && yarn.line && <div className={styles.line}>{yarn.line}</div>}
          <div className={styles.details}>{details.filter(Boolean).join(' · ')}</div>
          {projectCount > 0 && (
            <div className={styles.details}>Used in {formatCount(projectCount, 'project')}</div>
          )}
        </div>
      </div>
      {isEditing && <YarnDialog yarn={yarn} onClose={() => setIsEditing(false)} />}
    </Card>
  )
}
