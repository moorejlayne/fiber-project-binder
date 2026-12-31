import type { ComponentProps } from 'react'
import styles from './WrappingTextArea.module.css'

/** One line of text that takes as many lines on the screen as it needs. It has no line breaks of its own. */
export const WrappingTextArea = ({
  className,
  value,
  placeholder,
  onChange,
  ...textAreaProperties
}: Omit<ComponentProps<'textarea'>, 'value' | 'onChange'> & {
  value: string
  onChange: (value: string) => void
}) => (
  // An invisible copy of the text sets the height, because not every browser can fit a box to its text.
  <span className={styles.frame} data-text={value || placeholder}>
    <textarea
      {...textAreaProperties}
      rows={1}
      className={`${className ?? ''} ${styles.box}`}
      value={value}
      placeholder={placeholder}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.preventDefault()
      }}
      // Pasted text can still have line breaks.
      onChange={(event) => onChange(event.target.value.replace(/\s*\n\s*/g, ' '))}
    />
  </span>
)
