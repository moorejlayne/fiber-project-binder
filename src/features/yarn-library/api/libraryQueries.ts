import { queryOptions } from '@tanstack/react-query'
import { supabase } from '../../../services/supabase/client'

const libraryColumns =
  'id, origin, brand, line, color_name, color_number, hex, fiber, size, source_url, notes, hidden_at, project_yarns(project_id)'

/** Supabase never answers with more rows than this at once, and does not say that it left some out. */
const pageSize = 1000

const loadPage = async (firstRow: number, signal: AbortSignal) => {
  const { data } = await supabase
    .from('library_yarns')
    .select(libraryColumns)
    // A fixed order, so that no yarn is missed or repeated between pages.
    .order('id')
    .range(firstRow, firstRow + pageSize - 1)
    .abortSignal(signal)
    .throwOnError()
  return data
}

export type LibraryYarn = Awaited<ReturnType<typeof loadPage>>[number]

/** How many projects use a yarn. */
export const countProjects = (yarn: LibraryYarn) =>
  new Set(yarn.project_yarns.map(({ project_id }) => project_id)).size

// Reads numbers as numbers, so that "5 Red" comes before "10 Red".
const { compare } = new Intl.Collator(undefined, { numeric: true })

const compareYarns = (first: LibraryYarn, second: LibraryYarn) =>
  compare(first.brand, second.brand) ||
  compare(first.line, second.line) ||
  compare(first.color_name, second.color_name)

/** Every yarn in the library, by brand, line and name. Deleted catalog yarns have a hidden_at date. */
export const libraryQuery = queryOptions({
  queryKey: ['library-yarns'],
  queryFn: async ({ signal }) => {
    const yarns: LibraryYarn[] = []
    let page: LibraryYarn[]
    do {
      page = await loadPage(yarns.length, signal)
      yarns.push(...page)
    } while (page.length === pageSize)
    return yarns.sort(compareYarns)
  },
})
