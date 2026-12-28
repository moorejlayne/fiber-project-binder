import type { DatabaseEnum } from './databaseEnum'

export const CardKind = {
  note: 'note',
  image: 'image',
  wif: 'wif',
} as const satisfies DatabaseEnum<'card_kind'>

export type CardKind = keyof typeof CardKind
