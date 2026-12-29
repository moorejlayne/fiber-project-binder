import { Fiber } from '../../enums/fiber'
import { ProjectStatus } from '../../enums/projectStatus'
import { ProjectType } from '../../enums/projectType'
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
  [Fiber.mixed]: 'Mixed',
  [Fiber.other]: 'Other',
}

export const weavingKindLabels: Record<WeavingKind, string> = {
  [WeavingKind.multiShaft]: 'Multi-shaft',
  [WeavingKind.inkle]: 'Inkle',
  [WeavingKind.tablet]: 'Tablet',
  [WeavingKind.tapestry]: 'Tapestry',
}

export const titleOrPlaceholder = (title: string) => title || 'Untitled project'
