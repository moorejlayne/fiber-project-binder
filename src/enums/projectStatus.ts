import type { DatabaseEnum } from './databaseEnum'

export const ProjectStatus = {
  planning: 'planning',
  inProgress: 'inProgress',
  completed: 'completed',
} as const satisfies DatabaseEnum<'project_status'>

export type ProjectStatus = keyof typeof ProjectStatus
