import type { ReactNode } from 'react'
import { Card } from '../../../../components/card/Card'
import { NumberField, TextField } from '../../../../components/field/Field'
import { FieldTable } from '../../../../components/field/FieldTable'
import { Section } from '../../../../components/section/Section'
import type { Project } from '../../api/projectQueries'
import { useDyeingDetails } from '../../api/dyeing/dyeingSaving'
import { useWeavingDetails } from '../../api/projectSaving'
import { useSpinningDetails } from '../../api/spinning/spinningSaving'
import styles from './Finishing.module.css'

const measurements = [
  { name: 'Length', beforeColumn: 'pre_length_in', afterColumn: 'post_length_in' },
  { name: 'Width', beforeColumn: 'pre_width_in', afterColumn: 'post_width_in' },
] as const

/** How a project was finished, with anything else about that after it. */
const Finishing = ({
  title = 'Wet finishing process',
  placeholder = 'Describe the washing, pressing and drying…',
  process,
  onChange,
  children,
}: {
  title?: string
  placeholder?: string
  process: string
  onChange: (process: string) => void
  children?: ReactNode
}) => (
  <Section title="Finishing">
    <Section title={title} level={3}>
      <div className={styles.process}>
        <Card element="div">
          <TextField
            label={title}
            isLabelHidden
            multiline="scrolls"
            scrollingLineCount={3}
            placeholder={placeholder}
            value={process}
            onChange={onChange}
          />
        </Card>
      </div>
    </Section>
    {children}
  </Section>
)

export const SpinningFinishing = ({ project }: { project: Project }) => {
  const { details, change } = useSpinningDetails(project)
  return (
    <Finishing
      process={details.wet_finishing}
      onChange={(process) => change({ wet_finishing: process })}
    />
  )
}

export const DyeingFinishing = ({ project }: { project: Project }) => {
  const { details, change } = useDyeingDetails(project)
  return (
    <Finishing
      title="Rinsing and fixing"
      placeholder="Describe the rinsing, any heat to fix the dye, and the drying…"
      process={details.wet_finishing}
      onChange={(process) => change({ wet_finishing: process })}
    />
  )
}

/** With the size of the woven piece before and after. */
export const WeavingFinishing = ({ project }: { project: Project }) => {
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
    <Finishing
      process={details.wet_finishing}
      onChange={(process) => change({ wet_finishing: process })}
    >
      <Section title="Measurements" level={3}>
        <FieldTable
          columnTitles={['Pre-finish', 'Post-finish']}
          rows={measurements.map(({ name, beforeColumn, afterColumn }) => ({
            title: `${name} (in)`,
            fields: [
              measurementField(`Pre-finish ${name.toLowerCase()} (in)`, beforeColumn),
              measurementField(`Post-finish ${name.toLowerCase()} (in)`, afterColumn),
            ],
          }))}
        />
      </Section>
    </Finishing>
  )
}
