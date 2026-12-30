import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Button } from '../../../../components/button/Button'
import { SortableCard } from '../../../../components/card/SortableCards'
import { TrashIcon } from '../../../../components/icon/TrashIcon'
import { CardKind } from '../../../../enums/cardKind'
import { CardSection } from '../../../../enums/cardSection'
import type { Card as CardData } from '../../api/cardQueries'
import { projectQuery } from '../../api/projectQueries'
import { useCoverChoice } from '../../api/coverChoice'
import { useDeleteWif } from '../../api/wifs/wifMutations'
import { describeWif } from '../../wifs/describeWif'
import { DraftViewer } from '../../wifs/draft-viewer/DraftViewer'
import { DraftPreview } from '../../wifs/DraftPreview'
import { CoverButton } from './CoverButton'
import { WifNumbersButton } from './wif-numbers/WifNumbersButton'
import styles from './WifCard.module.css'

/** A card with a preview of a WIF file. The database refuses a WIF card without a file. */
export const WifCard = ({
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
  const wif = card.wif!
  const { data: project } = useQuery(projectQuery(projectId))
  const [isOpen, setIsOpen] = useState(false)
  const deleteWif = useDeleteWif(projectId, card)
  const cover = useCoverChoice(projectId, CardKind.wif, wif.id)

  return (
    <SortableCard
      id={card.id}
      index={index}
      canMove={!isOnlyCard}
      moveLabel="Move WIF"
      actions={
        <>
          <CoverButton {...cover} />
          <Button
            variant="warning"
            icon={<TrashIcon />}
            busyLabel="Deleting…"
            confirmation={{
              title: 'Delete this WIF?',
              message: `This removes ${wif.filename} from the project. It cannot be undone.`,
              failureMessage: 'The WIF could not be deleted. Try again.',
              onConfirm: async () => {
                await deleteWif.mutateAsync()
                cover.forgetChoice()
              },
            }}
          >
            Delete WIF
          </Button>
        </>
      }
    >
      <Button
        variant="picture"
        aria-label={`Open draft: ${wif.filename}`}
        onClick={() => setIsOpen(true)}
      >
        <DraftPreview wifId={wif.id} description={`Drawdown of ${wif.filename}`} hasTieUp />
      </Button>
      {isOpen && <DraftViewer wif={wif} onClose={() => setIsOpen(false)} />}
      <div className={styles.details}>
        <div className={styles.filename} title={wif.filename}>
          {wif.filename}
        </div>
        <div>{describeWif(wif)}</div>
      </div>
      {project && card.section === CardSection.finalWifs && (
        <WifNumbersButton wif={wif} project={project} />
      )}
    </SortableCard>
  )
}
