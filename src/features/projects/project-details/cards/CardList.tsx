import { useState } from 'react'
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
import { type FileKind, useAddFiles } from '../../api/fileMutations'
import { ImageCard } from './ImageCard'
import { NoteCard } from './NoteCard'
import { WifCard } from './WifCard'

const cardComponents = {
  [CardKind.note]: NoteCard,
  [CardKind.image]: ImageCard,
  [CardKind.wif]: WifCard,
}

const fileButtons: Record<FileKind, { label: string; accept: string }> = {
  // Some systems do not count HEIC as an image.
  [CardKind.image]: { label: '+ Add or drop images', accept: 'image/*,.heic,.heif' },
  [CardKind.wif]: { label: '+ Add or drop WIF files', accept: '.wif' },
}

/** What a file that cannot be added should have been. */
const fileDescriptions: Record<FileKind, string> = {
  [CardKind.image]: 'an image',
  [CardKind.wif]: 'a WIF file with a draft in it',
}

const isFileKind = (kind: CardKind): kind is FileKind => kind in fileButtons

/** The cards of one section, and a tile to add one of each kind it holds. */
export const CardList = ({
  projectId,
  section,
  kinds,
  cards,
}: {
  projectId: string
  section: CardSection
  kinds: CardKind[]
  /** All of the project's cards. */
  cards: CardData[]
}) => {
  const [addedCardId, setAddedCardId] = useState<string>()
  const [hasEmptyDrop, setHasEmptyDrop] = useState(false)
  const addNote = useAddNote(projectId, section, setAddedCardId)
  const addFiles = useAddFiles(projectId, section)
  const fileKinds = kinds.filter(isFileKind)
  const moveCard = useMoveCard(projectId)
  const cardsInSection = useSortedCards(projectId, cards).filter((card) => card.section === section)
  const lastSortKey = cardsInSection.at(-1)?.sort_key ?? null

  const add = (files: File[], kindsToAdd: FileKind[]) => {
    setHasEmptyDrop(files.length === 0)
    if (files.length > 0) addFiles.mutate({ files, kinds: kindsToAdd, lastSortKey })
  }

  const addNoteButton = (
    <Button
      key={CardKind.note}
      variant="tile"
      isBusy={addNote.isPending}
      busyLabel="Adding…"
      onClick={() => addNote.mutate(lastSortKey)}
    >
      + Add note
    </Button>
  )
  const addFileButton = (kind: FileKind) => (
    <FileButton
      key={kind}
      variant="tile"
      accept={fileButtons[kind].accept}
      // One at a time, or cards from both would get the same place. Files can also be dropped, and then
      // the first button shows the progress.
      disabled={addFiles.isPending}
      isBusy={addFiles.isPending && kind === addFiles.variables.kinds[0]}
      busyLabel={addFiles.progress}
      onChoose={(files) => add(files, [kind])}
    >
      {fileButtons[kind].label}
    </FileButton>
  )

  const cardGrid = (
    <SortableCardGrid onMove={(oldIndex, newIndex) => moveCard(cardsInSection, oldIndex, newIndex)}>
      {cardsInSection.map((card, index) => {
        const CardComponent = cardComponents[card.kind]
        return (
          <CardComponent
            key={card.id}
            projectId={projectId}
            card={card}
            index={index}
            isOnlyCard={cardsInSection.length === 1}
            isJustAdded={card.id === addedCardId}
          />
        )
      })}
      <CardTile>
        {kinds.map((kind) => (isFileKind(kind) ? addFileButton(kind) : addNoteButton))}
      </CardTile>
    </SortableCardGrid>
  )

  return (
    <>
      {fileKinds.length > 0 ? (
        <FileDropArea isDisabled={addFiles.isPending} onDrop={(files) => add(files, fileKinds)}>
          {cardGrid}
        </FileDropArea>
      ) : (
        cardGrid
      )}
      {hasEmptyDrop && (
        <StatusMessage isError>
          The browser could not get that file. Drag it to a folder first, then add it from there.
        </StatusMessage>
      )}
      {addNote.isError && (
        <StatusMessage isError>The note could not be added. Try again.</StatusMessage>
      )}
      {addFiles.failedNames.length > 0 && (
        <StatusMessage isError>
          Could not add {addFiles.failedNames.join(', ')}. Check your connection and that each file
          is {fileKinds.map((kind) => fileDescriptions[kind]).join(' or ')}, then try again.
        </StatusMessage>
      )}
    </>
  )
}
