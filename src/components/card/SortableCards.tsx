import { Accessibility, type Draggable } from '@dnd-kit/dom'
import {
  DragDropProvider,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/react'
import { isSortable, useSortable } from '@dnd-kit/react/sortable'
import type { ComponentProps, ReactNode } from 'react'
import { useIsOnline } from '../../services/connection/useIsOnline'
import { Button } from '../button/Button'
import { GripIcon } from '../icon/GripIcon'
import { Card, CardGrid } from './Card'

const getPosition = (source: Draggable | null) => (isSortable(source) ? source.index + 1 : 0)

/** Only one card can be dragged at a time, so this holds for every grid. */
let announcedPosition = 0

/** What screen readers say. The library's own words would read out the card's id. */
const accessibility = Accessibility.configure({
  screenReaderInstructions: {
    draggable:
      'Press space to pick the card up, the arrow keys to move it, and space again to drop it. Press escape to cancel.',
  },
  announcements: {
    dragstart: ({ operation }: DragStartEvent) => {
      announcedPosition = getPosition(operation.source)
      return `Picked up from position ${announcedPosition}.`
    },
    dragover: ({ operation }: DragOverEvent) => {
      // This also runs right after picking up, while the card is over its own place.
      const position = getPosition(operation.source)
      if (position === announcedPosition) return
      announcedPosition = position
      return `Moved to position ${position}.`
    },
    dragend: ({ operation, canceled }: DragEndEvent) =>
      canceled ? 'Move canceled.' : `Dropped at position ${getPosition(operation.source)}.`,
  },
})

const addAccessibility: ComponentProps<typeof DragDropProvider>['plugins'] = (defaultPlugins) => [
  ...defaultPlugins,
  accessibility,
]

/** A CardGrid whose SortableCards can be dragged into another order. */
export const SortableCardGrid = ({
  onMove,
  children,
}: {
  /** Runs when a card is dropped in another place. Show the cards in their new order right away. */
  onMove: (oldIndex: number, newIndex: number) => void
  children: ReactNode
}) => (
  <DragDropProvider
    plugins={addAccessibility}
    onDragEnd={({ operation: { source }, canceled }) => {
      if (canceled || !isSortable(source) || source.index === source.initialIndex) return
      onMove(source.initialIndex, source.index)
    }}
  >
    <CardGrid>{children}</CardGrid>
  </DragDropProvider>
)

/** A Card with a grip to drag it by, or to move it with the arrow keys. */
export const SortableCard = ({
  id,
  index,
  canMove: hasPlaces,
  moveLabel,
  picture,
  actions,
  children,
}: {
  id: string
  index: number
  /** Without this there is no grip, such as for the only card in a grid. Without a connection there is none either. */
  canMove: boolean
  /** The name of the grip, such as "Move note". */
  moveLabel: string
  picture?: ReactNode
  actions?: ReactNode
  children: ReactNode
}) => {
  const canMove = useIsOnline() && hasPlaces
  const { ref, handleRef, isDragging } = useSortable({ id, index, disabled: !canMove })
  return (
    <Card
      ref={ref}
      isLifted={isDragging}
      picture={picture}
      actions={
        <>
          {actions}
          {canMove ? (
            <Button ref={handleRef} variant="handle" icon={<GripIcon />}>
              {moveLabel}
            </Button>
          ) : (
            // Without a grip, the library would mark the whole card, and the fields in it, as disabled.
            <span ref={handleRef} hidden />
          )}
        </>
      }
    >
      {children}
    </Card>
  )
}
