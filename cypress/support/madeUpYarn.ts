import { Fiber } from '../../src/enums/fiber'
import { YarnOrigin } from '../../src/enums/yarnOrigin'
import type { LibraryYarn } from '../../src/features/yarn-library/api/libraryQueries'

/** A yarn as the database answers with it, for tests. */
export const makeYarn = (color_name: string, fields: Partial<LibraryYarn> = {}): LibraryYarn => ({
  id: `${color_name}-id`,
  origin: YarnOrigin.default,
  brand: 'Made Up Mill',
  line: 'Cotton 8/2',
  color_name,
  color_number: '',
  hex: '#35496B',
  fiber: Fiber.cotton,
  size: '8/2',
  source_url: null,
  notes: null,
  hidden_at: null,
  project_yarns: [],
  ...fields,
})
