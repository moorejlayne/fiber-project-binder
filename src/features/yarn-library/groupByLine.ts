import type { CandidateYarn } from './import/readCandidates'

/** Groups things that each have a yarn by its brand and line, in the order they come. */
export const groupByLine = <Item>(items: Item[], getYarn: (item: Item) => CandidateYarn) => {
  const groups = new Map<string, { brand: string; line: string; items: Item[] }>()
  for (const item of items) {
    const { brand, line } = getYarn(item)
    const key = JSON.stringify([brand, line])
    const group = groups.get(key) ?? { brand, line, items: [] }
    group.items.push(item)
    groups.set(key, group)
  }
  return [...groups.entries()].map(([key, group]) => ({ key, ...group }))
}
