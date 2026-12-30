import { NumberField, SelectField } from '../../../../../components/field/Field'
import { YardageRole } from '../../../../../enums/yardageRole'
import type { Project } from '../../../api/projectQueries'
import { useWeavingDetails } from '../../../api/projectSaving'
import { useFinalDesignAutosave } from '../../../api/yarns/yarnMutations'
import type { ProjectYarn } from '../../../api/yarns/yarnQueries'
import { yardageRoleLabels } from '../../../projectLabels'
import { describeMissing, formatYards } from '../../calculations/describeCalculations'
import {
  type Calculation,
  calculateWeaving,
  fillInPairs,
  getYarnYards,
} from '../../calculations/weavingCalculations'
import styles from './YarnYardage.module.css'

const describeYards = (
  allYards: Calculation,
  yarnThreads: number | null,
  allThreads: number | null,
) => {
  if (yarnThreads === null) return ''
  if (allYards.value === null || allThreads === null)
    return `${describeMissing(allYards.missingInputs)} in Calculations`
  return formatYards(getYarnYards(allYards.value, yarnThreads, allThreads))
}

/** How many ends or picks a yarn has, and the yards that takes, as its share of all the warp or weft. */
export const YarnYardage = ({ project, yarn }: { project: Project; yarn: ProjectYarn }) => {
  const { details } = useWeavingDetails(project)
  const { changes, change } = useFinalDesignAutosave(project.id, yarn.id)
  const { yardage_role: role, ends, picks } = { ...yarn.final_design!, ...changes }
  const { warpYards, weftYards } = calculateWeaving(details)
  const { total_ends, picks_per_project } = fillInPairs(details)

  return (
    <div className={styles.yardage}>
      <SelectField
        label="Used for"
        choiceLabels={yardageRoleLabels}
        value={role}
        onChange={(yardage_role) => change({ yardage_role })}
      />
      <div className={styles.threads}>
        {role !== YardageRole.weft && (
          <div>
            <NumberField
              label="Ends"
              min={1}
              max={999999}
              value={ends}
              onChange={(ends) => change({ ends })}
            />
            <div className={styles.yards}>{describeYards(warpYards, ends, total_ends)}</div>
          </div>
        )}
        {role !== YardageRole.warp && (
          <div>
            <NumberField
              label="Picks per project"
              min={1}
              max={999999}
              value={picks}
              onChange={(picks) => change({ picks })}
            />
            <div className={styles.yards}>{describeYards(weftYards, picks, picks_per_project)}</div>
          </div>
        )}
      </div>
    </div>
  )
}
