import { useState } from 'react'
import { Button } from '../../../../components/button/Button'
import { SortableCard } from '../../../../components/card/SortableCards'
import { TextField } from '../../../../components/field/Field'
import { TrashIcon } from '../../../../components/icon/TrashIcon'
import { Swatch } from '../../../../components/swatch/Swatch'
import {
  useAddSwatch,
  useDeletePalette,
  usePaletteAutosave,
} from '../../api/palettes/paletteMutations'
import type { Palette } from '../../api/palettes/paletteQueries'
import { compareSortKeys } from '../../api/sortKeys'
import type { ProjectYarn } from '../../api/yarns/yarnQueries'
import { YarnPicker } from '../yarns/YarnPicker'
import styles from './PaletteCard.module.css'
import { PaletteSwatch } from './PaletteSwatch'

/** A palette's name and colors. */
export const PaletteCard = ({
  projectId,
  palette,
  yarns,
  index,
  isOnlyCard,
  isNew,
}: {
  projectId: string
  palette: Palette
  /** All the yarns of the project. */
  yarns: ProjectYarn[]
  index: number
  isOnlyCard: boolean
  /** Puts the cursor in the name. */
  isNew: boolean
}) => {
  const [isPicking, setIsPicking] = useState(false)
  const { changes, change } = usePaletteAutosave(projectId, palette.id)
  const deletePalette = useDeletePalette(projectId, palette.id)
  const addSwatch = useAddSwatch(projectId, palette.id)
  const { name } = { ...palette, ...changes }
  const swatches = yarns
    .flatMap((yarn) =>
      yarn.swatches
        .filter(({ palette_id }) => palette_id === palette.id)
        .map(({ sort_key }) => ({ ...yarn, sort_key })),
    )
    .sort(compareSortKeys)

  return (
    <SortableCard
      id={palette.id}
      index={index}
      canMove={!isOnlyCard}
      moveLabel="Move palette"
      actions={
        <Button
          variant="warning"
          icon={<TrashIcon />}
          busyLabel="Deleting…"
          confirmation={{
            title: `Delete ${name || 'this palette'}?`,
            message:
              swatches.length === 0
                ? 'It has no colors yet.'
                : 'Its colors stay in the Yarn options and other palettes that have them. Colors that are only in this palette are deleted from the project. Your Yarn Catalog does not change.',
            failureMessage: 'The palette could not be deleted. Try again.',
            onConfirm: () => deletePalette.mutateAsync(),
          }}
        >
          Delete palette
        </Button>
      }
    >
      <TextField
        label="Palette name"
        isLabelHidden
        placeholder="Palette name"
        isFocusedAtFirst={isNew}
        value={name}
        onChange={(name) => change({ name })}
      />
      <div className={styles.swatches}>
        {swatches.map((yarn) => (
          <PaletteSwatch key={yarn.id} projectId={projectId} paletteId={palette.id} yarn={yarn} />
        ))}
        <Button
          changesData
          icon={
            <span className={styles.add} aria-hidden="true">
              +
            </span>
          }
          onClick={() => setIsPicking(true)}
        >
          Add color
        </Button>
      </div>
      {isPicking && (
        <YarnPicker
          title="Add a color"
          startsWithCustomColor
          pickedLibraryIds={swatches.flatMap(({ library_yarn_id }) => library_yarn_id ?? [])}
          isAdding={addSwatch.isPending}
          hasFailed={addSwatch.isError}
          onPick={(choice, newId) =>
            addSwatch.mutate({ choice, newId, swatches }, { onSuccess: () => setIsPicking(false) })
          }
          onClose={() => {
            addSwatch.reset()
            setIsPicking(false)
          }}
        >
          <div className={styles.preview}>
            {name || 'This palette'}
            {swatches.length === 0 && <span className={styles.noColors}>No colors yet</span>}
            {swatches.map(({ id, hex }) => (
              <Swatch key={id} hex={hex} />
            ))}
          </div>
        </YarnPicker>
      )}
    </SortableCard>
  )
}
