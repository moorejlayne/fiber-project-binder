import { useQuery } from '@tanstack/react-query'
import { Button } from '../../../../components/button/Button'
import { SortableCard } from '../../../../components/card/SortableCards'
import { TrashIcon } from '../../../../components/icon/TrashIcon'
import { CardKind } from '../../../../enums/cardKind'
import { CardSection } from '../../../../enums/cardSection'
import type { Card as CardData } from '../../api/cardQueries'
import { projectQuery } from '../../api/projectQueries'
import { useCoverChoice } from '../../api/coverChoice'
import { useDeleteWif } from '../../api/wifs/wifMutations'
import { formatCount } from '../../projectLabels'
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
      <DraftPreview wifId={wif.id} description={`Drawdown of ${wif.filename}`} hasTieUp />
      <div className={styles.details}>
        <div className={styles.filename} title={wif.filename}>
          {wif.filename}
        </div>
        <div>
          {[
            formatCount(wif.shafts, 'shaft'),
            // A liftplan has none.
            formatCount(wif.treadles || null, 'treadle'),
            formatCount(wif.ends, 'end'),
            formatCount(wif.picks, 'pick'),
          ]
            .filter(Boolean)
            .join(' · ')}
        </div>
      </div>
      {project && card.section === CardSection.finalWifs && (
        <WifNumbersButton wif={wif} project={project} />
      )}
    </SortableCard>
  )
}
