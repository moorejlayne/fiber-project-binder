import type { ReactNode } from 'react'
import styles from './StatusMessage.module.css'

/** A line of text shown in place of content, such as while loading or when there is nothing yet. */
export const StatusMessage = ({
  isError = false,
  children,
}: {
  isError?: boolean
  children: ReactNode
}) => (
  <p role={isError ? 'alert' : 'status'} className={styles.message}>
    {children}
  </p>
)
