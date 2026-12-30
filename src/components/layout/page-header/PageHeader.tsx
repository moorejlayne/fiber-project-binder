import type { ReactNode } from 'react'
import { Link } from 'react-router'
import styles from './PageHeader.module.css'

export const PageHeader = ({
  title,
  heading = title,
  showBackLink = false,
  children,
}: {
  /** Shown in the browser tab, and as the heading unless there is another. */
  title: string
  heading?: ReactNode
  showBackLink?: boolean
  /** Buttons for the right-hand side. */
  children?: ReactNode
}) => (
  <>
    <title>{`${title} · Fiber Project Binder`}</title>
    {showBackLink && (
      <Link to="/" className={styles.back}>
        ← Back to projects
      </Link>
    )}
    <div className={styles.row}>
      <h1>{heading}</h1>
      <div className={styles.actions}>{children}</div>
    </div>
  </>
)
