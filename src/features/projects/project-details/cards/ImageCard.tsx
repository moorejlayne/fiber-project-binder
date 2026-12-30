import { useState } from 'react'
import { Button } from '../../../../components/button/Button'
import { SortableCard } from '../../../../components/card/SortableCards'
import { Dialog } from '../../../../components/dialog/Dialog'
import { TextField } from '../../../../components/field/Field'
import { PictureIcon } from '../../../../components/icon/PictureIcon'
import { TrashIcon } from '../../../../components/icon/TrashIcon'
import { useCardAutosave } from '../../api/cardMutations'
import type { Card as CardData } from '../../api/cardQueries'
import { useCoverChoice } from '../../api/photos/coverPhoto'
import { useDeleteImage } from '../../api/photos/photoMutations'
import { Photo } from '../../photos/Photo'
import styles from './ImageCard.module.css'

/** A card with a photo and its caption. The database refuses an image card without a photo. */
export const ImageCard = ({
  projectId,
  card,
  index,
  isOnlyCard,
  isFirstImage,
}: {
  projectId: string
  card: CardData
  index: number
  isOnlyCard: boolean
  /** The project's first image is its cover while none is chosen. */
  isFirstImage: boolean
}) => {
  const { changes, change } = useCardAutosave(projectId, card.id)
  const photo = card.photo!
  const deleteImage = useDeleteImage(projectId, card)
  const { isCover, isChosen, setIsChosen } = useCoverChoice(projectId, photo.id, isFirstImage)
  const [isEnlarged, setIsEnlarged] = useState(false)
  const caption = changes.body ?? card.body
  const description = caption || 'No caption'

  return (
    <SortableCard
      id={card.id}
      index={index}
      canMove={!isOnlyCard}
      moveLabel="Move image"
      actions={
        <>
          <Button
            icon={<PictureIcon isFilled={isCover} />}
            aria-pressed={isCover}
            onClick={() => setIsChosen(!isChosen)}
          >
            Use as cover photo
          </Button>
          <Button
            variant="warning"
            icon={<TrashIcon />}
            busyLabel="Deleting…"
            confirmation={{
              title: 'Delete this image?',
              message: 'This cannot be undone.',
              failureMessage: 'The image could not be deleted. Try again.',
              onConfirm: async () => {
                await deleteImage.mutateAsync()
                // An unsaved choice of this photo could no longer be saved.
                if (isChosen) setIsChosen(false)
              },
            }}
          >
            Delete image
          </Button>
        </>
      }
    >
      <div className={styles.content}>
        <Button
          variant="picture"
          aria-label={`Enlarge image: ${description}`}
          onClick={() => setIsEnlarged(true)}
        >
          <Photo path={photo.thumbnail_path} description={description} />
        </Button>
        <TextField
          label="Caption"
          isLabelHidden
          multiline="scrolls"
          scrollingLineCount={2}
          placeholder="Add a caption…"
          value={caption}
          onChange={(body) => change({ body })}
        />
      </div>
      {isEnlarged && (
        <Dialog
          layout="picture"
          title={caption || 'Image'}
          onClose={() => setIsEnlarged(false)}
          actions={<Button onClick={() => setIsEnlarged(false)}>Close</Button>}
        >
          <Photo
            path={photo.storage_path}
            description={description}
            size={{ width: photo.width!, height: photo.height! }}
          />
        </Dialog>
      )}
    </SortableCard>
  )
}
