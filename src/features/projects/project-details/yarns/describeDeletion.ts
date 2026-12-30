import { isEdited } from '../../../yarn-library/yarn/yarnFields'
import type { ProjectYarn } from '../../api/yarns/yarnQueries'

/** What is lost when a project yarn is taken out of the last list that has it. */
export const describeDeletion = (yarn: ProjectYarn) => {
  const original = yarn.library_yarn
  if (!original)
    return 'It is only in this project and not in your Yarn Catalog, so this cannot be undone.'
  return isEdited(yarn, original)
    ? "This deletes only this project's copy, with your changes to it. The original stays in your Yarn Catalog."
    : "This deletes only this project's copy. The yarn stays in your Yarn Catalog."
}
