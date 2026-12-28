import type { DatabaseEnum } from './databaseEnum'

export const YardageRole = {
  warp: 'warp',
  weft: 'weft',
  both: 'both',
} as const satisfies DatabaseEnum<'yardage_role'>

export type YardageRole = keyof typeof YardageRole
