import type { DatabaseEnum } from './databaseEnum'

export const ProjectType = {
  weaving: 'weaving',
  spinning: 'spinning',
  dyeing: 'dyeing',
} as const satisfies DatabaseEnum<'project_type'>

export type ProjectType = keyof typeof ProjectType
