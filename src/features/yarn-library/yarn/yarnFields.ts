import type { LibraryYarn } from '../api/libraryQueries'

/** What describes a yarn, both in the library and in a project. */
export type YarnFields = Pick<
  LibraryYarn,
  'brand' | 'line' | 'color_name' | 'color_number' | 'hex' | 'fiber' | 'size'
>

export const blankYarnFields: YarnFields = {
  brand: '',
  line: '',
  color_name: '',
  color_number: '',
  hex: '#C7BFAE',
  fiber: null,
  size: '',
}

/** Leaves out everything else that a record has. */
export const pickYarnFields = (yarn: YarnFields): YarnFields => ({
  brand: yarn.brand,
  line: yarn.line,
  color_name: yarn.color_name,
  color_number: yarn.color_number,
  hex: yarn.hex,
  fiber: yarn.fiber,
  size: yarn.size,
})

/** Whether a yarn differs from the library yarn it came from. */
export const isEdited = (yarn: YarnFields, original: YarnFields) =>
  (Object.entries(pickYarnFields(original)) as [keyof YarnFields, string | null][]).some(
    ([field, value]) => yarn[field] !== value,
  )
