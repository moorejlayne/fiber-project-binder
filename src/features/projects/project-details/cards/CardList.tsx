import { useState } from 'react'
import { Button } from '../../../../components/button/Button'
import { FileButton } from '../../../../components/files/FileButton'
import { FileDropArea } from '../../../../components/files/FileDropArea'
import { CardTile } from '../../../../components/card/Card'
import { SortableCardGrid } from '../../../../components/card/SortableCards'
import { StatusMessage } from '../../../../components/layout/messages/StatusMessage'
import { CardKind } from '../../../../enums/cardKind'
import type { CardSection } from '../../../../enums/cardSection'
import { useIsDemo } from '../../../authentication/session/useIsDemo'
import { useAddNote, useMoveCard, useSortedCards } from '../../api/cardMutations'
import type { Card as CardData } from '../../api/cardQueries'
import { useIsPhone } from '../../../../services/device/useIsPhone'
import { type FileKind, useAddFiles } from '../../api/fileMutations'
import { ImageCard } from './ImageCard'
import { NoteCard } from './NoteCard'
import { WifCard } from './WifCard'

const cardComponents = {
  [CardKind.note]: NoteCard,
  [CardKind.image]: ImageCard,
  [CardKind.wif]: WifCard,
}

const fileTexts: Record<FileKind, { accept: string; plural: string; description: string }> = {
  [CardKind.image]: {
    // Some systems do not count HEIC as an image.
    accept: 'image/*,.heic,.heif',
    plural: 'images',
    description: 'an image',
  },
  [CardKind.wif]: { accept: '.wif', plural: 'WIFs', description: 'a WIF file with a draft in it' },
}

const isFileKind = (kind: CardKind): kind is FileKind => kind in fileTexts

/** The cards of one section, and a tile to add a note or files, whichever of them it holds. */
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
  const isPhone = useIsPhone()
  const isDemo = useIsDemo()
  const [addedCardId, setAddedCardId] = useState<string>()
  const [hasEmptyDrop, setHasEmptyDrop] = useState(false)
  const addNote = useAddNote(projectId, section, setAddedCardId)
  const addFiles = useAddFiles(projectId, section)
  const fileKinds = kinds.filter(isFileKind)
  const textsOfFileKinds = fileKinds.map((kind) => fileTexts[kind])
  const moveCard = useMoveCard(projectId)
  const cardsInSection = useSortedCards(projectId, cards).filter((card) => card.section === section)
  const lastSortKey = cardsInSection.at(-1)?.sort_key ?? null

  const add = (files: File[]) => {
    setHasEmptyDrop(files.length === 0)
    if (files.length > 0) addFiles.mutate({ files, kinds: fileKinds, lastSortKey })
  }

  const addNoteButton = (
    <Button
      variant="tile"
      isBusy={addNote.isPending}
      busyLabel="Adding…"
      onClick={() => addNote.mutate(lastSortKey)}
    >
      + Add note
    </Button>
  )
  const addFilesButton = (
    <FileButton
      variant="tile"
      accept={textsOfFileKinds.map(({ accept }) => accept).join()}
      isBusy={addFiles.isPending}
      busyLabel={addFiles.progress}
      onChoose={add}
    >
      {`+ ${isPhone ? 'Add' : 'Add or drop'} ${textsOfFileKinds.map(({ plural }) => plural).join(' or ')}`}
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
        {kinds.includes(CardKind.note) && addNoteButton}
        {fileKinds.length > 0 && addFilesButton}
      </CardTile>
    </SortableCardGrid>
  )

  return (
    <>
      {fileKinds.length > 0 ? (
        <FileDropArea isDisabled={addFiles.isPending} onDrop={add}>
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
          Could not add {addFiles.failedNames.join(', ')}.{' '}
          {isDemo &&
            'The demo has room for one WIF and two images at a time, so you may have to delete one first. '}
          Check your connection and that each file is{' '}
          {textsOfFileKinds.map(({ description }) => description).join(' or ')}, then try again.
        </StatusMessage>
      )}
    </>
  )
}
