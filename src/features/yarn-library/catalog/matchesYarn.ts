import type { Fiber } from '../../../enums/fiber'
import type { LibraryYarn } from '../api/libraryQueries'

/** Whether a yarn has every word that was searched for, and one of the chosen fibers if there are any. */
export const matchesYarn = (yarn: LibraryYarn, search: string, fibers: Fiber[]) => {
  const text = [yarn.brand, yarn.line, yarn.color_name, yarn.color_number].join(' ').toLowerCase()
  const words = search.toLowerCase().split(/\s+/)
  return (
    words.every((word) => text.includes(word)) &&
    (fibers.length === 0 || (yarn.fiber !== null && fibers.includes(yarn.fiber)))
  )
}
