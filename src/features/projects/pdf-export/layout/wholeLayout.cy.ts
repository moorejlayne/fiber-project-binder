import { makeNoteCard, makeWifCard } from '../../../../../cypress/support/madeUpProject'
import { CardSection } from '../../../../enums/cardSection'
import { ProjectType } from '../../../../enums/projectType'
import { type ContentBlock, getContentItems } from '../content/contentTree'
import { type BlockSize, PageFormat } from './pageFormats'
import { addBlock, blankLayout } from './pdfLayout'
import { getWholeLayout } from './wholeLayout'

const items = getContentItems({
  type: ProjectType.weaving,
  cards: [
    makeNoteCard('idea', CardSection.brainstorming, 'Try a darker weft'),
    makeWifCard('sketch', CardSection.brainstorming),
    makeWifCard('final', CardSection.finalWifs),
    makeNoteCard('log', CardSection.progress, 'Uneven tension'),
  ],
  palettes: [],
  yarns: [],
  yarnOptions: [],
  finalYarns: [],
  dyes: [],
  steps: [],
})
const neverCut = () => false

describe('The layout with everything', () => {
  it('is the default one, and then new pages with what that leaves out', () => {
    const { placements } = getWholeLayout(null, items, PageFormat.letter, neverCut)
    const lastDefaultPage = placements.finishing!.page
    expect(placements['wifDrawdown:final']!.page).to.be.at.most(lastDefaultPage)
    for (const id of ['card:idea', 'wifPreview:sketch', 'calculations', 'card:log'])
      expect(placements[id]!.page, id).to.be.greaterThan(lastDefaultPage)
  })

  it('shows one preview of a WIF, and none if its parts are there', () => {
    const { placements } = getWholeLayout(null, items, PageFormat.letter, neverCut)
    expect(placements).not.to.have.any.keys('wifDrawdown:sketch', 'wifPreview:final')
  })

  it('leaves a saved layout as it is, and adds the rest after it', () => {
    const savedLayout = addBlock(blankLayout, { columns: 2, rows: 3 }, 'card:log', {
      columns: 1,
      rows: 1,
    })
    const { placements } = getWholeLayout(savedLayout, items, PageFormat.a5, () => true)
    expect(placements['card:log']).to.deep.equal(savedLayout.placements['card:log'])
    for (const id of ['metadata', 'wifPreview:final', 'finishing'])
      expect(placements[id]!.page, id).to.be.greaterThan(0)
  })

  it('enlarges a block until its text fits, or fills the page', () => {
    const isCut = ({ id }: ContentBlock, { rows }: BlockSize) =>
      id === 'card:idea' ? rows < 2 : id === 'card:log'
    const { placements } = getWholeLayout(null, items, PageFormat.letter, isCut)
    expect(placements['card:idea']).to.include({ columns: 3, rows: 2 })
    expect(placements['card:log']).to.include({ columns: 3, rows: 4 })
  })
})
