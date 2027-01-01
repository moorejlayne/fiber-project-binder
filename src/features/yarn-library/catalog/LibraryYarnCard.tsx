import { useState } from 'react'
import { Button } from '../../../components/button/Button'
import { Card } from '../../../components/card/Card'
import { PencilIcon } from '../../../components/icon/PencilIcon'
import { TrashIcon } from '../../../components/icon/TrashIcon'
import { YarnOrigin } from '../../../enums/yarnOrigin'
import { formatCount } from '../../projects/projectLabels'
import { useDeleteYarn } from '../api/libraryMutations'
import { countProjects, type LibraryYarn } from '../api/libraryQueries'
import { YarnDialog } from '../editing/YarnDialog'
import { YarnSummary } from '../yarn/YarnSummary'

/** One color of the library, to edit or delete. */
export const LibraryYarnCard = ({
  yarn,
  isLineShown,
}: {
  yarn: LibraryYarn
  /** For a card without the line as a title above it. */
  isLineShown: boolean
}) => {
  const [isEditing, setIsEditing] = useState(false)
  const deleteYarn = useDeleteYarn(yarn)
  const projectCount = countProjects(yarn)
  const consequence =
    yarn.origin === YarnOrigin.custom
      ? 'This cannot be undone.'
      : 'A later import can bring it back.'

  return (
    <Card
      actions={
        <>
          <Button changesData icon={<PencilIcon />} onClick={() => setIsEditing(true)}>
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
      <YarnSummary yarn={yarn} isLineShown={isLineShown}>
        {projectCount > 0 && `Used in ${formatCount(projectCount, 'project')}`}
      </YarnSummary>
      {isEditing && <YarnDialog yarn={yarn} onClose={() => setIsEditing(false)} />}
    </Card>
  )
}
