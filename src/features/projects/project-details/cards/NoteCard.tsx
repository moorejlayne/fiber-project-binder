import { Button } from '../../../../components/button/Button'
import { SortableCard } from '../../../../components/card/SortableCards'
import { TextField } from '../../../../components/field/Field'
import { TrashIcon } from '../../../../components/icon/TrashIcon'
import { useCardAutosave, useDeleteCard } from '../../api/cardMutations'
import type { Card as CardData } from '../../api/cardQueries'

/** A card with text. */
export const NoteCard = ({
  projectId,
  card,
  index,
  isOnlyCard,
  isJustAdded,
}: {
  projectId: string
  card: CardData
  index: number
  isOnlyCard: boolean
  isJustAdded: boolean
}) => {
  const { changes, change } = useCardAutosave(projectId, card.id)
  const deleteCard = useDeleteCard(projectId, card.id)

  return (
    <SortableCard
      id={card.id}
      index={index}
      canMove={!isOnlyCard}
      moveLabel="Move note"
      actions={
        <Button
          variant="warning"
          icon={<TrashIcon />}
          busyLabel="Deleting…"
          confirmation={{
            title: 'Delete this note?',
            message: 'This cannot be undone.',
            failureMessage: 'The note could not be deleted. Try again.',
            onConfirm: () => deleteCard.mutateAsync(),
          }}
        >
          Delete note
        </Button>
      }
    >
      <TextField
        label="Note"
        isLabelHidden
        multiline="scrolls"
        placeholder="Write a note…"
        isFocusedAtFirst={isJustAdded}
        value={changes.body ?? card.body}
        onChange={(body) => change({ body })}
      />
    </SortableCard>
  )
}
