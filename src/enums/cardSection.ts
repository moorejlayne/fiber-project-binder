import type { DatabaseEnum } from './databaseEnum'

export const CardSection = {
  brainstorming: 'brainstorming',
  finalNotes: 'finalNotes',
  finalMockups: 'finalMockups',
  finalWifs: 'finalWifs',
  planning: 'planning',
  progress: 'progress',
  completed: 'completed',
} as const satisfies DatabaseEnum<'card_section'>

export type CardSection = keyof typeof CardSection
