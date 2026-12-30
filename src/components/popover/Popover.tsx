import { type ReactNode, type SyntheticEvent, useState } from 'react'
import styles from './Popover.module.css'

/**
 * Something small, such as an icon Button, with more about it in a panel. The panel shows while the pointer or
 * the focus is on either of them, so the trigger must be something that can take the focus.
 */
export const Popover = ({ trigger, children }: { trigger: ReactNode; children: ReactNode }) => {
  const [endsAtTrigger, setEndsAtTrigger] = useState(false)
  /** Opens toward the middle of the window, where there is always room. */
  const chooseSide = ({ currentTarget }: SyntheticEvent) =>
    setEndsAtTrigger(currentTarget.getBoundingClientRect().left > window.innerWidth / 2)

  return (
    <span className={styles.popover} onPointerEnter={chooseSide} onFocus={chooseSide}>
      {trigger}
      <div className={endsAtTrigger ? `${styles.panel} ${styles.endsAtTrigger}` : styles.panel}>
        {children}
      </div>
    </span>
  )
}
