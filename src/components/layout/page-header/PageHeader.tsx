import type { ReactNode } from 'react'
import { Link } from 'react-router'
import styles from './PageHeader.module.css'

export const PageHeader = ({
  title,
  heading = title,
  tabTitle = `${title} · Fiber Project Binder`,
  showBackLink = false,
  backAddress = '/',
  backLabel = 'Back to projects',
  children,
}: {
  /** Shown in the browser tab, and as the heading unless there is another. */
  title: string
  heading?: ReactNode
  /** The whole text in the browser tab, if not the title and the name of the app. */
  tabTitle?: string
  showBackLink?: boolean
  /** Where the back link goes, if not to the project list. */
  backAddress?: string
  backLabel?: string
  /** Buttons for the right-hand side. */
  children?: ReactNode
}) => (
  <>
    <title>{tabTitle}</title>
    {showBackLink && (
      <Link to={backAddress} className={styles.back}>
        ← {backLabel}
      </Link>
    )}
    <div className={styles.row}>
      <h1>{heading}</h1>
      <div className={styles.actions}>{children}</div>
    </div>
  </>
)
