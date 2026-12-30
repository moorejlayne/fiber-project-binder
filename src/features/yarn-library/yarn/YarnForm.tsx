import type { ReactNode } from 'react'
import { ColorField } from '../../../components/field/ColorField'
import { SelectField, TextField } from '../../../components/field/Field'
import { fiberLabels } from '../../projects/projectLabels'
import type { YarnFields } from './yarnFields'
import styles from './YarnForm.module.css'

/** The fields that describe a yarn, one below the other. The button that submits it can be elsewhere. */
export const YarnForm = ({
  id,
  fields,
  onChange,
  onSubmit,
  areNameAndFiberRequired = false,
  children,
}: {
  /** For the form attribute of a button outside of it. */
  id: string
  fields: YarnFields
  onChange: (changed: Partial<YarnFields>) => void
  onSubmit: () => void
  areNameAndFiberRequired?: boolean
  /** More fields. */
  children?: ReactNode
}) => {
  const requiredMark = areNameAndFiberRequired ? ' *' : ''
  return (
    <form
      id={id}
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
    >
      <TextField
        label={`Name${requiredMark}`}
        value={fields.color_name}
        onChange={(color_name) => onChange({ color_name })}
      />
      <ColorField label="Color" value={fields.hex} onChange={(hex) => onChange({ hex })} />
      <SelectField
        label={`Fiber${requiredMark}`}
        value={fields.fiber}
        choiceLabels={fiberLabels}
        emptyLabel="Choose…"
        onChange={(fiber) => onChange({ fiber })}
      />
      <TextField
        label="Size"
        placeholder="Such as 8/2, DK or lace"
        value={fields.size}
        onChange={(size) => onChange({ size })}
      />
      <TextField label="Brand" value={fields.brand} onChange={(brand) => onChange({ brand })} />
      <TextField label="Line" value={fields.line} onChange={(line) => onChange({ line })} />
      <TextField
        label="Number"
        value={fields.color_number}
        onChange={(color_number) => onChange({ color_number })}
      />
      {children}
    </form>
  )
}
