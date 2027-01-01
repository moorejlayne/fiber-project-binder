import type { DatabaseEnum } from './databaseEnum'

/** What a fiber is made of, which decides the dyes and mordants that work on it. */
export const FiberClass = {
  cellulose: 'cellulose',
  animal: 'animal',
  blend: 'blend',
  other: 'other',
} as const satisfies DatabaseEnum<'fiber_class'>

export type FiberClass = keyof typeof FiberClass
