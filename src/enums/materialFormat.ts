import type { DatabaseEnum } from './databaseEnum'

/** What is dyed. */
export const MaterialFormat = {
  fiber: 'fiber',
  yarn: 'yarn',
  fabric: 'fabric',
} as const satisfies DatabaseEnum<'material_format'>

export type MaterialFormat = keyof typeof MaterialFormat
