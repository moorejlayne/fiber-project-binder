import { Fiber } from '../../../../enums/fiber'
import { ProjectStatus } from '../../../../enums/projectStatus'
import { ProjectType } from '../../../../enums/projectType'
import type { WeavingKind } from '../../../../enums/weavingKind'
import type { EditedListedProject } from '../../api/listedProjects'

/** Favorites are chosen among the statuses, although a project can be both. */
export const StatusFilter = { favorite: 'favorite', ...ProjectStatus } as const
export type StatusFilter = keyof typeof StatusFilter

/** The choices of each filter. A filter without any lets every project through. */
export type ProjectFilters = {
  status: StatusFilter[]
  weavingKind: WeavingKind[]
  fiber: Fiber[]
  type: ProjectType[]
}

/** A project has to match every filter, and one choice of a filter is enough to match it. */
export const matchesFilters = (project: EditedListedProject, filters: ProjectFilters) =>
  matchesOne(
    filters.status,
    (status) => project.status === status || (status === StatusFilter.favorite && project.favorite),
  ) &&
  matchesOne(
    filters.weavingKind,
    (kind) => project.type === ProjectType.weaving && project.weaving_details.kind === kind,
  ) &&
  matchesOne(filters.fiber, (fiber) => project.fiber === fiber) &&
  matchesOne(filters.type, (type) => project.type === type)

const matchesOne = <Choice>(choices: Choice[], matches: (choice: Choice) => boolean) =>
  choices.length === 0 || choices.some(matches)
