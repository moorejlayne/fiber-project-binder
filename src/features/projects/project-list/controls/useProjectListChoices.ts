import { Fiber } from '../../../../enums/fiber'
import { ProjectType } from '../../../../enums/projectType'
import { useStoredChoices } from '../../../../services/storage/useStoredChoices'
import { type ProjectFilters, ShaftRange, StatusFilter } from './projectFilters'
import { ProjectSort } from './projectSorting'

/**
 * How the project list is sorted and filtered. The sort order is kept between visits. Filters last only
 * until the tab closes, because a forgotten one would make projects look missing.
 */
export const useProjectListChoices = () => {
  const [[sort = ProjectSort.manual], setSort] = useStoredChoices(
    localStorage,
    'projectList.sort',
    ProjectSort,
  )
  const [status, setStatus] = useStoredChoices(
    sessionStorage,
    'projectList.filter.status',
    StatusFilter,
  )
  const [shafts, setShafts] = useStoredChoices(
    sessionStorage,
    'projectList.filter.shafts',
    ShaftRange,
  )
  const [fiber, setFiber] = useStoredChoices(sessionStorage, 'projectList.filter.fiber', Fiber)
  const [type, setType] = useStoredChoices(sessionStorage, 'projectList.filter.type', ProjectType)

  return {
    sort,
    setSort: (newSort: ProjectSort) => setSort([newSort]),
    filters: { status, shafts, fiber, type } satisfies ProjectFilters,
    setFilters: (changed: Partial<ProjectFilters>) => {
      if (changed.status) setStatus(changed.status)
      if (changed.shafts) setShafts(changed.shafts)
      if (changed.fiber) setFiber(changed.fiber)
      if (changed.type) setType(changed.type)
    },
  }
}

export type ProjectListChoices = ReturnType<typeof useProjectListChoices>
