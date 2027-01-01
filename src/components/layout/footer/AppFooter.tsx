import type { ReactNode } from 'react'
import styles from './AppFooter.module.css'

/** The version is set by CI when it builds the published app, so other builds have none. */
export const AppFooter = ({
  version,
  children,
}: {
  version: string | undefined
  /** What goes beside the version. */
  children?: ReactNode
}) => (
  <footer className={styles.footer}>
    <span>{version ? `Version ${version}` : 'Development version'}</span>
    {children}
  </footer>
)
