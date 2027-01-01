import { PointerActivationConstraints, PointerSensor } from '@dnd-kit/dom'
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/react'
import type { ContentBlock } from '../content/contentTree'
import { type PageFormat, pageSizes, startingSizes } from '../layout/pageFormats'
import { type PdfLayout, placeBlock } from '../layout/pdfLayout'

/** What is dragged, and the place on a page that it is dragged over. */
export type DraggedData = { block: ContentBlock }
export type CellData = { page: number; column: number; row: number }

/** How far into a block it is held, in pixels from its top left corner. */
export type HeldPoint = { left: number; top: number }

/**
 * Only for a mouse or finger, which moves before dragging starts, so that a press still selects. Without
 * those, the checkboxes add blocks and the buttons of the selected block move them.
 */
export const dragSensors = [
  PointerSensor.configure({
    activationConstraints: (event) =>
      event.pointerType === 'touch'
        ? [new PointerActivationConstraints.Delay({ value: 250, tolerance: 5 })]
        : [new PointerActivationConstraints.Distance({ value: 5 })],
    // What is dragged is itself a button.
    preventActivation: () => false,
  }),
]

type Operation = Pick<DragEndEvent['operation'], 'source' | 'target' | 'position'>

/** Finds where a block on a page is held, or null for one from the list. */
export const getHeldPoint = (
  { source, position }: DragStartEvent['operation'],
  { placements }: PdfLayout,
): HeldPoint | null => {
  if (!source?.element || !placements[(source.data as DraggedData).block.id]) return null
  const { left, top } = source.element.getBoundingClientRect()
  return { left: position.initial.x - left, top: position.initial.y - top }
}

/**
 * The cell for the top left corner of what is dragged. A block from a page goes where it covers the most,
 * wherever it is held. One from the list goes where the pointer is.
 */
const getLandingCell = ({ target, position }: Operation, heldPoint: HeldPoint | null): CellData => {
  const { page, column, row } = target!.data as CellData
  if (!heldPoint) return { page, column, row }
  const cell = target!.element!.getBoundingClientRect()
  const left = position.current.x - heldPoint.left
  const top = position.current.y - heldPoint.top
  return {
    page,
    column: Math.max(0, column + Math.round((left - cell.left) / cell.width)),
    row: Math.max(0, row + Math.round((top - cell.top) / cell.height)),
  }
}

/** The layout after dropping here. It is the same one if that changes nothing. */
export const getDroppedLayout = (
  layout: PdfLayout,
  format: PageFormat,
  operation: Operation,
  heldPoint: HeldPoint | null,
): PdfLayout => {
  if (!operation.source || !operation.target) return layout
  const { block } = operation.source.data as DraggedData
  return placeBlock(
    layout,
    pageSizes[format],
    block.id,
    layout.placements[block.id] ?? startingSizes[format][block.kind],
    getLandingCell(operation, heldPoint),
  )
}
