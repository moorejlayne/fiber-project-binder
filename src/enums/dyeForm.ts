import type { DatabaseEnum } from './databaseEnum'

/** How a dye is applied. */
export const DyeForm = {
  dry: 'dry',
  mixed: 'mixed',
} as const satisfies DatabaseEnum<'dye_form'>

export type DyeForm = keyof typeof DyeForm
