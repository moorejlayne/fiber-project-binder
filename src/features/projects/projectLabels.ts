import { ProjectStatus } from '../../enums/projectStatus'
import { ProjectType } from '../../enums/projectType'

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

export const titleOrPlaceholder = (title: string) => title || 'Untitled project'
