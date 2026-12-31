import { useId, useState } from 'react'
import { Button } from '../../../../components/button/Button'
import { ChipGroup } from '../../../../components/chips/ChipGroup'
import { ProjectStatus } from '../../../../enums/projectStatus'
import { ProjectType } from '../../../../enums/projectType'
import type { WeavingKind } from '../../../../enums/weavingKind'
import { toggleChoice } from '../../../../services/storage/useStoredChoices'
import {
  fiberLabels,
  projectStatusLabels,
  projectTypeLabels,
  weavingKindLabels,
} from '../../projectLabels'
import { StatusFilter } from './projectFilters'
import styles from './ProjectListControls.module.css'
import { isSortOffered, ProjectSort } from './projectSorting'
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
  [ProjectSort.shafts]: 'Shafts',
  [ProjectSort.holes]: 'Holes',
}

const offeredSortLabels = (filteredKinds: WeavingKind[]) =>
  Object.fromEntries(
    Object.values(ProjectSort)
      .filter((sort) => isSortOffered(sort, filteredKinds))
      .map((sort) => [sort, sortLabels[sort]]),
  ) as Partial<Record<ProjectSort, string>>

/** Filters the project list, and sorts each type of project in it. On phones, the filters start hidden. */
export const ProjectListControls = ({
  choices: { sort, setSort, filters, setFilters },
  hasSeveralTypes,
}: {
  choices: ProjectListChoices
  /** Without several types, there is nothing to filter by type. */
  hasSeveralTypes: boolean
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const filtersId = useId()
  const filterCount = Object.values(filters).flat().length

  return (
    <div className={styles.controls}>
      <div className={styles.toggle}>
        <Button aria-expanded={isOpen} aria-controls={filtersId} onClick={() => setIsOpen(!isOpen)}>
          Filters{filterCount > 0 && ` (${filterCount})`}{' '}
          <span aria-hidden="true">{isOpen ? '▴' : '▾'}</span>
        </Button>
      </div>
      <div
        id={filtersId}
        className={isOpen ? styles.filters : `${styles.filters} ${styles.closed}`}
      >
        <ChipGroup
          label="Status"
          choiceLabels={statusFilterLabels}
          dotColors={statusFilterColors}
          pressedChoices={filters.status}
          onPress={(status) => setFilters({ status: toggleChoice(filters.status, status) })}
        />
        <ChipGroup
          label="Weaving type"
          choiceLabels={weavingKindLabels}
          pressedChoices={filters.weavingKind}
          onPress={(kind) => setFilters({ weavingKind: toggleChoice(filters.weavingKind, kind) })}
        />
        <ChipGroup
          label="Fiber"
          choiceLabels={fiberLabels}
          pressedChoices={filters.fiber}
          onPress={(fiber) => setFilters({ fiber: toggleChoice(filters.fiber, fiber) })}
        />
        {hasSeveralTypes && (
          <ChipGroup
            label="Project type"
            choiceLabels={projectTypeLabels}
            dotColors={projectTypeColors}
            pressedChoices={filters.type}
            onPress={(type) => setFilters({ type: toggleChoice(filters.type, type) })}
          />
        )}
      </div>
      <div className={styles.clear}>
        {/* Always there, so that the projects do not move when a filter is chosen. */}
        <Button
          variant="tertiary"
          disabled={filterCount === 0}
          onClick={() => setFilters({ status: [], weavingKind: [], fiber: [], type: [] })}
        >
          Clear filters
        </Button>
      </div>
      <div className={styles.sort}>
        <ChipGroup
          label="Sort by"
          choiceLabels={offeredSortLabels(filters.weavingKind)}
          pressedChoices={[sort]}
          onPress={setSort}
        />
      </div>
    </div>
  )
}
