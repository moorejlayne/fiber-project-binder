import { Button } from '../../../../components/button/Button'
import { ChipGroup } from '../../../../components/chips/ChipGroup'
import { ProjectStatus } from '../../../../enums/projectStatus'
import { ProjectType } from '../../../../enums/projectType'
import { WeavingKind } from '../../../../enums/weavingKind'
import {
  fiberLabels,
  projectStatusLabels,
  projectTypeLabels,
  weavingKindLabels,
} from '../../projectLabels'
import { HoleRange, ShaftRange, StatusFilter } from './projectFilters'
import styles from './ProjectListControls.module.css'
import { ProjectSort } from './projectSorting'
import type { ProjectListChoices } from './useProjectListChoices'

const statusFilterLabels: Record<StatusFilter, string> = {
  [StatusFilter.favorite]: 'Favorites',
  ...projectStatusLabels,
}

const statusFilterColors: Record<StatusFilter, string> = {
  [StatusFilter.favorite]: 'var(--color-favorite)',
  [ProjectStatus.planning]: 'var(--color-status-planning)',
  [ProjectStatus.inProgress]: 'var(--color-status-in-progress)',
  [ProjectStatus.completed]: 'var(--color-status-completed)',
}

const shaftRangeLabels: Record<ShaftRange, string> = {
  [ShaftRange.upTo4]: 'Up to 4',
  [ShaftRange.from5To8]: '5–8',
  [ShaftRange.from9To16]: '9–16',
  [ShaftRange.from17]: '17+',
}

const holeRangeLabels: Record<HoleRange, string> = {
  [HoleRange.exactly2]: '2',
  [HoleRange.exactly3]: '3',
  [HoleRange.exactly4]: '4',
  [HoleRange.from5To6]: '5–6',
  [HoleRange.from7]: '7+',
}

const projectTypeColors: Record<ProjectType, string> = {
  [ProjectType.weaving]: 'var(--color-type-weaving)',
  [ProjectType.spinning]: 'var(--color-type-spinning)',
  [ProjectType.dyeing]: 'var(--color-type-dyeing)',
}

const sortLabels: Record<ProjectSort, string> = {
  [ProjectSort.manual]: 'Manual',
  [ProjectSort.date]: 'Date',
  [ProjectSort.favorite]: 'Favorites',
  [ProjectSort.fiber]: 'Fiber',
  [ProjectSort.status]: 'Status',
}

const toggle = <Choice,>(choices: Choice[], choice: Choice) =>
  choices.includes(choice) ? choices.filter((other) => other !== choice) : [...choices, choice]

/** Filters the project list, and sorts each type of project in it. */
export const ProjectListControls = ({
  choices: { sort, setSort, filters, setFilters },
  hasSeveralTypes,
}: {
  choices: ProjectListChoices
  /** Without several types, there is nothing to filter by type. */
  hasSeveralTypes: boolean
}) => (
  <div className={styles.controls}>
    <ChipGroup
      label="Status"
      choiceLabels={statusFilterLabels}
      dotColors={statusFilterColors}
      pressedChoices={filters.status}
      onPress={(status) => setFilters({ status: toggle(filters.status, status) })}
    />
    <ChipGroup
      label="Weaving type"
      choiceLabels={weavingKindLabels}
      pressedChoices={filters.weavingKind}
      onPress={(kind) => {
        const weavingKind = toggle(filters.weavingKind, kind)
        setFilters({
          weavingKind,
          // A filter that is no longer shown must not come back later without being noticed.
          ...(!weavingKind.includes(WeavingKind.multiShaft) && { shafts: [] }),
          ...(!weavingKind.includes(WeavingKind.tablet) && { holes: [] }),
        })
      }}
    />
    {filters.weavingKind.includes(WeavingKind.multiShaft) && (
      <ChipGroup
        label="Shafts"
        choiceLabels={shaftRangeLabels}
        pressedChoices={filters.shafts}
        onPress={(range) => setFilters({ shafts: toggle(filters.shafts, range) })}
      />
    )}
    {filters.weavingKind.includes(WeavingKind.tablet) && (
      <ChipGroup
        label="Holes"
        choiceLabels={holeRangeLabels}
        pressedChoices={filters.holes}
        onPress={(range) => setFilters({ holes: toggle(filters.holes, range) })}
      />
    )}
    <ChipGroup
      label="Fiber"
      choiceLabels={fiberLabels}
      pressedChoices={filters.fiber}
      onPress={(fiber) => setFilters({ fiber: toggle(filters.fiber, fiber) })}
    />
    {hasSeveralTypes && (
      <ChipGroup
        label="Project type"
        choiceLabels={projectTypeLabels}
        dotColors={projectTypeColors}
        pressedChoices={filters.type}
        onPress={(type) => setFilters({ type: toggle(filters.type, type) })}
      />
    )}
    {/* Always there, so that the projects do not move when a filter is chosen. */}
    <Button
      variant="tertiary"
      disabled={Object.values(filters).every((choices) => choices.length === 0)}
      onClick={() =>
        setFilters({ status: [], weavingKind: [], shafts: [], holes: [], fiber: [], type: [] })
      }
    >
      Clear filters
    </Button>
    <div className={styles.sort}>
      <ChipGroup
        label="Sort by"
        choiceLabels={sortLabels}
        pressedChoices={[sort]}
        onPress={setSort}
      />
    </div>
  </div>
)
