import type { ReactNode } from 'react'
import { Link } from 'react-router'
import styles from './PageHeader.module.css'

export const PageHeader = ({
  title,
  showBackLink = false,
  children,
}: {
  title: string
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
      <h1>{title}</h1>
      {children}
    </div>
  </>
)
