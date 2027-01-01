import { useId, useState } from 'react'
import { useIsOnline } from '../../services/connection/useIsOnline'
import styles from './Field.module.css'

const hexPattern = /^#[0-9a-f]{6}$/i

/**
 * A color, as #RRGGBB, picked or typed. Text that is not a color is marked and never passed on. On leaving
 * the field, the last color comes back.
 */
export const ColorField = ({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (hex: string) => void
}) => {
  const isOnline = useIsOnline()
  const textId = useId()
  const [typedText, setTypedText] = useState<string>()
  return (
    <div className={styles.field}>
      <label htmlFor={textId} className={styles.label}>
        {label}
      </label>
      <span className={styles.color}>
        <input
          type="color"
          aria-label={`Pick the ${label.toLowerCase()}`}
          disabled={!isOnline}
          // The browser only accepts lowercase here.
          value={value.toLowerCase()}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
        />
        <input
          id={textId}
          type="text"
          className={styles.input}
          readOnly={!isOnline}
          pattern="#[0-9a-fA-F]{6}"
          value={typedText ?? value}
          onChange={(event) => {
            const text = event.target.value.trim()
            setTypedText(text)
            if (hexPattern.test(text)) onChange(text.toUpperCase())
          }}
          onBlur={() => setTypedText(undefined)}
        />
      </span>
    </div>
  )
}
