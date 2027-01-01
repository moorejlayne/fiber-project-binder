import { useDraggable } from '@dnd-kit/react'
import { Button } from '../../../../components/button/Button'
import { CheckboxField } from '../../../../components/field/CheckboxField'
import { GripIcon } from '../../../../components/icon/GripIcon'
import { useIsOnline } from '../../../../services/connection/useIsOnline'
import { Section } from '../../../../components/section/Section'
import {
  type ContentBlock,
  type ContentItem,
  getBlocks,
  getMainBlocks,
  type WifBlock,
} from '../content/contentTree'
import type { PdfLayout } from '../layout/pdfLayout'
import styles from './ContentList.module.css'
import { type DraggedData, dragSensors } from './dragging'

type ListProperties = {
  layout: PdfLayout
  /** Adds blocks to the pages, or removes them. */
  onToggle: (blocks: ContentBlock[], isAdding: boolean) => void
}

/** Everything that can be printed, to check or to drag onto a page. */
export const ContentList = ({
  items,
  ...properties
}: ListProperties & { items: ContentItem[] }) => (
  <ul className={styles.list}>
    {items.map((item) =>
      'block' in item ? (
        <BlockRow key={item.block.id} block={item.block} {...properties} />
      ) : 'wifBlocks' in item ? (
        <WifRow key={item.id} {...item} {...properties} />
      ) : (
        <GroupRow key={item.id} {...item} {...properties} />
      ),
    )}
  </ul>
)

const GroupRow = ({
  label,
  items,
  layout,
  onToggle,
}: ListProperties & { label: string; items: ContentItem[] }) => {
  const isItemAdded = (item: ContentItem) =>
    getBlocks([item]).some(({ id }) => layout.placements[id])
  const isAllAdded = items.every(isItemAdded)
  return (
    <li>
      <Section
        title={label}
        level={4}
        isCollapsible
        isOpenAtFirst
        beside={
          <CheckboxField
            accessibleLabel={`All of ${label}`}
            isChecked={isAllAdded}
            isPartlyChecked={!isAllAdded && items.some(isItemAdded)}
            onChange={(isAdding) =>
              onToggle(
                isAdding
                  ? getMainBlocks(items.filter((item) => !isItemAdded(item)))
                  : getBlocks(items),
                isAdding,
              )
            }
          />
        }
      >
        <ContentList items={items} layout={layout} onToggle={onToggle} />
      </Section>
    </li>
  )
}

const useListDraggable = (block: ContentBlock, isAdded: boolean) => {
  const isOnline = useIsOnline()
  return useDraggable<DraggedData>({
    // The same block on a page has its own.
    id: `list/${block.id}`,
    data: { block },
    sensors: dragSensors,
    disabled: isAdded || !isOnline,
  })
}

const BlockRow = ({ block, layout, onToggle }: ListProperties & { block: ContentBlock }) => {
  const isAdded = block.id in layout.placements
  const { ref, handleRef } = useListDraggable(block, isAdded)
  return (
    <li ref={ref} className={styles.row}>
      <CheckboxField isChecked={isAdded} onChange={(isAdding) => onToggle([block], isAdding)}>
        <span className={styles.label}>{block.label}</span>
      </CheckboxField>
      {/* The checkbox does the same for those who cannot drag. */}
      <span ref={handleRef} className={styles.grip} data-hidden={isAdded} aria-hidden="true">
        <GripIcon />
      </span>
    </li>
  )
}

const WifRow = ({
  label,
  wifBlocks,
  ...properties
}: ListProperties & { label: string; wifBlocks: WifBlock[] }) => (
  <li className={styles.wif}>
    <div className={styles.label}>{label}</div>
    <div role="group" aria-label={label} className={styles.chips}>
      {wifBlocks.map((block) => (
        <WifChip key={block.id} block={block} {...properties} />
      ))}
    </div>
  </li>
)

const WifChip = ({ block, layout, onToggle }: ListProperties & { block: WifBlock }) => {
  const isAdded = block.id in layout.placements
  const { ref } = useListDraggable(block, isAdded)
  return (
    <Button
      ref={ref}
      variant="chip"
      changesData
      aria-pressed={isAdded}
      onClick={() => onToggle([block], !isAdded)}
    >
      {block.partLabel}
    </Button>
  )
}
