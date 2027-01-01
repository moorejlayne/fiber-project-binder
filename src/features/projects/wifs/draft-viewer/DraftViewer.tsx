import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Button } from '../../../../components/button/Button'
import { ChipGroup } from '../../../../components/chips/ChipGroup'
import { Dialog } from '../../../../components/dialog/Dialog'
import { LoadingMessage } from '../../../../components/layout/messages/LoadingMessage'
import { StatusMessage } from '../../../../components/layout/messages/StatusMessage'
import {
  DraftView,
  getDraftChart,
  getFileView,
  getViews,
} from '../../../../services/wif/chart/draftChart'
import type { Draft } from '../../../../services/wif/parseWif'
import type { Card } from '../../api/cardQueries'
import { draftQuery } from '../../api/wifs/wifQueries'
import { describeWif } from '../describeWif'
import { DraftCanvas } from './DraftCanvas'
import styles from './DraftViewer.module.css'

const viewLabels: Record<DraftView, string> = {
  rising: 'Rising shed',
  sinking: 'Sinking shed',
  liftplan: 'Liftplan',
}

/** A large view of a WIF file: threading, tie-up, treadling and cloth. */
export const DraftViewer = ({
  wif,
  onClose,
}: {
  wif: NonNullable<Card['wif']>
  onClose: () => void
}) => {
  const { data: draft, isLoadingError } = useQuery(draftQuery(wif.id))
  return (
    <Dialog
      layout="window"
      title={wif.filename}
      onClose={onClose}
      actions={<Button onClick={onClose}>Close</Button>}
    >
      <div className={styles.counts}>{describeWif(wif)}</div>
      {isLoadingError && <StatusMessage isError>The draft could not be loaded.</StatusMessage>}
      {!draft && <LoadingMessage isQuiet />}
      {draft && <DraftViews draft={draft} />}
    </Dialog>
  )
}

const DraftViews = ({ draft }: { draft: Draft }) => {
  const [view, setView] = useState(getFileView(draft))
  const chart = useMemo(() => getDraftChart(draft, view), [draft, view])
  const views = getViews(draft)
  const hasOneShed = views.length === 2

  return (
    <>
      {draft.warnings.length > 0 && (
        <ul className={styles.warnings}>
          {draft.warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}
      <DraftCanvas chart={chart}>
        {views.length > 1 && (
          <ChipGroup
            label="Show as"
            choiceLabels={Object.fromEntries(views.map((choice) => [choice, viewLabels[choice]]))}
            pressedChoices={[view]}
            onPress={setView}
          />
        )}
      </DraftCanvas>
      {hasOneShed && (
        <p className={styles.note}>
          Some picks do not press exactly one treadle, so no tie-up for the other kind of shed would
          weave the same cloth.
        </p>
      )}
    </>
  )
}
