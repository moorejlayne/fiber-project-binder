import { generateKeyBetween } from 'fractional-indexing'

type Sortable = { id: string; sort_key: string }

/** Compares as the database does: by character code, not by the rules of a language. */
export const compareSortKeys = (first: Sortable, second: Sortable) =>
  first.sort_key === second.sort_key ? 0 : first.sort_key < second.sort_key ? -1 : 1

/** The sort key for an item added after all the others, which can be in any order. */
export const getNextSortKey = (items: Sortable[]) =>
  generateKeyBetween(items.toSorted(compareSortKeys).at(-1)?.sort_key ?? null, null)

/**
 * The sort key that moves an item to another place among the shown items, which are in their order.
 *
 * Items that a filter hides still have their places, so allItems has to include those. The moved item
 * goes right after the shown item before it, or right before the first shown one.
 */
export const getMovedSortKey = (
  shownItems: Sortable[],
  oldIndex: number,
  newIndex: number,
  allItems = shownItems,
) => {
  const movedItem = shownItems[oldIndex]
  const otherShownItems = shownItems.toSpliced(oldIndex, 1)
  const otherSortKeys = allItems
    .filter((item) => item.id !== movedItem?.id)
    .toSorted(compareSortKeys)
    .map((item) => item.sort_key)
  const previousSortKey = otherShownItems[newIndex - 1]?.sort_key
  // Items added on two devices at once can share a sort key, and nothing fits between those.
  if (previousSortKey !== undefined)
    return generateKeyBetween(
      previousSortKey,
      otherSortKeys.find((sortKey) => sortKey > previousSortKey) ?? null,
    )
  const nextSortKey = otherShownItems[0]?.sort_key ?? null
  return generateKeyBetween(
    otherSortKeys.findLast((sortKey) => nextSortKey !== null && sortKey < nextSortKey) ?? null,
    nextSortKey,
  )
}
