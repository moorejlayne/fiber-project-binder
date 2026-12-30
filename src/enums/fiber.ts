import type { DatabaseEnum } from './databaseEnum'

export const Fiber = {
  cotton: 'cotton',
  tencelBamboo: 'tencelBamboo',
  wool: 'wool',
  silk: 'silk',
  linen: 'linen',
  mixed: 'mixed',
  other: 'other',
} as const satisfies DatabaseEnum<'fiber'>

export type Fiber = keyof typeof Fiber
