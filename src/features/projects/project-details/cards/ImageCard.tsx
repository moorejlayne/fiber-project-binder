import { Button } from '../../../../components/button/Button'
import { SortableCard } from '../../../../components/card/SortableCards'
import { TextField } from '../../../../components/field/Field'
import { TrashIcon } from '../../../../components/icon/TrashIcon'
import { useCardAutosave } from '../../api/cardMutations'
import type { Card as CardData } from '../../api/cardQueries'
import { useDeleteImage } from '../../api/photos/photoMutations'
import { PhotoThumbnail } from '../../photos/PhotoThumbnail'
import styles from './ImageCard.module.css'

/** A card with a photo and its caption. The database refuses an image card without a photo. */
export const ImageCard = ({
  projectId,
  card,
  index,
  isOnlyCard,
}: {
  projectId: string
  card: CardData
  index: number
  isOnlyCard: boolean
}) => {
  const { changes, change } = useCardAutosave(projectId, card.id)
  const deleteImage = useDeleteImage(projectId, card)
  const caption = changes.body ?? card.body

  return (
    <SortableCard
      id={card.id}
      index={index}
      canMove={!isOnlyCard}
      moveLabel="Move image"
      actions={
        <Button
          variant="warning"
          icon={<TrashIcon />}
          busyLabel="Deleting…"
          confirmation={{
            title: 'Delete this image?',
            message: 'This cannot be undone.',
            failureMessage: 'The image could not be deleted. Try again.',
            onConfirm: () => deleteImage.mutateAsync(),
          }}
        >
          Delete image
        </Button>
      }
    >
      <div className={styles.content}>
        <PhotoThumbnail path={card.photo!.thumbnail_path} description={caption || 'No caption'} />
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
    </SortableCard>
  )
}
