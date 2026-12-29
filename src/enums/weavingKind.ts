import type { DatabaseEnum } from './databaseEnum'

export const WeavingKind = {
  multiShaft: 'multiShaft',
  inkle: 'inkle',
  tablet: 'tablet',
  tapestry: 'tapestry',
} as const satisfies DatabaseEnum<'weaving_kind'>

export type WeavingKind = keyof typeof WeavingKind
