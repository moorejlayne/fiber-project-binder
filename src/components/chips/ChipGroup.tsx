import { useId } from 'react'
import { Button } from '../button/Button'
import styles from './ChipGroup.module.css'

/** A labeled row of small buttons that stay pressed, to pick from a fixed set. */
export const ChipGroup = <Choice extends string>({
  label,
  choiceLabels,
  dotColors,
  pressedChoices,
  onPress,
}: {
  label: string
  /** The text for each choice, in the order to show them. A choice without one is not shown. */
  choiceLabels: Partial<Record<Choice, string>>
  /** Shows a dot before each choice, in the color it has elsewhere. */
  dotColors?: Record<Choice, string>
  pressedChoices: Choice[]
  onPress: (choice: Choice) => void
}) => {
  const labelId = useId()
  return (
    <div role="group" aria-labelledby={labelId} className={styles.group}>
      <span id={labelId} className={styles.label}>
        {label}
      </span>
      {(Object.keys(choiceLabels) as Choice[]).map((choice) => (
        <Button
          key={choice}
          variant="chip"
          aria-pressed={pressedChoices.includes(choice)}
          onClick={() => onPress(choice)}
        >
          {dotColors && <span className={styles.dot} style={{ background: dotColors[choice] }} />}
          {choiceLabels[choice]}
        </Button>
      ))}
    </div>
  )
}
