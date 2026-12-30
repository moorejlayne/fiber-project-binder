import { useState } from 'react'
import { Button } from '../../../components/button/Button'
import { Dialog } from '../../../components/dialog/Dialog'
import { CheckboxField } from '../../../components/field/CheckboxField'
import { Section } from '../../../components/section/Section'
import { Swatch } from '../../../components/swatch/Swatch'
import { fiberLabels } from '../../projects/projectLabels'
import { useImportYarns } from '../api/libraryMutations'
import { groupByLine } from '../groupByLine'
import { ChangeKind, toAcceptedImport, type YarnChange } from './compareCandidates'
import styles from './ImportReview.module.css'
import type { CandidateYarn } from './readCandidates'

const changeKindTexts: Record<ChangeKind, { title: string; explanation: string }> = {
  [ChangeKind.added]: { title: 'Added', explanation: 'New colors.' },
  [ChangeKind.modified]: {
    title: 'Modified',
    explanation:
      'Colors that differ from your catalog. Accepting one also updates the projects that use it.',
  },
  [ChangeKind.removed]: {
    title: 'Removed',
    explanation: 'Colors in your catalog that are missing from a complete list of their line.',
  },
  [ChangeKind.previouslyDeleted]: {
    title: 'Previously deleted',
    explanation: 'Colors you deleted before. Accepting one brings it back.',
  },
}

const fieldLabels: Record<keyof CandidateYarn, string> = {
  brand: 'Brand',
  line: 'Line',
  color_name: 'Name',
  color_number: 'Number',
  hex: 'Color',
  fiber: 'Fiber',
  size: 'Size',
  source_url: 'Source',
  notes: 'Notes',
}

const showValue = (yarn: CandidateYarn, field: keyof CandidateYarn) =>
  (field === 'fiber' ? yarn.fiber && fiberLabels[yarn.fiber] : yarn[field]) || 'blank'

/** Few enough to show at once. */
const shortListLength = 30

/** Shows what an import would change, and imports what is accepted. */
export const ImportReview = ({
  changes,
  onImported,
  onClose,
}: {
  changes: YarnChange[]
  onImported: (count: number) => void
  onClose: () => void
}) => {
  const importYarns = useImportYarns()
  const [acceptedKeys, setAcceptedKeys] = useState(
    () => new Set(changes.filter(({ kind }) => kind === ChangeKind.added).map(({ key }) => key)),
  )
  const isAccepted = ({ key }: YarnChange) => acceptedKeys.has(key)
  const accept = (chosenChanges: YarnChange[], isChecked: boolean) => {
    const keys = new Set(acceptedKeys)
    for (const { key } of chosenChanges) {
      if (isChecked) keys.add(key)
      else keys.delete(key)
    }
    setAcceptedKeys(keys)
  }

  return (
    <Dialog
      title="Review yarn colors"
      layout="window"
      onClose={() => {
        if (!importYarns.isPending) onClose()
      }}
      actions={
        <>
          <Button disabled={importYarns.isPending} onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={acceptedKeys.size === 0}
            isBusy={importYarns.isPending}
            busyLabel="Importing…"
            onClick={() =>
              importYarns.mutate(toAcceptedImport(changes.filter(isAccepted)), {
                onSuccess: () => onImported(acceptedKeys.size),
              })
            }
          >
            Import {acceptedKeys.size.toLocaleString()}
          </Button>
        </>
      }
    >
      {importYarns.isError && (
        <p role="alert" className={styles.error}>
          Nothing was imported. Check your connection and try again.
        </p>
      )}
      <div className={styles.changes}>
        {Object.values(ChangeKind).map((kind) => {
          const changesOfKind = changes.filter((change) => change.kind === kind)
          if (changesOfKind.length === 0) return null
          const { title, explanation } = changeKindTexts[kind]
          return (
            <Section
              key={kind}
              level={3}
              title={`${title} (${changesOfKind.length.toLocaleString()})`}
            >
              <p className={styles.explanation}>{explanation}</p>
              {groupByLine(changesOfKind, ({ yarn }) => yarn).map(({ key, brand, line, items }) => {
                const acceptedCount = items.filter(isAccepted).length
                const name = `${brand} · ${line}`
                return (
                  <Section
                    key={key}
                    level={4}
                    title={`${name} (${acceptedCount} of ${items.length})`}
                    isCollapsible
                    isOpenAtFirst={changesOfKind.length <= shortListLength}
                    beside={
                      <CheckboxField
                        accessibleLabel={`${title}: all of ${name}`}
                        isChecked={acceptedCount === items.length}
                        isPartlyChecked={acceptedCount > 0 && acceptedCount < items.length}
                        onChange={(isChecked) => accept(items, isChecked)}
                      />
                    }
                  >
                    <ul className={styles.list}>
                      {items.map((change) => (
                        <li key={change.key}>
                          <CheckboxField
                            isChecked={isAccepted(change)}
                            onChange={(isChecked) => accept([change], isChecked)}
                          >
                            <ChangeDescription change={change} />
                          </CheckboxField>
                        </li>
                      ))}
                    </ul>
                  </Section>
                )
              })}
            </Section>
          )
        })}
      </div>
    </Dialog>
  )
}

const ChangeDescription = ({
  change: { yarn, existing, changedFields },
}: {
  change: YarnChange
}) => (
  <>
    {existing && changedFields.includes('hex') && (
      <>
        <Swatch hex={existing.hex} />→
      </>
    )}
    <Swatch hex={yarn.hex} />
    <span>
      {yarn.color_name} <span className={styles.number}>{yarn.color_number}</span>
      {existing &&
        changedFields.map((field) => (
          <span key={field} className={styles.detail}>
            {fieldLabels[field]}: {showValue(existing, field)} → {showValue(yarn, field)}
          </span>
        ))}
      {yarn.notes && !changedFields.includes('notes') && (
        <span className={styles.detail}>{yarn.notes}</span>
      )}
    </span>
  </>
)
