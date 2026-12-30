import { Fiber } from '../../enums/fiber'
import { ProjectStatus } from '../../enums/projectStatus'
import { ProjectType } from '../../enums/projectType'
import { YardageRole } from '../../enums/yardageRole'
import { WeavingKind } from '../../enums/weavingKind'

export const projectTypeLabels: Record<ProjectType, string> = {
  [ProjectType.weaving]: 'Weaving',
  [ProjectType.spinning]: 'Spinning',
  [ProjectType.dyeing]: 'Dyeing',
}

export const projectStatusLabels: Record<ProjectStatus, string> = {
  [ProjectStatus.planning]: 'Planning',
  [ProjectStatus.inProgress]: 'In progress',
  [ProjectStatus.completed]: 'Completed',
}

export const fiberLabels: Record<Fiber, string> = {
  [Fiber.cotton]: 'Cotton',
  [Fiber.tencelBamboo]: 'Tencel/Bamboo',
  [Fiber.wool]: 'Wool',
  [Fiber.silk]: 'Silk',
  [Fiber.linen]: 'Linen',
  [Fiber.mixed]: 'Mixed',
  [Fiber.other]: 'Other',
}

export const weavingKindLabels: Record<WeavingKind, string> = {
  [WeavingKind.multiShaft]: 'Multi-shaft',
  [WeavingKind.inkle]: 'Inkle',
  [WeavingKind.tablet]: 'Tablet',
  [WeavingKind.tapestry]: 'Tapestry',
}

export const yardageRoleLabels: Record<YardageRole, string> = {
  [YardageRole.warp]: 'Warp',
  [YardageRole.weft]: 'Weft',
  [YardageRole.both]: 'Both',
}

/** A stored date, such as 2027-01-05, the way the person's language writes it. */
export const formatProjectDate = (date: string) =>
  // Without a time, the date would be read as UTC, which can be the day before.
  new Date(`${date}T00:00`).toLocaleDateString(undefined, { dateStyle: 'medium' })

export const titleOrPlaceholder = (title: string) => title || 'Untitled project'

/** A number with its unit, such as "8 shafts", or null if there is no number. */
export const formatCount = (count: number | null, unit: string) =>
  count === null ? null : `${count} ${unit}${count === 1 ? '' : 's'}`
