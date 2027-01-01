import { useId } from 'react'
import { Button } from '../button/Button'
import styles from './StepperField.module.css'

/** A small whole number, changed by one step at a time. */
export const StepperField = ({
  label,
  value,
  onDecrease,
  onIncrease,
}: {
  label: string
  value: number
  /** Undefined when the number cannot go lower. */
  onDecrease?: () => void
  /** Undefined when the number cannot go higher. */
  onIncrease?: () => void
}) => {
  const labelId = useId()
  const step = (description: string, sign: string, onClick?: () => void) => (
    <Button
      icon={
        <span className={styles.sign} aria-hidden="true">
          {sign}
        </span>
      }
      changesData
      disabled={!onClick}
      onClick={onClick}
    >
      {`${description} ${label.toLowerCase()}`}
    </Button>
  )
  return (
    <div role="group" aria-labelledby={labelId} className={styles.field}>
      <span id={labelId}>{label}</span>
      <span className={styles.steps}>
        {step('Decrease', '−', onDecrease)}
        <output className={styles.value}>{value}</output>
        {step('Increase', '+', onIncrease)}
      </span>
    </div>
  )
}
