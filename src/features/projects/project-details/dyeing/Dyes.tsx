import { ColorField } from '../../../../components/field/ColorField'
import { NumberField, SelectField, TextField } from '../../../../components/field/Field'
import { DyeForm } from '../../../../enums/dyeForm'
import { type Dye, useDyeingDetails } from '../../api/dyeing/dyeingSaving'
import { useItemAutosave } from '../../api/projectItems'
import type { Project } from '../../api/projectQueries'
import { dyeFormLabels } from '../../projectLabels'
import { describePercentage } from './describeDyes'
import { DyeingCards } from './DyeingCards'
import styles from './DyeingCards.module.css'

const blankDye = {
  name: '',
  brand: '',
  hex: null,
  amount_g: null,
  form: DyeForm.dry,
  liquid_ml: null,
  mixed_with: '',
}

/** Shown until a color is chosen. */
const noColor = '#FFFFFF'

/** The dyes of a project, with how much of each and how it is applied. */
export const Dyes = ({ project }: { project: Project }) => (
  <DyeingCards
    project={project}
    table="dyes"
    title="Dyes"
    noun="dye"
    blankItem={blankDye}
    renderContent={(dye, _index, isJustAdded) => (
      <DyeFields project={project} dye={dye} isJustAdded={isJustAdded} />
    )}
  />
)

const DyeFields = ({
  project,
  dye,
  isJustAdded,
}: {
  project: Project
  /** With its unsaved edits. */
  dye: Dye
  isJustAdded: boolean
}) => {
  const { change } = useItemAutosave(project.id, 'dyes', dye.id)
  const { details } = useDyeingDetails(project)
  const percentage = describePercentage(dye.amount_g, details.dry_weight_g)

  return (
    <div className={styles.fields}>
      <div className={styles.name}>
        <TextField
          label="Dye name"
          isLabelHidden
          isFocusedAtFirst={isJustAdded}
          placeholder="Dye name or number"
          value={dye.name}
          onChange={(name) => change({ name })}
        />
      </div>
      <TextField
        label="Brand"
        isLabelHidden
        placeholder="Brand"
        value={dye.brand}
        onChange={(brand) => change({ brand })}
      />
      <ColorField label="Color" value={dye.hex ?? noColor} onChange={(hex) => change({ hex })} />
      <NumberField
        label="Amount (g)"
        min={0}
        max={99999}
        step="any"
        value={dye.amount_g}
        onChange={(grams) => change({ amount_g: grams })}
      />
      {percentage && <div className={styles.calculated}>{percentage}</div>}
      <SelectField
        label="Applied"
        choiceLabels={dyeFormLabels}
        value={dye.form}
        onChange={(form) => change({ form })}
      />
      {dye.form === DyeForm.mixed && (
        <>
          <TextField
            label="Mixed with"
            placeholder="Such as water"
            value={dye.mixed_with}
            onChange={(mixedWith) => change({ mixed_with: mixedWith })}
          />
          <NumberField
            label="Liquid (ml)"
            min={0}
            max={999999}
            step="any"
            value={dye.liquid_ml}
            onChange={(milliliters) => change({ liquid_ml: milliliters })}
          />
        </>
      )}
    </div>
  )
}
