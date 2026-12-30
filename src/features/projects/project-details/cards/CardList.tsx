import { type ReactNode, useState } from 'react'
import { Button } from '../../../../components/button/Button'
import { FileButton } from '../../../../components/files/FileButton'
import { FileDropArea } from '../../../../components/files/FileDropArea'
import { CardTile } from '../../../../components/card/Card'
import { SortableCardGrid } from '../../../../components/card/SortableCards'
import { StatusMessage } from '../../../../components/layout/messages/StatusMessage'
import { CardKind } from '../../../../enums/cardKind'
import type { CardSection } from '../../../../enums/cardSection'
import { useAddNote, useMoveCard, useSortedCards } from '../../api/cardMutations'
import type { Card as CardData } from '../../api/cardQueries'
import { getFirstImage } from '../../api/photos/coverPhoto'
import { useAddImages } from '../../api/photos/photoMutations'
import { ImageCard } from './ImageCard'
import { NoteCard } from './NoteCard'

const cardComponents = { [CardKind.note]: NoteCard, [CardKind.image]: ImageCard }

/** The kinds of card that can be shown so far. */
type ShownKind = keyof typeof cardComponents

/** The cards of one section, and a tile to add one of each kind it holds. */
export const CardList = ({
  projectId,
  section,
  kinds,
  cards,
}: {
  projectId: string
  section: CardSection
  kinds: ShownKind[]
  /** All of the project's cards. */
  cards: CardData[]
}) => {
  const [addedCardId, setAddedCardId] = useState<string>()
  const [hasEmptyDrop, setHasEmptyDrop] = useState(false)
  const addNote = useAddNote(projectId, section, setAddedCardId)
  const addImages = useAddImages(projectId, section)
  const moveCard = useMoveCard(projectId)
  const sortedCards = useSortedCards(projectId, cards)
  const firstImage = getFirstImage(sortedCards)
  const cardsInSection = sortedCards.filter((card) => card.section === section)
  const lastSortKey = cardsInSection.at(-1)?.sort_key ?? null
  const shownCards = cardsInSection.filter((card) => card.kind in cardComponents)

  const addFiles = (files: File[]) => {
    setHasEmptyDrop(files.length === 0)
    if (files.length > 0) addImages.mutate({ files, lastSortKey })
  }

  const addButtons: Record<ShownKind, ReactNode> = {
    [CardKind.note]: (
      <Button
        key={CardKind.note}
        variant="tile"
        isBusy={addNote.isPending}
        busyLabel="Adding…"
        onClick={() => addNote.mutate(lastSortKey)}
      >
        + Add note
      </Button>
    ),
    [CardKind.image]: (
      <FileButton
        key={CardKind.image}
        variant="tile"
        // Some systems do not count HEIC as an image.
        accept="image/*,.heic,.heif"
        isBusy={addImages.isPending}
        busyLabel={addImages.progress}
        onChoose={addFiles}
      >
        + Add or drop images
      </FileButton>
    ),
  }

  const cardGrid = (
    <SortableCardGrid onMove={(oldIndex, newIndex) => moveCard(shownCards, oldIndex, newIndex)}>
      {shownCards.map((card, index) => {
        const CardComponent = cardComponents[card.kind as ShownKind]
        return (
          <CardComponent
            key={card.id}
            projectId={projectId}
            card={card}
            index={index}
            isOnlyCard={shownCards.length === 1}
            isFirstImage={card.id === firstImage?.id}
            isJustAdded={card.id === addedCardId}
          />
        )
      })}
      <CardTile>{kinds.map((kind) => addButtons[kind])}</CardTile>
    </SortableCardGrid>
  )

  return (
    <>
      {kinds.includes(CardKind.image) ? (
        <FileDropArea isDisabled={addImages.isPending} onDrop={addFiles}>
          {cardGrid}
        </FileDropArea>
      ) : (
        cardGrid
      )}
      {hasEmptyDrop && (
        <StatusMessage isError>
          The browser could not get that image. Drag it to a folder first, then add it from there.
        </StatusMessage>
      )}
      {addNote.isError && (
        <StatusMessage isError>The note could not be added. Try again.</StatusMessage>
      )}
      {addImages.failedNames.length > 0 && (
        <StatusMessage isError>
          Could not add {addImages.failedNames.join(', ')}. Check your connection and that each file
          is an image, then try again.
        </StatusMessage>
      )}
    </>
  )
}
