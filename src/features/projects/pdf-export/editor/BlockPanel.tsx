import { Button } from '../../../../components/button/Button'
import { StepperField } from '../../../../components/field/StepperField'
import type { ContentBlock } from '../content/contentTree'
import { BlockKind, type BlockSize } from '../layout/pageFormats'
import {
  adjustBlock,
  type AdjustableField,
  type PdfLayout,
  removeBlock,
  rotateBlock,
} from '../layout/pdfLayout'
import styles from './BlockPanel.module.css'

const fieldLabels: Record<AdjustableField, string> = {
  columns: 'Width',
  rows: 'Height',
  column: 'Column',
  row: 'Row',
  page: 'Page',
}

const isCountedFromZero = (field: AdjustableField) =>
  field === 'column' || field === 'row' || field === 'page'

/** Buttons to move, resize and remove the selected block. Those without room for it are disabled. */
export const BlockPanel = ({
  block,
  isCut,
  layout,
  grid,
  onChange,
  onClose,
}: {
  block: ContentBlock
  /** Whether some of its text does not fit. */
  isCut: boolean
  layout: PdfLayout
  grid: BlockSize
  onChange: (layout: PdfLayout) => void
  onClose: () => void
}) => {
  const placement = layout.placements[block.id]!
  /** Undefined if there is no room, which disables the button. */
  const changeTo = (changedLayout: PdfLayout | null) =>
    changedLayout ? () => onChange(changedLayout) : undefined
  const rotate = changeTo(rotateBlock(layout, grid, block.id))

  return (
    <section aria-label="Selected" className={styles.panel}>
      <div className={styles.title}>{block.label}</div>
      {isCut && (
        <p className={styles.cut}>Its text does not fit. Enlarge it to print everything.</p>
      )}
      <div className={styles.fields}>
        {(Object.keys(fieldLabels) as AdjustableField[]).map((field) => (
          <StepperField
            key={field}
            label={fieldLabels[field]}
            value={placement[field] + (isCountedFromZero(field) ? 1 : 0)}
            onDecrease={changeTo(adjustBlock(layout, grid, block.id, field, -1))}
            onIncrease={changeTo(adjustBlock(layout, grid, block.id, field, 1))}
          />
        ))}
      </div>
      <div className={styles.actions}>
        {block.kind === BlockKind.wifThreading && (
          <Button changesData disabled={!rotate} onClick={rotate}>
            Rotate
          </Button>
        )}
        <Button variant="warning" onClick={() => onChange(removeBlock(layout, block.id))}>
          Take off page
        </Button>
        <Button variant="tertiary" onClick={onClose}>
          Done
        </Button>
      </div>
    </section>
  )
}
