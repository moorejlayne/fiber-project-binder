import { useState } from 'react'
import { Button } from '../../../../components/button/Button'
import { SortableCard } from '../../../../components/card/SortableCards'
import { Dialog } from '../../../../components/dialog/Dialog'
import { TextField } from '../../../../components/field/Field'
import { TrashIcon } from '../../../../components/icon/TrashIcon'
import { useCardAutosave, useDeleteCard } from '../../api/cardMutations'
import { isTouchScreen } from '../../../../services/device/isTouchScreen'
import type { Card as CardData } from '../../api/cardQueries'
import styles from './NoteCard.module.css'

const placeholder = 'Write a note…'

/** A card with the start of a note. Pressing it opens the whole note, to read or edit. */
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
  // A note that was just added opens, to type in.
  const [isOpen, setIsOpen] = useState(isJustAdded)
  const text = changes.body ?? card.body
  const [isNew, setIsNew] = useState(isJustAdded)
  const deleteCard = useDeleteCard(projectId, card.id)

  const close = () => {
    setIsOpen(false)
    setIsNew(false)
    // Someone who adds a note and writes nothing did not want one.
    if (isNew && text.trim() === '') deleteCard.mutate()
  }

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
      <Button
        variant="text"
        aria-label={`Open note: ${text || 'empty'}`}
        onClick={() => setIsOpen(true)}
      >
        <span className={text ? styles.preview : `${styles.preview} ${styles.empty}`}>
          {text || placeholder}
        </span>
      </Button>
      {isOpen && (
        <Dialog
          layout="narrowWindow"
          title="Note"
          onClose={close}
          actions={<Button onClick={close}>Close</Button>}
        >
          <TextField
            label="Note"
            isLabelHidden
            multiline="fills"
            placeholder={placeholder}
            // On a phone, the keyboard would cover half of a note that someone only wants to read.
            isFocusedAtFirst={isNew || !isTouchScreen()}
            value={text}
            onChange={(body) => change({ body })}
          />
        </Dialog>
      )}
    </SortableCard>
  )
}
