import { useQuery } from '@tanstack/react-query'
import { type ReactNode, useId, useState } from 'react'
import { Button } from '../../../../components/button/Button'
import { Dialog } from '../../../../components/dialog/Dialog'
import { StatusMessage } from '../../../../components/layout/messages/StatusMessage'
import { TabList, TabPanel } from '../../../../components/tabs/Tabs'
import { libraryQuery } from '../../../yarn-library/api/libraryQueries'
import { YarnSections } from '../../../yarn-library/catalog/YarnSections'
import { YarnForm } from '../../../yarn-library/yarn/YarnForm'
import { blankYarnFields } from '../../../yarn-library/yarn/yarnFields'
import { YarnSummary } from '../../../yarn-library/yarn/YarnSummary'
import type { YarnChoice } from '../../api/yarns/yarnMutations'
import styles from './YarnPicker.module.css'

const PickerTab = { library: 'library', custom: 'custom' } as const
type PickerTab = keyof typeof PickerTab

const tabLabels: Record<PickerTab, string> = {
  [PickerTab.library]: 'From library',
  [PickerTab.custom]: 'Custom color',
}

/** Picks a yarn for a project, from the library or as a color of its own. */
export const YarnPicker = ({
  title,
  startsWithCustomColor = false,
  children,
  pickedLibraryIds,
  isAdding,
  hasFailed,
  onPick,
  onClose,
}: {
  title: string
  /** Opens on the custom color, instead of on the library. */
  startsWithCustomColor?: boolean
  /** Goes above the tabs. */
  children?: ReactNode
  /** Library yarns that are already in the list, and cannot be picked again. */
  pickedLibraryIds: string[]
  isAdding: boolean
  hasFailed: boolean
  /** newId is for the project's copy, and stays the same if someone tries again. */
  onPick: (choice: YarnChoice, newId: string) => void
  onClose: () => void
}) => {
  const tabGroupId = useId()
  const formId = useId()
  const [tab, setTab] = useState<PickerTab>(
    startsWithCustomColor ? PickerTab.custom : PickerTab.library,
  )
  const [customFields, setCustomFields] = useState(blankYarnFields)
  const [newId] = useState(() => crypto.randomUUID())
  const { data: libraryYarns, isLoadingError } = useQuery(libraryQuery)

  return (
    <Dialog
      title={title}
      layout="window"
      onClose={onClose}
      actions={<Button onClick={onClose}>Cancel</Button>}
    >
      {children}
      <TabList
        groupId={tabGroupId}
        label="Where the yarn comes from"
        tabLabels={tabLabels}
        selectedTab={tab}
        onSelect={setTab}
      />
      {hasFailed && (
        <StatusMessage isError>
          The yarn could not be added. Check your connection and try again.
        </StatusMessage>
      )}
      <div className={styles.content}>
        <TabPanel groupId={tabGroupId} selectedTab={tab}>
          {tab === PickerTab.library && isLoadingError && (
            <StatusMessage isError>Your library could not be loaded.</StatusMessage>
          )}
          {tab === PickerTab.library && libraryYarns && (
            <YarnSections
              yarns={libraryYarns}
              renderYarn={(yarn, isLineShown) => {
                const isPicked = pickedLibraryIds.includes(yarn.id)
                return (
                  <li>
                    <Button
                      variant="choice"
                      disabled={isPicked || isAdding}
                      onClick={() => onPick({ libraryYarnId: yarn.id }, newId)}
                    >
                      <YarnSummary yarn={yarn} isLineShown={isLineShown}>
                        {isPicked && 'Already added'}
                      </YarnSummary>
                    </Button>
                  </li>
                )
              }}
            />
          )}
          {tab === PickerTab.custom && (
            <div className={styles.custom}>
              <p>
                Only the color is needed. This yarn is for this project, and is not added to your
                library.
              </p>
              <YarnForm
                id={formId}
                fields={customFields}
                onChange={(changed) => setCustomFields({ ...customFields, ...changed })}
                onSubmit={() => onPick({ customFields }, newId)}
              />
              <Button
                variant="primary"
                type="submit"
                form={formId}
                isBusy={isAdding}
                busyLabel="Adding…"
              >
                Add color
              </Button>
            </div>
          )}
        </TabPanel>
      </div>
    </Dialog>
  )
}
