import { useState } from 'react'
import { Button } from '../../../../components/button/Button'
import { SortableCard } from '../../../../components/card/SortableCards'
import { SelectField, TextField } from '../../../../components/field/Field'
import { AddToCatalogIcon } from '../../../../components/icon/AddToCatalogIcon'
import { SparkleIcon } from '../../../../components/icon/SparkleIcon'
import { TrashIcon } from '../../../../components/icon/TrashIcon'
import { Popover } from '../../../../components/popover/Popover'
import { Swatch } from '../../../../components/swatch/Swatch'
import { pickYarnFields, type YarnFields } from '../../../yarn-library/yarn/yarnFields'
import {
  useAddToLibrary,
  useRemoveYarnOption,
  useYarnAutosave,
} from '../../api/yarns/yarnMutations'
import type { ProjectYarn } from '../../api/yarns/yarnQueries'
import { fiberLabels } from '../../projectLabels'
import styles from './YarnCard.module.css'

/** Whether a yarn differs from the library yarn it came from. */
const isEdited = (yarn: YarnFields, original: YarnFields) =>
  (Object.entries(pickYarnFields(original)) as [keyof YarnFields, string | null][]).some(
    ([field, value]) => yarn[field] !== value,
  )

/** A yarn that a project might use. Edits stay in the project, and never reach the library. */
export const YarnCard = ({
  projectId,
  yarn: loadedYarn,
  index,
  isOnlyCard,
}: {
  projectId: string
  yarn: ProjectYarn
  index: number
  isOnlyCard: boolean
}) => {
  const { changes, change } = useYarnAutosave(projectId, loadedYarn.id)
  const removeOption = useRemoveYarnOption(projectId, loadedYarn.id)
  const addToLibrary = useAddToLibrary(projectId, loadedYarn.id)
  const [newLibraryId, setNewLibraryId] = useState(() => crypto.randomUUID())
  const yarn = { ...loadedYarn, ...changes }
  const original = yarn.library_yarn
  const isChanged = original !== null && isEdited(yarn, original)
  // The library asks for the same two when a custom yarn is added there.
  const canBeInLibrary = yarn.color_name.trim() !== '' && yarn.fiber !== null

  return (
    <SortableCard
      id={yarn.id}
      index={index}
      canMove={!isOnlyCard}
      moveLabel="Move yarn"
      actions={
        <>
          <Button
            variant="warning"
            icon={<TrashIcon />}
            busyLabel="Removing…"
            confirmation={{
              title: `Remove ${yarn.color_name || 'this yarn'}?`,
              message: !original
                ? 'It is only in this project and not in your Yarn Catalog, so this cannot be undone.'
                : isChanged
                  ? "This deletes only this project's copy, with your changes to it. The original stays in your Yarn Catalog."
                  : "This deletes only this project's copy. The yarn stays in your Yarn Catalog.",
              failureMessage: 'The yarn could not be removed. Try again.',
              onConfirm: () => removeOption.mutateAsync(),
            }}
          >
            Remove yarn
          </Button>
          {(!original || isChanged) && (
            <Button
              icon={<AddToCatalogIcon />}
              disabled={!canBeInLibrary}
              isBusy={addToLibrary.isPending}
              onClick={() =>
                addToLibrary.mutate(
                  { fields: pickYarnFields(yarn), newId: newLibraryId },
                  // Another edit later can be added as another yarn.
                  { onSuccess: () => setNewLibraryId(crypto.randomUUID()) },
                )
              }
            >
              {canBeInLibrary
                ? 'Add to Yarn Catalog'
                : 'Add to Yarn Catalog (needs a color name and a fiber)'}
            </Button>
          )}
          {isChanged && (
            <Popover trigger={<Button icon={<SparkleIcon />}>Edited: show the original</Button>}>
              <p className={styles.original}>
                Originally {[original.brand, original.line, original.color_name].join(' · ')}
              </p>
              <Button variant="tertiary" onClick={() => change(pickYarnFields(original))}>
                Revert to original
              </Button>
            </Popover>
          )}
        </>
      }
    >
      <div className={styles.heading}>
        <Swatch hex={yarn.hex} />
        <TextField
          label="Color name"
          isLabelHidden
          placeholder="Color name"
          value={yarn.color_name}
          onChange={(color_name) => change({ color_name })}
        />
      </div>
      <div className={styles.fields}>
        <TextField
          label="Brand"
          isLabelHidden
          placeholder="Brand"
          value={yarn.brand}
          onChange={(brand) => change({ brand })}
        />
        <TextField
          label="Line"
          isLabelHidden
          placeholder="Line"
          value={yarn.line}
          onChange={(line) => change({ line })}
        />
        <TextField
          label="Number"
          isLabelHidden
          placeholder="Number"
          value={yarn.color_number}
          onChange={(color_number) => change({ color_number })}
        />
        <div className={styles.sizeAndFiber}>
          <TextField
            label="Size"
            isLabelHidden
            placeholder="Size"
            value={yarn.size}
            onChange={(size) => change({ size })}
          />
          <SelectField
            label="Fiber"
            isLabelHidden
            choiceLabels={fiberLabels}
            emptyLabel="Fiber"
            value={yarn.fiber}
            onChange={(fiber) => change({ fiber })}
          />
        </div>
      </div>
      <Button
        variant="chip"
        aria-pressed={yarn.in_stash}
        onClick={() => change({ in_stash: !yarn.in_stash })}
      >
        {yarn.in_stash ? 'In stash' : 'To purchase'}
      </Button>
      {addToLibrary.isError && (
        <p role="alert" className={styles.failure}>
          The yarn could not be added to the catalog. Try again.
        </p>
      )}
    </SortableCard>
  )
}
