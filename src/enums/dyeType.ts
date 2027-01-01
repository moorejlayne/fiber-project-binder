import type { DatabaseEnum } from './databaseEnum'

export const DyeType = {
  natural: 'natural',
  acid: 'acid',
  reactive: 'reactive',
  other: 'other',
} as const satisfies DatabaseEnum<'dye_type'>

export type DyeType = keyof typeof DyeType
