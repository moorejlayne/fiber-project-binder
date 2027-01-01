import { useState } from 'react'
import { Button } from '../../../../components/button/Button'
import { NumberField, TextField } from '../../../../components/field/Field'
import { TrashIcon } from '../../../../components/icon/TrashIcon'
import { StatusMessage } from '../../../../components/layout/messages/StatusMessage'
import type { Project } from '../../api/projectQueries'
import {
  type SpinningFiber,
  useAddFiber,
  useDeleteFiber,
  useFiberAutosave,
  useSpinningFibers,
} from '../../api/spinning/spinningSaving'
import { describeTotalWeight } from './describeFibers'
import styles from './SpinningFibers.module.css'

/** What a yarn is spun from, with the ounces of each fiber. */
export const SpinningFibers = ({ project }: { project: Project }) => {
  const fibers = useSpinningFibers(project)
  const [addedFiberId, setAddedFiberId] = useState<string>()
  const addFiber = useAddFiber(project.id, setAddedFiberId)

  return (
    <div role="group" aria-label="Fibers" className={styles.fibers}>
      <span className={styles.label} aria-hidden="true">
        Fibers
      </span>
      <div className={styles.list}>
        {fibers.map((fiber) => (
          <FiberRow
            key={fiber.id}
            projectId={project.id}
            fiber={fiber}
            isJustAdded={fiber.id === addedFiberId}
          />
        ))}
        <div className={styles.footer}>
          <Button
            variant="tertiary"
            isBusy={addFiber.isPending}
            busyLabel="Adding…"
            onClick={() => addFiber.mutate(fibers)}
          >
            + Add fiber
          </Button>
          {fibers.length > 1 && <span>{describeTotalWeight(fibers)}</span>}
        </div>
        {addFiber.isError && (
          <StatusMessage isError>The fiber could not be added. Try again.</StatusMessage>
        )}
      </div>
    </div>
  )
}

const FiberRow = ({
  projectId,
  fiber,
  isJustAdded,
}: {
  projectId: string
  /** With its unsaved edits. */
  fiber: SpinningFiber
  isJustAdded: boolean
}) => {
  const { change } = useFiberAutosave(projectId, fiber.id)
  const deleteFiber = useDeleteFiber(projectId, fiber.id)

  return (
    <div className={styles.row}>
      <TextField
        label="Fiber name"
        isLabelHidden
        isFocusedAtFirst={isJustAdded}
        placeholder="Such as Corriedale"
        value={fiber.name}
        onChange={(name) => change({ name })}
      />
      <div className={styles.weight}>
        <NumberField
          label="Ounces"
          isLabelHidden
          min={0}
          max={99999}
          step="any"
          value={fiber.weight_oz}
          onChange={(ounces) => change({ weight_oz: ounces })}
        />
        <span aria-hidden="true">oz</span>
      </div>
      <Button
        variant="warning"
        icon={<TrashIcon />}
        busyLabel="Removing…"
        confirmation={{
          title: `Remove ${fiber.name || 'this fiber'}?`,
          message: 'Its weight is removed too.',
          failureMessage: 'The fiber could not be removed. Try again.',
          onConfirm: () => deleteFiber.mutateAsync(),
        }}
      >
        Remove fiber
      </Button>
    </div>
  )
}
