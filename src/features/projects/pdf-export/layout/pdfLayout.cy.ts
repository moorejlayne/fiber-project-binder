import { BlockKind, PageFormat, pageSizes, startingSizes } from './pageFormats'
import {
  addBlock,
  adjustBlock,
  blankLayout,
  deletePage,
  type PdfLayout,
  placeBlock,
  type Placement,
  readLayout,
  removeBlock,
  rotateBlock,
} from './pdfLayout'

const letter = pageSizes[PageFormat.letter]
const a5Page = pageSizes[PageFormat.a5]

const at = (page: number, column: number, row: number, columns = 1, rows = 1): Placement => ({
  page,
  column,
  row,
  columns,
  rows,
})
const makeLayout = (placements: Record<string, Placement>, pageCount = 1): PdfLayout => ({
  placements,
  pageCount,
})
const cell = { columns: 1, rows: 1 }

describe('Starting sizes', () => {
  it('fit their page', () => {
    for (const format of Object.values(PageFormat))
      for (const kind of Object.values(BlockKind)) {
        const { columns, rows } = startingSizes[format][kind]
        expect(columns).to.be.within(1, pageSizes[format].columns)
        expect(rows).to.be.within(1, pageSizes[format].rows)
      }
  })
})

describe('Adding a block', () => {
  it('uses the next free place after the last block, not a gap before it', () => {
    const first = addBlock(blankLayout, letter, 'one', cell)
    expect(first.placements.one).to.deep.equal(at(0, 0, 0))
    const withGap = makeLayout({ two: at(0, 1, 1) })
    expect(addBlock(withGap, letter, 'three', cell).placements.three).to.deep.equal(at(0, 2, 1))
    expect(
      addBlock(withGap, letter, 'wide', { columns: 2, rows: 2 }).placements.wide,
    ).to.deep.equal(at(0, 0, 2, 2, 2))
  })

  it('uses the next page if there is one, and otherwise adds it', () => {
    const fullPage = { columns: 3, rows: 4 }
    const added = addBlock(makeLayout({ one: at(0, 0, 0) }), letter, 'all', fullPage)
    expect(added.placements.all).to.deep.equal(at(1, 0, 0, 3, 4))
    expect(added.pageCount).to.equal(2)
    const existing = addBlock(makeLayout({ one: at(0, 0, 0) }, 3), letter, 'all', fullPage)
    expect(existing.placements.all?.page).to.equal(1)
    expect(existing.pageCount).to.equal(3)
  })

  it('can start a page, without skipping a blank one', () => {
    const options = { startsPage: true }
    expect(addBlock(blankLayout, letter, 'one', cell, options).placements.one?.page).to.equal(0)
    const second = addBlock(makeLayout({ one: at(0, 0, 0) }), letter, 'two', cell, options)
    expect(second.placements.two).to.deep.equal(at(1, 0, 0))
  })
})

describe('Removing', () => {
  it('a block takes its page with it only if nothing else is there', () => {
    const layout = makeLayout({ one: at(0, 0, 0), two: at(1, 0, 0), three: at(1, 1, 0) }, 2)
    expect(removeBlock(layout, 'three').pageCount).to.equal(2)
    expect(removeBlock(layout, 'one')).to.deep.equal(
      makeLayout({ two: at(0, 0, 0), three: at(0, 1, 0) }),
    )
    expect(removeBlock(layout, 'other')).to.equal(layout)
    expect(removeBlock(makeLayout({ one: at(0, 0, 0) }), 'one')).to.deep.equal(blankLayout)
  })

  it('a page removes what is on it and moves later pages up', () => {
    const layout = makeLayout({ one: at(0, 0, 0), two: at(1, 0, 0), three: at(2, 0, 0) }, 3)
    expect(deletePage(layout, 1)).to.deep.equal(
      makeLayout({ one: at(0, 0, 0), three: at(1, 0, 0) }, 2),
    )
  })
})

describe('Placing a block', () => {
  const size = { columns: 2, rows: 3 }

  it('shrinks it to the free space', () => {
    const layout = makeLayout({ other: at(0, 2, 2) })
    expect(
      placeBlock(layout, letter, 'new', size, { page: 0, column: 1, row: 1 }).placements.new,
    ).to.deep.equal(at(0, 1, 1, 2, 1))
    expect(
      placeBlock(layout, letter, 'new', size, { page: 0, column: 2, row: 3 }).placements.new,
    ).to.deep.equal(at(0, 2, 3))
  })

  it('may overlap its old place, but no other block', () => {
    const layout = makeLayout({ one: at(0, 0, 0, 2, 3), other: at(0, 2, 2) })
    const moved = placeBlock(layout, letter, 'one', size, { page: 0, column: 0, row: 1 })
    expect(moved.placements.one).to.deep.equal(at(0, 0, 1, 2, 3))
    for (const place of [
      { page: 0, column: 2, row: 2 },
      { page: 0, column: 0, row: 0 },
    ])
      expect(placeBlock(layout, letter, 'one', size, place)).to.equal(layout)
  })
})

describe('Adjusting a block', () => {
  const layout = makeLayout({ one: at(0, 0, 0), two: at(0, 1, 0), far: at(1, 0, 0) }, 3)
  const adjust = (
    ...change: [field: 'page' | 'column' | 'row' | 'columns' | 'rows', step: 1 | -1]
  ) => adjustBlock(layout, letter, 'one', ...change)?.placements.one

  it('moves it past others to the next free place', () => {
    expect(adjust('column', 1)).to.deep.equal(at(0, 2, 0))
    expect(adjust('page', 1)).to.deep.equal(at(2, 0, 0))
    expect(adjust('row', 1)).to.deep.equal(at(0, 0, 1))
    expect(adjust('row', -1)).to.equal(undefined)
  })

  it('resizes it only into free space', () => {
    expect(adjust('columns', 1)).to.equal(undefined)
    expect(adjust('columns', -1)).to.equal(undefined)
    expect(adjust('rows', 1)).to.deep.equal(at(0, 0, 0, 1, 2))
  })

  it('rotates it if there is room', () => {
    const wide = makeLayout({ one: at(0, 0, 0, 2, 1) })
    const rotated = rotateBlock(wide, letter, 'one')
    expect(rotated?.placements.one).to.deep.equal({ ...at(0, 0, 0, 1, 2), isRotated: true })
    expect(rotateBlock(rotated!, letter, 'one')?.placements.one?.isRotated).to.equal(false)
    expect(rotateBlock(makeLayout({ one: at(0, 0, 0, 1, 3) }), a5Page, 'one')).to.equal(null)
  })
})

describe('Reading a saved layout', () => {
  const hasContent = (blockId: string) => blockId !== 'deleted'

  it('gives back what was saved', () => {
    const layout = makeLayout({ one: { ...at(0, 0, 0), isRotated: true }, two: at(1, 1, 1) }, 2)
    expect(readLayout(JSON.parse(JSON.stringify(layout)), letter, hasContent)).to.deep.equal(layout)
  })

  it('starts blank', () => {
    expect(readLayout(undefined, letter, hasContent)).to.deep.equal(blankLayout)
    expect(readLayout({ pageCount: 0 }, letter, hasContent)).to.deep.equal(blankLayout)
  })

  it('leaves out what is gone or cannot be', () => {
    const saved = {
      pageCount: 1,
      placements: {
        deleted: at(0, 2, 2),
        one: at(0, 0, 0),
        overlapping: at(0, 0, 0),
        outside: at(0, 2, 0, 2, 1),
        onNoPage: at(1, 0, 0),
        broken: { page: 'x' },
        empty: null,
      },
    }
    expect(readLayout(saved, letter, hasContent)).to.deep.equal(makeLayout({ one: at(0, 0, 0) }))
  })
})
