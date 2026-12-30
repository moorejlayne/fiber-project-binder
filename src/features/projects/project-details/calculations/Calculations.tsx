import { FieldTable } from '../../../../components/field/FieldTable'
import { NumberField } from '../../../../components/field/Field'
import { Section } from '../../../../components/section/Section'
import { WeavingKind } from '../../../../enums/weavingKind'
import type { Project } from '../../api/projectQueries'
import { useWeavingDetails } from '../../api/projectSaving'
import { describeMissing, formatInches, formatYards, inputLabels } from './describeCalculations'
import styles from './Calculations.module.css'
import {
  type Calculation,
  type CalculationInput,
  calculateWeaving,
  changeInput,
  fillInPairs,
  inchesPerYard,
  isCalculated,
} from './weavingCalculations'

const wholeNumber = { min: 1, max: 999999 }
const perInch = { min: 0.01, max: 999, step: 'any' }
const inches = { min: 0, max: 99999, step: 'any' }
const loomSize = { min: 0.01, max: 99999, step: 'any' }
const percentage = { min: 0, max: 99, step: 'any' }

/** Hides the long tail of a calculated number, such as 26.666… */
const roundToHundredths = (value: number | null) =>
  value === null ? null : Math.round(value * 100) / 100

/** Works out the yarn to buy and the finished size, from numbers saved as they are typed. */
export const Calculations = ({ project }: { project: Project }) => {
  const { details, change } = useWeavingDetails(project)
  const filledDetails = fillInPairs(details)
  const results = calculateWeaving(details)

  const inputField = (
    input: CalculationInput,
    limits: { min: number; max: number; step?: string },
    { label = inputLabels[input], isLabelHidden = false } = {},
  ) => (
    <NumberField
      label={label}
      isLabelHidden={isLabelHidden}
      {...limits}
      value={
        isCalculated(details, input) ? roundToHundredths(filledDetails[input]) : details[input]
      }
      isCalculated={isCalculated(details, input)}
      onChange={(value) => change(changeInput(input, value))}
    />
  )

  const resultRow = (
    label: string,
    { value, missingInputs }: Calculation,
    format: (value: number) => string,
  ) => (
    <>
      <dt>{label}</dt>
      <dd>
        {value === null ? (
          <span className={styles.note}>{describeMissing(missingInputs)}</span>
        ) : (
          format(value)
        )}
      </dd>
    </>
  )

  return (
    <Section title="Calculations" isCollapsible>
      <div className={styles.inputs}>
        <div className={`${styles.column} ${styles.loom}`}>
          {inputField('ppi', perInch)}
          {inputField('length_on_loom_in', loomSize)}
          {inputField('picks_per_project', wholeNumber)}
          {inputField('sett_epi', perInch)}
          {inputField('width_on_loom_in', loomSize)}
          {inputField('total_ends', wholeNumber, {
            label:
              details.kind === WeavingKind.tablet
                ? 'Total ends (tablets × holes)'
                : inputLabels.total_ends,
          })}
        </div>
        <div className={styles.column}>
          {inputField('project_count', wholeNumber)}
          {inputField('fringe_per_project_in', inches)}
          {inputField('sampling_in', inches)}
          {inputField('loom_waste_in', inches)}
        </div>
        <FieldTable
          columnTitles={['Take-up (%)', 'Shrinkage (%)']}
          rows={[
            {
              title: 'Length',
              fields: [
                inputField('length_take_up_pct', percentage, { isLabelHidden: true }),
                inputField('length_shrinkage_pct', percentage, { isLabelHidden: true }),
              ],
            },
            {
              title: 'Width',
              fields: [
                inputField('width_take_up_pct', percentage, { isLabelHidden: true }),
                inputField('width_shrinkage_pct', percentage, { isLabelHidden: true }),
              ],
            },
          ]}
        />
      </div>
      <Section title="Results" level={3}>
        <dl className={styles.results}>
          {resultRow(
            'Total warp length',
            results.warpLengthInches,
            (value) => `${formatInches(value)} (${formatYards(value / inchesPerYard)})`,
          )}
          {resultRow('Warp yarn', results.warpYards, formatYards)}
          {resultRow('Weft yarn', results.weftYards, formatYards)}
          {resultRow('Total yarn', results.totalYards, formatYards)}
          {resultRow('Final length per project', results.finalLengthInches, formatInches)}
          {resultRow('Final width', results.finalWidthInches, formatInches)}
        </dl>
      </Section>
    </Section>
  )
}
