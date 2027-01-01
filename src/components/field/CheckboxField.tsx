import type { ReactNode } from 'react'
import { useIsOnline } from '../../services/connection/useIsOnline'
import styles from './CheckboxField.module.css'

/** A box to check, with what it stands for beside it. Disabled without a connection. */
export const CheckboxField = ({
  isChecked,
  isPartlyChecked = false,
  onChange,
  accessibleLabel,
  children,
}: {
  isChecked: boolean
  /** For a box that stands for several others, of which only some are checked. */
  isPartlyChecked?: boolean
  onChange: (isChecked: boolean) => void
  /** For a box without children, whose meaning is clear from its place. */
  accessibleLabel?: string
  children?: ReactNode
}) => (
  <label className={styles.field}>
    <input
      type="checkbox"
      checked={isChecked}
      disabled={!useIsOnline()}
      ref={(input) => {
        // HTML has no attribute for this.
        if (input) input.indeterminate = isPartlyChecked
      }}
      aria-label={accessibleLabel}
      onChange={(event) => onChange(event.target.checked)}
    />
    {children}
  </label>
)
