import { Fiber } from '../../../../enums/fiber'
import { ProjectStatus } from '../../../../enums/projectStatus'
import type { EditedListedProject } from '../../api/listedProjects'

export const ProjectSort = {
  manual: 'manual',
  date: 'date',
  favorite: 'favorite',
  fiber: 'fiber',
  status: 'status',
} as const
export type ProjectSort = keyof typeof ProjectSort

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
}

/** Sorts projects that are already in their manual order. */
export const sortProjects = (projects: EditedListedProject[], sort: ProjectSort) =>
  projects.toSorted((first, second) => {
    const firstRank = getRank[sort](first)
    const secondRank = getRank[sort](second)
    // Not a subtraction, because Infinity minus itself is not a number.
    return firstRank === secondRank ? 0 : firstRank < secondRank ? -1 : 1
  })
