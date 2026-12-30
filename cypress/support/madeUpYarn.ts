import { Fiber } from '../../src/enums/fiber'
import { YarnOrigin } from '../../src/enums/yarnOrigin'
import type { LibraryYarn } from '../../src/features/yarn-library/api/libraryQueries'
import type { ProjectYarn } from '../../src/features/projects/api/yarns/yarnQueries'
import { pickYarnFields } from '../../src/features/yarn-library/yarn/yarnFields'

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

/** A library yarn in the Yarn Options of a project. */
export const makeProjectYarn = (
  yarn: LibraryYarn,
  sortKey: string,
  fields: Partial<ProjectYarn> = {},
): ProjectYarn => ({
  ...pickYarnFields(yarn),
  id: `project-${yarn.id}`,
  library_yarn_id: yarn.id,
  in_stash: false,
  library_yarn: pickYarnFields(yarn),
  option: { sort_key: sortKey },
  final_design: null,
  swatches: [],
  ...fields,
})
