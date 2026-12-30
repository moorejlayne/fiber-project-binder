import type { ReactNode } from 'react'
import styles from './Popover.module.css'

/**
 * Something small, such as an icon Button, with more about it in a panel. The panel shows while the pointer or
 * the focus is on either of them, so the trigger must be something that can take the focus.
 */
export const Popover = ({ trigger, children }: { trigger: ReactNode; children: ReactNode }) => (
  <span className={styles.popover}>
    {trigger}
    <div className={styles.panel}>{children}</div>
  </span>
)
