import { Fiber } from '../../../../enums/fiber'
import { ProjectType } from '../../../../enums/projectType'
import { WeavingKind } from '../../../../enums/weavingKind'
import { useStoredChoices } from '../../../../services/storage/useStoredChoices'
import { type ProjectFilters, StatusFilter } from './projectFilters'
import { isSortOffered, ProjectSort } from './projectSorting'

/**
 * How the project list is sorted and filtered. The sort order is kept between visits. Filters last only
 * until the tab closes, because a forgotten one would make projects look missing.
 */
export const useProjectListChoices = () => {
  const [[storedSort = ProjectSort.manual], setSort] = useStoredChoices(
    localStorage,
    'projectList.sort',
    ProjectSort,
  )
  const [status, setStatus] = useStoredChoices(
    sessionStorage,
    'projectList.filter.status',
    StatusFilter,
  )
  const [weavingKind, setWeavingKind] = useStoredChoices(
    sessionStorage,
    'projectList.filter.weavingKind',
    WeavingKind,
  )
  const [fiber, setFiber] = useStoredChoices(sessionStorage, 'projectList.filter.fiber', Fiber)
  const [type, setType] = useStoredChoices(sessionStorage, 'projectList.filter.type', ProjectType)

  return {
    // Manual while the stored choice is not offered, such as shafts without the multi-shaft filter.
    sort: isSortOffered(storedSort, weavingKind) ? storedSort : ProjectSort.manual,
    setSort: (newSort: ProjectSort) => setSort([newSort]),
    filters: { status, weavingKind, fiber, type } satisfies ProjectFilters,
    setFilters: (changed: Partial<ProjectFilters>) => {
      if (changed.status) setStatus(changed.status)
      if (changed.weavingKind) setWeavingKind(changed.weavingKind)
      if (changed.fiber) setFiber(changed.fiber)
      if (changed.type) setType(changed.type)
    },
  }
}

export type ProjectListChoices = ReturnType<typeof useProjectListChoices>
