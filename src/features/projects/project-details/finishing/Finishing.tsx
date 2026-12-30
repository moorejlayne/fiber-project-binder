import { Card } from '../../../../components/card/Card'
import { NumberField, TextField } from '../../../../components/field/Field'
import { Section } from '../../../../components/section/Section'
import type { Project } from '../../api/projectQueries'
import { useWeavingDetails } from '../../api/projectSaving'
import styles from './Finishing.module.css'

const measurements = [
  { name: 'Length', beforeColumn: 'pre_length_in', afterColumn: 'post_length_in' },
  { name: 'Width', beforeColumn: 'pre_width_in', afterColumn: 'post_width_in' },
] as const

/** How a woven piece was finished, and its size before and after. */
export const Finishing = ({ project }: { project: Project }) => {
  const { details, change } = useWeavingDetails(project)

  const measurementField = (
    label: string,
    column: (typeof measurements)[number]['beforeColumn' | 'afterColumn'],
  ) => (
    <NumberField
      label={label}
      isLabelHidden
      min={0}
      max={99999}
      step="any"
      value={details[column]}
      onChange={(inches) => change({ [column]: inches })}
    />
  )

  return (
    <Section title="Finishing">
      <Section title="Wet finishing process" isSubsection>
        <div className={styles.process}>
          <Card element="div">
            <TextField
              label="Wet finishing process"
              isLabelHidden
              multiline="scrolls"
              scrollingLineCount={3}
              placeholder="Describe the washing, pressing and drying…"
              value={details.wet_finishing}
              onChange={(process) => change({ wet_finishing: process })}
            />
          </Card>
        </div>
      </Section>
      <Section title="Measurements" isSubsection>
        <table className={styles.measurements}>
          <thead>
            <tr>
              <td />
              <th scope="col">Pre-finish</th>
              <th scope="col">Post-finish</th>
            </tr>
          </thead>
          <tbody>
            {measurements.map(({ name, beforeColumn, afterColumn }) => (
              <tr key={name}>
                <th scope="row">{name} (in)</th>
                <td>{measurementField(`Pre-finish ${name.toLowerCase()} (in)`, beforeColumn)}</td>
                <td>{measurementField(`Post-finish ${name.toLowerCase()} (in)`, afterColumn)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>
    </Section>
  )
}
