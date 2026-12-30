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

export const HoleRange = {
  exactly2: 'exactly2',
  exactly3: 'exactly3',
  exactly4: 'exactly4',
  from5To6: 'from5To6',
  from7: 'from7',
} as const
export type HoleRange = keyof typeof HoleRange

type Limits = { min: number; max: number }

const shaftLimits: Record<ShaftRange, Limits> = {
  [ShaftRange.upTo4]: { min: 1, max: 4 },
  [ShaftRange.from5To8]: { min: 5, max: 8 },
  [ShaftRange.from9To16]: { min: 9, max: 16 },
  [ShaftRange.from17]: { min: 17, max: Infinity },
}

const holeLimits: Record<HoleRange, Limits> = {
  [HoleRange.exactly2]: { min: 2, max: 2 },
  [HoleRange.exactly3]: { min: 3, max: 3 },
  [HoleRange.exactly4]: { min: 4, max: 4 },
  [HoleRange.from5To6]: { min: 5, max: 6 },
  [HoleRange.from7]: { min: 7, max: Infinity },
}

/** The choices of each filter. A filter without any lets every project through. */
export type ProjectFilters = {
  status: StatusFilter[]
  weavingKind: WeavingKind[]
  /** Narrows multi-shaft weaving, and only while that kind is chosen. */
  shafts: ShaftRange[]
  /** Narrows tablet weaving, and only while that kind is chosen. */
  holes: HoleRange[]
  fiber: Fiber[]
  type: ProjectType[]
}

/** A project has to match every filter, and one choice of a filter is enough to match it. */
export const matchesFilters = (project: EditedListedProject, filters: ProjectFilters) =>
  matchesOne(
    filters.status,
    (status) => project.status === status || (status === StatusFilter.favorite && project.favorite),
  ) &&
  matchesWeaving(project, filters) &&
  matchesOne(filters.fiber, (fiber) => project.fiber === fiber) &&
  matchesOne(filters.type, (type) => project.type === type)

const matchesOne = <Choice>(choices: Choice[], matches: (choice: Choice) => boolean) =>
  choices.length === 0 || choices.some(matches)

/**
 * Shafts and holes each narrow only their own kind of weaving. Otherwise choosing multi-shaft, tablet
 * and a number of shafts would leave out every tablet project.
 */
const matchesWeaving = (
  { type, weaving_details: details }: EditedListedProject,
  filters: ProjectFilters,
) => {
  if (filters.weavingKind.length === 0) return true
  if (type !== ProjectType.weaving || !filters.weavingKind.includes(details.kind)) return false
  if (details.kind === WeavingKind.multiShaft)
    return matchesOne(filters.shafts, (range) => isWithin(details.shafts, shaftLimits[range]))
  if (details.kind === WeavingKind.tablet)
    return matchesOne(filters.holes, (range) =>
      isWithin(details.holes_per_tablet, holeLimits[range]),
    )
  return true
}

const isWithin = (count: number | null, { min, max }: Limits) =>
  count !== null && count >= min && count <= max
