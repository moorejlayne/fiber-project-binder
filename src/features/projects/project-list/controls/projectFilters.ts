import { Fiber } from '../../../../enums/fiber'
import { ProjectStatus } from '../../../../enums/projectStatus'
import { ProjectType } from '../../../../enums/projectType'
import { WeavingKind } from '../../../../enums/weavingKind'
import type { EditedListedProject } from '../../api/listedProjects'

/** Favorites are chosen among the statuses, although a project can be both. */
export const StatusFilter = { favorite: 'favorite', ...ProjectStatus } as const
export type StatusFilter = keyof typeof StatusFilter

export const ShaftRange = {
  upTo4: 'upTo4',
  from5To8: 'from5To8',
  from9To16: 'from9To16',
  from17: 'from17',
} as const
export type ShaftRange = keyof typeof ShaftRange

const shaftLimits: Record<ShaftRange, { min: number; max: number }> = {
  [ShaftRange.upTo4]: { min: 1, max: 4 },
  [ShaftRange.from5To8]: { min: 5, max: 8 },
  [ShaftRange.from9To16]: { min: 9, max: 16 },
  [ShaftRange.from17]: { min: 17, max: Infinity },
}

/** The choices of each filter. A filter without any lets every project through. */
export type ProjectFilters = {
  status: StatusFilter[]
  shafts: ShaftRange[]
  fiber: Fiber[]
  type: ProjectType[]
}

/** A project has to match every filter, and one choice of a filter is enough to match it. */
export const matchesFilters = (project: EditedListedProject, filters: ProjectFilters) =>
  matchesOne(
    filters.status,
    (status) => project.status === status || (status === StatusFilter.favorite && project.favorite),
  ) &&
  matchesOne(filters.shafts, (range) => {
    const shafts = getShafts(project)
    return shafts !== null && shafts >= shaftLimits[range].min && shafts <= shaftLimits[range].max
  }) &&
  matchesOne(filters.fiber, (fiber) => project.fiber === fiber) &&
  matchesOne(filters.type, (type) => project.type === type)

const matchesOne = <Choice>(choices: Choice[], matches: (choice: Choice) => boolean) =>
  choices.length === 0 || choices.some(matches)

/** Other kinds of weaving can still hold a number of shafts from before the kind was changed. */
const getShafts = ({ type, weaving_details: details }: EditedListedProject) =>
  type === ProjectType.weaving && details.kind === WeavingKind.multiShaft ? details.shafts : null
