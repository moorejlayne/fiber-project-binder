import type { DatabaseEnum } from './databaseEnum'

export const WifShed = {
  rising: 'rising',
  sinking: 'sinking',
} as const satisfies DatabaseEnum<'wif_shed'>

export type WifShed = keyof typeof WifShed
