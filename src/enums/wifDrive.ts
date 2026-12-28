import type { DatabaseEnum } from './databaseEnum'

export const WifDrive = {
  treadled: 'treadled',
  liftplan: 'liftplan',
} as const satisfies DatabaseEnum<'wif_drive'>

export type WifDrive = keyof typeof WifDrive
