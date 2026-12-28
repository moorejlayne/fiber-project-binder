import type { DatabaseEnum } from './databaseEnum'

export const CardSection = {
  brainstormNotes: 'brainstormNotes',
  sketches: 'sketches',
  finalNotes: 'finalNotes',
  finalMockups: 'finalMockups',
  finalWifs: 'finalWifs',
  progressNotes: 'progressNotes',
  progressImages: 'progressImages',
  completedNotes: 'completedNotes',
  completedImages: 'completedImages',
} as const satisfies DatabaseEnum<'card_section'>

export type CardSection = keyof typeof CardSection
