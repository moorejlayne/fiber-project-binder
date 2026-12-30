import { Fiber } from '../../../../enums/fiber'
import { ProjectStatus } from '../../../../enums/projectStatus'
import { WeavingKind } from '../../../../enums/weavingKind'
import type { EditedListedProject } from '../../api/listedProjects'

export const ProjectSort = {
  manual: 'manual',
  date: 'date',
  favorite: 'favorite',
  fiber: 'fiber',
  status: 'status',
  shafts: 'shafts',
  holes: 'holes',
} as const
export type ProjectSort = keyof typeof ProjectSort

/** Some ways to sort fit only one kind of weaving. They are offered while the filter includes that kind. */
const sortKinds: Partial<Record<ProjectSort, WeavingKind>> = {
  [ProjectSort.shafts]: WeavingKind.multiShaft,
  [ProjectSort.holes]: WeavingKind.tablet,
}

export const isSortOffered = (sort: ProjectSort, filteredKinds: WeavingKind[]) => {
  const kind = sortKinds[sort]
  return kind === undefined || filteredKinds.includes(kind)
}

const statusOrder = Object.values(ProjectStatus)
const fiberOrder = Object.values(Fiber)

/** Lower goes first, and equal keeps the manual order. */
const getRank: Record<ProjectSort, (project: EditedListedProject) => number> = {
  [ProjectSort.manual]: () => 0,
  // Newest first, then the projects without a date.
  [ProjectSort.date]: ({ project_date: date }) => (date ? -Date.parse(date) : Infinity),
  [ProjectSort.favorite]: ({ favorite }) => (favorite ? 0 : 1),
  // In the order of the drop-down, then the projects without a fiber.
  [ProjectSort.fiber]: ({ fiber }) => (fiber ? fiberOrder.indexOf(fiber) : Infinity),
  [ProjectSort.status]: ({ status }) => statusOrder.indexOf(status),
  // Fewest first, then the projects without a number. Another kind of weaving can still hold a number
  // from before its kind was changed, which does not count.
  [ProjectSort.shafts]: ({ weaving_details: { kind, shafts } }) =>
    kind === WeavingKind.multiShaft ? (shafts ?? Infinity) : Infinity,
  [ProjectSort.holes]: ({ weaving_details: { kind, holes_per_tablet: holes } }) =>
    kind === WeavingKind.tablet ? (holes ?? Infinity) : Infinity,
}

/** Sorts projects that are already in their manual order. */
export const sortProjects = (projects: EditedListedProject[], sort: ProjectSort) =>
  projects.toSorted((first, second) => {
    const firstRank = getRank[sort](first)
    const secondRank = getRank[sort](second)
    // Not a subtraction, because Infinity minus itself is not a number.
    return firstRank === secondRank ? 0 : firstRank < secondRank ? -1 : 1
  })
