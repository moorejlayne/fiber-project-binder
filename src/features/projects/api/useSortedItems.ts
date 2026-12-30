import { useMemo } from 'react'
import { useUnsavedChanges } from '../../../services/autosave/useAutosave'
import { compareSortKeys } from './sortKeys'

/** Items in their order, including moves that are not saved yet. */
export const useSortedItems = <Item extends { id: string; sort_key: string }>(
  items: Item[],
  /** The autosave key that holds an item's sort_key. */
  getSaveKey: (item: Item) => string,
) => {
  const unsavedChanges = useUnsavedChanges<{ sort_key: string }>(items.map(getSaveKey))
  return useMemo(
    () =>
      items
        .map((item, index) => ({
          ...item,
          sort_key: unsavedChanges[index]?.sort_key ?? item.sort_key,
        }))
        .sort(compareSortKeys),
    [items, unsavedChanges],
  )
}
