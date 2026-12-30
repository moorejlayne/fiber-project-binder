import { useState } from 'react'
import { Button } from '../../../../components/button/Button'
import { Card, CardGrid, CardTile } from '../../../../components/card/Card'
import { TextField } from '../../../../components/field/Field'
import { TrashIcon } from '../../../../components/icon/TrashIcon'
import { StatusMessage } from '../../../../components/layout/messages/StatusMessage'
import { CardKind } from '../../../../enums/cardKind'
import type { CardSection } from '../../../../enums/cardSection'
import { useAddNote, useCardAutosave, useDeleteCard } from '../../api/cardMutations'
import type { Card as CardData } from '../../api/cardQueries'
import styles from './NoteCards.module.css'

/** The notes of one section, and a tile to add one. */
export const NoteCards = ({
  projectId,
  section,
  cards,
}: {
  projectId: string
  section: CardSection
  /** All of the project's cards. */
  cards: CardData[]
}) => {
  const [addedCardId, setAddedCardId] = useState<string>()
  const addNote = useAddNote(projectId, section, setAddedCardId)
  const cardsInSection = cards.filter((card) => card.section === section)

  return (
    <>
      <CardGrid>
        {cardsInSection
          .filter((card) => card.kind === CardKind.note)
          .map((card) => (
            <NoteCard
              key={card.id}
              projectId={projectId}
              card={card}
              isJustAdded={card.id === addedCardId}
            />
          ))}
        <CardTile>
          <Button
            variant="tile"
            isBusy={addNote.isPending}
            busyLabel="Adding…"
            onClick={() => addNote.mutate(cardsInSection.at(-1)?.sort_key ?? null)}
          >
            + Add note
          </Button>
        </CardTile>
      </CardGrid>
      {addNote.isError && (
        <StatusMessage isError>The note could not be added. Try again.</StatusMessage>
      )}
    </>
  )
}

const NoteCard = ({
  projectId,
  card,
  isJustAdded,
}: {
  projectId: string
  card: CardData
  isJustAdded: boolean
}) => {
  const { changes, change } = useCardAutosave(projectId, card.id)
  const deleteCard = useDeleteCard(projectId, card.id)

  return (
    <Card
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
      <div className={styles.note}>
        <TextField
          label="Note"
          isLabelHidden
          multiline="scrolls"
          placeholder="Write a note…"
          isFocusedAtFirst={isJustAdded}
          value={changes.body ?? card.body}
          onChange={(body) => change({ body })}
        />
      </div>
    </Card>
  )
}
