import { type ComponentProps, type ReactNode, useState } from 'react'
import { useIsOnline } from '../../services/connection/useIsOnline'
import styles from './Field.module.css'
import { fitToLines } from './fitToLines'
import { ScrollableTextArea } from './ScrollableTextArea'
import { WrappingTextArea } from './WrappingTextArea'

type FieldProperties = {
  label: string
  /** For a field whose meaning is clear without its label. Screen readers still read it. */
  isLabelHidden?: boolean
  /** Adds a mark to the label. A form cannot be submitted while the field is blank. */
  isRequired?: boolean
}

const Field = ({
  label,
  isLabelHidden = false,
  isRequired = false,
  isFilling = false,
  children,
}: FieldProperties & { isFilling?: boolean; children: ReactNode }) => (
  <label className={isFilling ? `${styles.field} ${styles.filling}` : styles.field}>
    <span className={isLabelHidden ? styles.hiddenLabel : styles.label}>
      {isRequired ? `${label} *` : label}
    </span>
    {children}
  </label>
)

/** An empty field looks different, so that its placeholder is not taken for an answer. */
const inputClassName = (isEmpty: boolean, extraClassName = '') =>
  [styles.input, extraClassName, isEmpty ? styles.empty : ''].filter(Boolean).join(' ')

/**
 * Text on one line, or on several with multiline:
 * - wraps: one line of text, which wraps rather than being cut off
 * - grows: the box gets taller with the text, up to four lines, and takes no more text after that
 * - fills: the box takes the height that is left in a window
 * - scrolls: the box is always scrollingLineCount lines tall, and shows the start of the text again when left
 *
 * Like every field here, it can only be read without a connection.
 */
export const TextField = ({
  label,
  isLabelHidden,
  isRequired,
  value,
  onChange,
  multiline,
  scrollingLineCount = 6,
  isFocusedAtFirst = false,
  placeholder,
  isStored = true,
}: FieldProperties & {
  value: string
  onChange: (value: string) => void
  multiline?: 'wraps' | 'grows' | 'scrolls' | 'fills'
  scrollingLineCount?: number
  /** For a field that someone just asked for, such as in a card they added. */
  isFocusedAtFirst?: boolean
  placeholder?: string
  /** False for text that is never saved, such as a search, which also works without a connection. */
  isStored?: boolean
}) => {
  const isOnline = useIsOnline()
  const shared = {
    className: inputClassName(value === '', styles.text),
    value,
    placeholder,
    autoFocus: isFocusedAtFirst,
    required: isRequired,
    readOnly: isStored && !isOnline,
    onChange: (event: { target: { value: string } }) => onChange(event.target.value),
  }
  return (
    <Field
      label={label}
      isLabelHidden={isLabelHidden}
      isRequired={isRequired}
      isFilling={multiline === 'fills'}
    >
      {multiline === undefined && (
        <input
          type="text"
          {...shared}
          // Browsers take spaces for an answer. They add the title to their message.
          {...(isRequired && { pattern: '.*\\S.*', title: 'More than spaces' })}
        />
      )}
      {multiline === 'wraps' && <WrappingTextArea {...shared} onChange={onChange} />}
      {multiline === 'grows' && (
        <ScrollableTextArea
          rows={4}
          {...shared}
          className={`${shared.className} ${styles.growing}`}
          onChange={(event) => {
            const text = fitToLines(event.target, value, 4)
            if (text !== value) onChange(text)
          }}
        />
      )}
      {multiline === 'fills' && <ScrollableTextArea {...shared} />}
      {multiline === 'scrolls' && (
        <ScrollableTextArea rows={scrollingLineCount} {...shared} returnsToTop />
      )}
    </Field>
  )
}

/** A date as the database stores it, such as 2027-01-05, or null when there is none. */
export const DateField = ({
  value,
  onChange,
  ...fieldProperties
}: FieldProperties & { value: string | null; onChange: (value: string | null) => void }) => (
  <Field {...fieldProperties}>
    <input
      type="date"
      max="9999-12-31"
      readOnly={!useIsOnline()}
      className={inputClassName(value === null)}
      value={value ?? ''}
      onChange={(event) => onChange(event.target.value || null)}
    />
  </Field>
)

/**
 * A number, or null when empty. Text that is not an allowed number is marked and never passed on. On
 * leaving the field, the last allowed number comes back.
 */
export const NumberField = ({
  label,
  isLabelHidden,
  value,
  onChange,
  isCalculated = false,
  ...limits
}: FieldProperties & {
  value: number | null
  /** Shows that the app worked the number out. Typing another one replaces it. */
  isCalculated?: boolean
  onChange: (value: number | null) => void
} & Pick<ComponentProps<'input'>, 'min' | 'max' | 'step'>) => {
  const isOnline = useIsOnline()
  const [typedText, setTypedText] = useState<string>()
  return (
    <Field label={label} isLabelHidden={isLabelHidden}>
      <input
        type="number"
        className={inputClassName(
          value === null,
          isCalculated && typedText === undefined
            ? `${styles.number} ${styles.calculated}`
            : styles.number,
        )}
        {...limits}
        readOnly={!isOnline}
        value={typedText ?? value ?? ''}
        onChange={(event) => {
          const { value: text, validity } = event.target
          setTypedText(text)
          if (validity.valid) onChange(text === '' ? null : Number(text))
        }}
        onBlur={() => setTypedText(undefined)}
      />
    </Field>
  )
}

/** A choice from a fixed set. With emptyLabel, it can also be left unset, as null. */
export const SelectField = <Value extends string | null>({
  value,
  onChange,
  choiceLabels,
  emptyLabel,
  ...fieldProperties
}: FieldProperties & {
  value: Value
  onChange: (value: Value) => void
  /** The text for each choice, in the order to list them. */
  choiceLabels: Record<NonNullable<Value>, string>
  emptyLabel?: string
}) => (
  <Field {...fieldProperties}>
    <span className={styles.choice}>
      <select
        className={inputClassName(value === null)}
        required={fieldProperties.isRequired}
        disabled={!useIsOnline()}
        value={value ?? ''}
        onChange={(event) => onChange((event.target.value || null) as Value)}
      >
        {emptyLabel && <option value="">{emptyLabel}</option>}
        {Object.entries<string>(choiceLabels).map(([choice, choiceLabel]) => (
          <option key={choice} value={choice}>
            {choiceLabel}
          </option>
        ))}
      </select>
      {Object.values<string>(choiceLabels).map((choiceLabel) => (
        <span key={choiceLabel} className={styles.choiceWidth} aria-hidden="true">
          {choiceLabel}
        </span>
      ))}
    </span>
  </Field>
)
