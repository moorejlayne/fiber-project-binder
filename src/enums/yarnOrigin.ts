import type { DatabaseEnum } from './databaseEnum'

export const YarnOrigin = {
  default: 'default',
  custom: 'custom',
} as const satisfies DatabaseEnum<'yarn_origin'>

export type YarnOrigin = keyof typeof YarnOrigin
