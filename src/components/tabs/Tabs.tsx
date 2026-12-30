import type { KeyboardEvent, ReactNode } from 'react'
import styles from './Tabs.module.css'

const tabId = (groupId: string, tab: string) => `${groupId}-${tab}-tab`
const panelId = (groupId: string) => `${groupId}-panel`

const directions: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 }

/** A row of tabs. Give the TabPanel for them the same groupId. The arrow keys move between tabs. */
export const TabList = <Tab extends string>({
  groupId,
  label,
  tabLabels,
  selectedTab,
  onSelect,
}: {
  groupId: string
  /** Read by screen readers. */
  label: string
  /** The text for each tab, in the order to show them. */
  tabLabels: Record<Tab, string>
  selectedTab: Tab
  onSelect: (tab: Tab) => void
}) => {
  const tabs = Object.keys(tabLabels) as Tab[]

  const moveWithArrowKeys = (event: KeyboardEvent) => {
    const direction = directions[event.key]
    if (!direction) return
    const nextTab = tabs.at((tabs.indexOf(selectedTab) + direction) % tabs.length)!
    onSelect(nextTab)
    document.getElementById(tabId(groupId, nextTab))?.focus()
  }

  return (
    <div role="tablist" aria-label={label} className={styles.list} onKeyDown={moveWithArrowKeys}>
      {tabs.map((tab) => (
        <button
          key={tab}
          type="button"
          role="tab"
          id={tabId(groupId, tab)}
          aria-controls={panelId(groupId)}
          aria-selected={tab === selectedTab}
          // The Tab key goes to the selected tab, then into its panel.
          tabIndex={tab === selectedTab ? 0 : -1}
          className={styles.tab}
          onClick={() => onSelect(tab)}
        >
          {tabLabels[tab]}
        </button>
      ))}
    </div>
  )
}

export const TabPanel = ({
  groupId,
  selectedTab,
  children,
}: {
  groupId: string
  selectedTab: string
  children: ReactNode
}) => (
  <div
    role="tabpanel"
    id={panelId(groupId)}
    aria-labelledby={tabId(groupId, selectedTab)}
    className={styles.panel}
  >
    {children}
  </div>
)
