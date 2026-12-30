import {
  liftplanWif,
  makeSection,
  makeWif,
  redAndBlue,
  twillWif,
} from '../../../cypress/support/madeUpWif'
import { WifDrive } from '../../enums/wifDrive'
import { WifShed } from '../../enums/wifShed'
import { getDrawdown, getRisingTieUp } from './drawdown'
import { type Draft, parseWif, readWifFile } from './parseWif'

const red = [255, 0, 0]
const blue = [0, 0, 255]

const parse = (text: string): Draft => {
  const draft = parseWif(text)
  if (!draft) throw new Error('No draft was found.')
  return draft
}

/** The cloth as text: a row per pick, with X where the warp is on top. End 1 is first. */
const draw = (draft: Draft) => {
  const isWarpOnTop = getDrawdown(draft)
  return draft.treadling.map((_treadles, pickIndex) =>
    draft.threading
      .map((_shafts, endIndex) => (isWarpOnTop(endIndex, pickIndex) ? 'X' : '.'))
      .join(''),
  )
}

describe('parseWif', () => {
  it('reads a treadled draft', () => {
    const draft = parse(twillWif)
    expect(draft).to.deep.equal({
      ends: 4,
      picks: 3,
      shafts: 3,
      treadles: 2,
      shed: WifShed.rising,
      drive: WifDrive.treadled,
      threading: [[1], [2], [3], [2]],
      tieUp: [[1, 2], [3]],
      treadling: [[1], [2], [1, 2]],
      warpColors: [red, red, red, red],
      weftColors: [blue, blue, blue],
      warnings: [],
    })
    // The last pick presses both treadles, which lifts every shaft.
    expect(draw(draft)).to.deep.equal(['XX.X', '..X.', 'XXXX'])
  })

  it('reads a liftplan, leaving out the treadles it states', () => {
    const draft = parse(liftplanWif)
    expect(draft).to.include({ drive: WifDrive.liftplan, treadles: 0, shafts: 2 })
    expect(draft.tieUp).to.deep.equal([])
    expect(draft.warnings).to.deep.equal([])
    expect(draw(draft)).to.deep.equal(['X.', '.X'])
  })

  it('prefers the treadling when a file has a liftplan too, unless its tie-up is missing', () => {
    const liftplan = makeSection('LIFTPLAN', [3, 3, 3])
    expect(parse(`${twillWif}\n${liftplan}`).drive).to.equal(WifDrive.treadled)
    const withoutTieUp = makeWif(
      makeSection('THREADING', [1, 2]),
      makeSection('TREADLING', [1, 2]),
      makeSection('LIFTPLAN', [2, 1]),
    )
    expect(draw(parse(withoutTieUp))).to.deep.equal(['.X', 'X.'])
  })

  it('turns the cloth over for a sinking shed', () => {
    const draft = parse(twillWif.replace('Rising Shed=true', 'Rising Shed=false'))
    expect(draft.shed).to.equal(WifShed.sinking)
    expect(draw(draft)).to.deep.equal(['..X.', 'XX.X', '....'])
    expect(getRisingTieUp(draft)).to.deep.equal([[3], [1, 2]])
    expect(getRisingTieUp(parse(twillWif))).to.deep.equal([[1, 2], [3]])
  })

  it('reads several shafts for one end, and threads on no shaft', () => {
    const draft = parse(
      makeWif(
        makeSection('THREADING', ['1,2', 0, 2]),
        makeSection('TIEUP', [1]),
        makeSection('TREADLING', [1, '']),
      ),
    )
    expect(draft.threading).to.deep.equal([[1, 2], [], [2]])
    expect(draw(draft)[0]).to.equal('X..')
  })

  it('accepts other line endings, letter case, spaces and comments', () => {
    const text = twillWif
      .replace('[THREADING]', '; a comment\n[Threading]')
      .replace('Threads=4', ' THREADS = 4 ')
      .replaceAll('\n', '\r\n')
    expect(parse(text)).to.deep.equal(parse(twillWif))
  })

  it('takes the color of a thread first, then the usual one, whatever the range', () => {
    const colors = makeSection('WARP COLORS', [2, '', 9])
    const draft = parse(`${twillWif}\n${colors}`)
    expect(draft.warpColors).to.deep.equal([blue, red, red, red])

    const wideRange = redAndBlue.replace('0,255', '100,1100').replace('255,0,0', '600,100,1100')
    expect(parse(twillWif.replace(redAndBlue, wideRange)).warpColors[0]).to.deep.equal([
      128, 0, 255,
    ])
    const noRange = twillWif.replace('Range=0,255', '')
    expect(parse(noRange).warpColors[0]).to.deep.equal(red)
  })

  it('draws what it can, and lists what is missing', () => {
    const threadingOnly = parse(makeWif(makeSection('THREADING', [1, 2])))
    expect(threadingOnly).to.include({ ends: 2, picks: 0, shafts: 2, drive: null, shed: null })
    expect(threadingOnly.warpColors[0]).to.deep.equal([255, 255, 255])
    expect(threadingOnly.warnings.join(' '))
      .to.contain('no treadling or liftplan')
      .and.contain('drawn as rising')
      .and.contain('warp colors are missing')

    const treadlingOnly = parse(`stray line\n${makeWif(makeSection('TREADLING', [1, 2]))}\nodd`)
    expect(treadlingOnly.weftColors[0]).to.deep.equal([0, 0, 0])
    expect(treadlingOnly.warnings.join(' '))
      .to.contain('no threading')
      .and.contain('no tie-up')
      .and.contain('weft colors are missing')
      .and.contain('2 lines could not be read')
    const oneLine = parse(`${twillWif}\nodd`)
    expect(oneLine.warnings).to.deep.equal(['1 line could not be read.'])
    const brokenColor = parse(twillWif.replace('2=0,0,255', '2=blue'))
    expect(brokenColor.warnings).to.deep.equal([
      'Some weft colors are missing, and are drawn in black.',
    ])
  })

  it('counts what the file uses when it states less', () => {
    const draft = parse(twillWif.replace('Shafts=3', 'Shafts=2').replace('Threads=4', 'Threads=1'))
    expect(draft).to.include({ shafts: 3, ends: 4 })
  })

  it('limits the size of a damaged file', () => {
    const draft = parse(
      `${twillWif.replace('Threads=4', 'Threads=999999999')}\n[TREADLING]\n1=999999999`,
    )
    expect(draft).to.include({ ends: 10_000, treadles: 1_000 })
    expect(draft.treadling[0]).to.deep.equal([])
    expect(draft.warnings.join(' ')).to.contain('more than 10000 ends')
  })

  it('finds no draft in other text', () => {
    expect(parseWif('')).to.equal(null)
    expect(parseWif('Buy more cotton = soon')).to.equal(null)
    expect(parseWif(makeWif('[NOTES]\n1=Nothing here'))).to.equal(null)
  })
})

describe('readWifFile', () => {
  it('reads UTF-8, and the Windows character set of older programs', () => {
    cy.wrap(readWifFile(new Blob(['Title=Käte']))).should('equal', 'Title=Käte')
    const windowsText = Uint8Array.from('Title=K\u00e4te', (character) => character.charCodeAt(0))
    cy.wrap(readWifFile(new Blob([windowsText]))).should('equal', 'Title=Käte')
  })
})
