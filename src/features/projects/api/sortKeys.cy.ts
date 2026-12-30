import { compareSortKeys, getMovedSortKey } from './sortKeys'

const makeItems = (...sortKeys: string[]) =>
  sortKeys.map((sortKey, index) => ({ id: `item-${index}`, sort_key: sortKey }))

describe('Sort keys', () => {
  it('compare by character code, as the database does', () => {
    const sortKeys = makeItems('b', 'a0', 'Zz', 'a0V')
      .sort(compareSortKeys)
      .map((item) => item.sort_key)
    expect(sortKeys).to.deep.equal(['Zz', 'a0', 'a0V', 'b'])
  })

  it('move an item to the start, the middle and the end', () => {
    const items = makeItems('a0', 'a1', 'a2')
    expect(getMovedSortKey(items, 2, 0)).to.equal('Zz')
    expect(getMovedSortKey(items, 2, 1)).to.equal('a0V')
    expect(getMovedSortKey(items, 0, 2)).to.equal('a3')
  })

  it('move an item past others that share a sort key', () => {
    expect(getMovedSortKey(makeItems('a0', 'a0', 'a1', 'a2'), 3, 1)).to.equal('a0V')
  })

  it('move an item next to the shown one, without taking the place of a hidden one', () => {
    const [first, second, third, fourth, fifth] = makeItems('a0', 'a1', 'a2', 'a3', 'a4')
    const allItems = [first!, second!, third!, fourth!, fifth!]
    // Halfway between the shown a0 and a2 is a1, which the hidden second item has.
    expect(getMovedSortKey([first!, third!, fifth!], 2, 1, allItems)).to.equal('a0V')
    // Before the first shown item, but after the hidden ones before that.
    expect(getMovedSortKey([third!, fifth!], 1, 0, allItems)).to.equal('a1V')
  })
})
