import { Button } from '../../../../../components/button/Button'
import { NumberField, SelectField } from '../../../../../components/field/Field'
import { Popover } from '../../../../../components/popover/Popover'
import { YardageRole } from '../../../../../enums/yardageRole'
import type { Project } from '../../../api/projectQueries'
import { useWeavingDetails } from '../../../api/projectSaving'
import { useFinalDesignAutosave } from '../../../api/yarns/yarnMutations'
import type { ProjectYarn } from '../../../api/yarns/yarnQueries'
import { yardageRoleLabels } from '../../../projectLabels'
import { describeYarnYards } from '../../calculations/describeCalculations'
import {
  type Calculation,
  calculateWeaving,
  fillInPairs,
} from '../../calculations/weavingCalculations'
import styles from './YarnYardage.module.css'

/** The ends or picks of a yarn on one line, with their yards. The yards are a question mark while numbers are missing. */
const ThreadsField = ({
  className,
  label,
  threads,
  onChange,
  allYards,
  allThreads,
}: {
  /** Says which line it is on. */
  className: string | undefined
  label: string
  threads: number | null
  onChange: (threads: number | null) => void
  /** The yards of all the warp or weft, and how many ends or picks that is. */
  allYards: Calculation
  allThreads: number | null
}) => {
  const yards = describeYarnYards(allYards, threads, allThreads)
  const isMissingNumbers = threads !== null && (allYards.value === null || allThreads === null)
  return (
    <div className={`${styles.threads} ${className}`}>
      <NumberField label={label} min={1} max={999999} value={threads} onChange={onChange} />
      {isMissingNumbers ? (
        <Popover trigger={<Button variant="tertiary">? yd</Button>}>{yards}</Popover>
      ) : (
        <span>{yards}</span>
      )}
    </div>
  )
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
        isLabelHidden
        choiceLabels={yardageRoleLabels}
        value={role}
        onChange={(yardage_role) => change({ yardage_role })}
      />
      {role !== YardageRole.weft && (
        <ThreadsField
          className={styles.ends}
          label="Ends"
          threads={ends}
          onChange={(ends) => change({ ends })}
          allYards={warpYards}
          allThreads={total_ends}
        />
      )}
      {role !== YardageRole.warp && (
        <ThreadsField
          className={styles.picks}
          label="Picks/project"
          threads={picks}
          onChange={(picks) => change({ picks })}
          allYards={weftYards}
          allThreads={picks_per_project}
        />
      )}
    </div>
  )
}
