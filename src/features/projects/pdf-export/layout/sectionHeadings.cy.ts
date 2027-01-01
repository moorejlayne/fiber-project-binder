import type { ContentBlock } from '../content/contentTree'
import { getSectionHeadings, isBelowHeading } from './sectionHeadings'
import { PageFormat, pageSizes } from './pageFormats'

describe('Headings of sections', () => {
  it('are above the first block of each section on a page, and share a row', () => {
    const makeBlock = (id: string, section?: string) => ({ id, section }) as ContentBlock
    const blocks = [
      makeBlock('details'),
      makeBlock('yarn', 'Final Design'),
      makeBlock('draft', 'Final Design'),
      makeBlock('photo', 'Progress Log'),
      makeBlock('elsewhere', 'Completed'),
    ]
    const at = (page: number, column: number, row: number) => ({
      page,
      column,
      row,
      columns: 1,
      rows: 1,
    })
    const layout = {
      pageCount: 2,
      placements: {
        details: at(0, 0, 0),
        yarn: at(0, 0, 2),
        draft: at(0, 0, 1),
        photo: at(0, 2, 1),
        elsewhere: at(1, 1, 3),
      },
    }
    const grid = pageSizes[PageFormat.letter]
    const headings = getSectionHeadings(layout, grid, blocks, 0)
    expect(headings).to.deep.equal([
      { label: 'Final Design', row: 1, column: 0, columns: 2 },
      { label: 'Progress Log', row: 1, column: 2, columns: 1 },
    ])
    expect(isBelowHeading(headings, { row: 1 })).to.equal(true)
    expect(isBelowHeading(headings, { row: 2 })).to.equal(false)
    expect(getSectionHeadings(layout, grid, blocks, 1)).to.deep.equal([
      { label: 'Completed', row: 3, column: 1, columns: 2 },
    ])
  })
})
