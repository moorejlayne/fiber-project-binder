import { Fiber } from '../../../../enums/fiber'
import { ProjectType } from '../../../../enums/projectType'
import { WeavingKind } from '../../../../enums/weavingKind'
import { useStoredChoices } from '../../../../services/storage/useStoredChoices'
import { HoleRange, type ProjectFilters, ShaftRange, StatusFilter } from './projectFilters'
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
  const [weavingKind, setWeavingKind] = useStoredChoices(
    sessionStorage,
    'projectList.filter.weavingKind',
    WeavingKind,
  )
  const [holes, setHoles] = useStoredChoices(sessionStorage, 'projectList.filter.holes', HoleRange)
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
    filters: { status, weavingKind, shafts, holes, fiber, type } satisfies ProjectFilters,
    setFilters: (changed: Partial<ProjectFilters>) => {
      if (changed.status) setStatus(changed.status)
      if (changed.weavingKind) setWeavingKind(changed.weavingKind)
      if (changed.holes) setHoles(changed.holes)
      if (changed.shafts) setShafts(changed.shafts)
      if (changed.fiber) setFiber(changed.fiber)
      if (changed.type) setType(changed.type)
    },
  }
}

export type ProjectListChoices = ReturnType<typeof useProjectListChoices>
