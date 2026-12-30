import {
  importRequests,
  libraryRequests,
  mountApp,
  projectRequests,
} from '../../../cypress/support/mountApp'
import { makeYarn } from '../../../cypress/support/madeUpYarn'
import { Fiber } from '../../enums/fiber'
import { YarnOrigin } from '../../enums/yarnOrigin'
import type { LibraryYarn } from './api/libraryQueries'

const indigo = makeYarn('Indigo', { color_number: '12' })
const madder = makeYarn('Madder', { hex: '#A8443C' })
const heather = makeYarn('Heather', { brand: 'Other Mill', line: 'Shetland', fiber: Fiber.wool })

/** Answers like the database, one page at a time. */
const showLibrary = (...yarns: LibraryYarn[]) => {
  cy.intercept('GET', libraryRequests, (request) => {
    const offset = Number(request.query.offset)
    request.reply(yarns.slice(offset, offset + Number(request.query.limit)))
  }).as('load')
  mountApp('/yarn-library')
}

const lineButton = (title: string) => cy.contains('h4 button', title)

describe('Yarn catalog', () => {
  it('shows closed lines by brand, and the colors of a line once it is opened', () => {
    showLibrary(heather, madder, makeYarn('10 Red'), makeYarn('5 Red'), indigo)
    cy.contains('h2', 'Default catalog (5)')
    cy.get('h3').then((titles) => {
      expect([...titles].map((title) => title.textContent)).to.deep.equal([
        'Made Up Mill',
        'Other Mill',
      ])
    })
    cy.contains('Indigo').should('not.exist')
    lineButton('Cotton 8/2 (4)').should('have.attr', 'aria-expanded', 'false').click()
    cy.get('h4 + div li').then((cards) => {
      expect([...cards].map((card) => card.textContent)).to.deep.equal([
        '5 Red8/2 · Cotton',
        '10 Red8/2 · Cotton',
        'Indigo12 · 8/2 · Cotton',
        'Madder8/2 · Cotton',
      ])
    })
    cy.contains('Heather').should('not.exist')
  })

  it('starts with the brands used most, and ends with Euroflax and brands of only wool', () => {
    const brands: [string, Fiber][] = [
      ['A Wool Mill', Fiber.wool],
      ['Euroflax', Fiber.linen],
      ['Maurice Brassard', Fiber.cotton],
      ['Mixed Mill', Fiber.wool],
      ['Mixed Mill', Fiber.cotton],
      ['UKI Supreme', Fiber.cotton],
    ]
    showLibrary(
      ...brands.map(([brand, fiber], index) => makeYarn(`Color ${index}`, { brand, fiber })),
    )
    cy.get('h3').should((titles) => {
      expect([...titles].map((title) => title.textContent)).to.deep.equal([
        'Maurice Brassard',
        'UKI Supreme',
        'Mixed Mill',
        'A Wool Mill',
        'Euroflax',
      ])
    })
  })

  it('opens what a search finds, and closes it when the search is cleared', () => {
    showLibrary(indigo, madder, heather)
    cy.contains('label', 'Search').find('input').type('mill MADDER')
    cy.contains('li', 'Madder').should('be.visible')
    cy.contains('li', 'Indigo').should('not.exist')
    cy.contains('Shetland').should('not.exist')
    cy.contains('label', 'Search').find('input').clear()
    lineButton('Cotton 8/2 (2)').should('have.attr', 'aria-expanded', 'false')
    cy.contains('label', 'Search').find('input').type('12')
    cy.contains('li', 'Indigo').should('be.visible')
    cy.contains('label', 'Search').find('input').type('345')
    cy.contains('No yarns match.').should('be.visible')
  })

  it('filters by fiber', () => {
    showLibrary(indigo, heather)
    cy.contains('button', 'Wool').click()
    lineButton('Shetland (1)').should('be.visible')
    cy.contains('Cotton 8/2').should('not.exist')
    cy.contains('button', 'Wool').click()
    lineButton('Cotton 8/2 (1)').should('be.visible')
  })

  it('leaves out deleted colors', () => {
    showLibrary({ ...indigo, hidden_at: '2027-01-05T00:00:00Z' })
    cy.contains('The catalog is empty').should('be.visible')
  })

  it('loads a library larger than one answer can hold', () => {
    showLibrary(
      ...[...Array(1015).keys()].map((index) => makeYarn(`Color ${index}`, { id: String(index) })),
    )
    cy.contains('h2', 'Default catalog (1,015)').should('be.visible')
  })

  it('says when the yarns cannot be loaded', () => {
    cy.intercept('GET', libraryRequests, { statusCode: 500, body: {} })
    mountApp('/yarn-library')
    cy.contains('[role=alert]', 'could not be loaded', { timeout: 10_000 }).should('be.visible')
  })
})

describe('Importing yarns', () => {
  const toEntry = (yarn: LibraryYarn, fields: object = {}) => ({
    brand: yarn.brand,
    line: yarn.line,
    color_name: yarn.color_name,
    color_number: yarn.color_number,
    hex: yarn.hex,
    fiber: 'Cotton',
    size: yarn.size,
    is_complete_pull: true,
    ...fields,
  })

  const chooseFile = (contents: unknown) => {
    cy.contains('button', 'Import yarns').should('be.enabled')
    cy.get('input[type=file]').selectFile(
      { contents: Cypress.Buffer.from(JSON.stringify(contents)), fileName: 'colors.json' },
      { force: true },
    )
  }
  const checkbox = (label: string) => cy.contains('dialog li label', label).find('input')

  const weld = makeYarn('Weld', { hex: '#C9A227' })
  const slate = makeYarn('Slate', { hidden_at: '2027-01-05T00:00:00Z' })
  const stash = makeYarn('Stash', { origin: YarnOrigin.custom })

  it('sorts the changes, accepts only new colors at first, and imports what is checked', () => {
    showLibrary(indigo, madder, slate, stash, heather)
    chooseFile([
      toEntry(weld),
      toEntry(indigo, { hex: '#111111', fiber: '', notes: 'Measured again.' }),
      toEntry(slate),
    ])
    // Heather's line is not in the file, and a custom yarn is never part of an import.
    for (const title of ['Added (1)', 'Modified (1)', 'Removed (1)', 'Previously deleted (1)'])
      cy.contains('dialog h3', title).should('exist')
    checkbox('Weld').should('be.checked')
    checkbox('Madder').should('not.be.checked')
    checkbox('Slate').should('not.be.checked')
    checkbox('Indigo').should('not.be.checked')
    cy.contains('dialog li', 'Indigo')
      .should('contain', 'Color: #35496B → #111111')
      .and('contain', 'Notes: blank → Measured again.')
      .and('not.contain', 'Fiber')

    cy.intercept('POST', importRequests, { statusCode: 204, delay: 100 }).as('import')
    for (const label of ['Madder', 'Slate', 'Indigo']) checkbox(label).check()
    cy.contains('button', 'Import 4').click()
    cy.contains('button', 'Importing…').should('be.disabled')
    cy.get('dialog').trigger('cancel')
    cy.get('dialog').should('be.visible')
    cy.wait('@import')
      .its('request.body')
      .then(({ added, updated, removed }) => {
        expect(added).to.have.length(1)
        expect(added[0]).to.include({ color_name: 'Weld', fiber: Fiber.cotton })
        expect(updated).to.have.length(2)
        expect(updated[0]).to.include({ id: indigo.id, hex: '#111111', fiber: Fiber.cotton })
        expect(updated[1]).to.include({ id: slate.id })
        expect(removed).to.deep.equal([madder.id])
      })
    cy.get('dialog').should('not.exist')
    cy.contains('Imported 4 changes.').should('be.visible')
  })

  it('checks a whole line at once, and closes the lines of a long list', () => {
    showLibrary()
    chooseFile(
      [...Array(31).keys()].map((index) =>
        toEntry(makeYarn(`Color ${index}`), index === 0 ? { line: 'Cotton 5/2' } : {}),
      ),
    )
    cy.get('dialog li').should('not.exist')
    const wholeLine = () => cy.get('[aria-label="Added: all of Made Up Mill · Cotton 8/2"]')
    wholeLine().should('be.checked').uncheck()
    cy.contains('button', 'Import 1').should('be.enabled')
    lineButton('Cotton 8/2 (0 of 30)').click()
    checkbox('Color 7').check()
    wholeLine().should('have.prop', 'indeterminate', true).check()
    cy.contains('button', 'Import 31').should('be.enabled')
    wholeLine().uncheck()
    checkbox('Color 7').should('not.be.checked')
    cy.get('[aria-label="Added: all of Made Up Mill · Cotton 5/2"]').uncheck()
    cy.contains('button', 'Import 0').should('be.disabled')
    cy.contains('dialog button', 'Cancel').click()
    cy.get('dialog').should('not.exist')
  })

  it('keeps the review open when importing fails', () => {
    showLibrary()
    cy.intercept('POST', importRequests, { statusCode: 400, body: { message: 'Made-up failure' } })
    chooseFile([toEntry(weld)])
    cy.contains('button', 'Import 1').click()
    cy.contains('[role=alert]', 'Nothing was imported').should('be.visible')
    cy.contains('button', 'Import 1').should('be.enabled')
  })

  it('says when there is nothing to change, and when a file is wrong', () => {
    showLibrary(weld)
    chooseFile([toEntry(weld, { hex: '#c9a227' })])
    cy.contains('already has all of these colors').should('be.visible')
    chooseFile([toEntry(weld, { hex: '' })])
    cy.contains('[role=alert]', 'Nothing was imported. Color 1 has no hex.').should('be.visible')
    cy.contains('already has all').should('not.exist')
  })

  it('says when the library cannot be loaded for comparison', () => {
    showLibrary()
    cy.contains('The catalog is empty').should('be.visible')
    cy.intercept('GET', libraryRequests, { statusCode: 500, body: {} })
    chooseFile([toEntry(weld)])
    cy.contains('[role=alert]', 'Your library could not be loaded', { timeout: 10_000 })
  })

  it('reloads projects, whose yarns may have changed', () => {
    cy.intercept('GET', projectRequests, { body: [] }).as('projects')
    cy.intercept('GET', libraryRequests, { body: [] })
    cy.intercept('POST', importRequests, { statusCode: 204 })
    mountApp('/')
    cy.wait('@projects')
    cy.contains('a', 'Yarn library').click()
    chooseFile([toEntry(weld)])
    cy.contains('button', 'Import 1').click()
    cy.contains('Imported 1 change.').should('be.visible')
    cy.contains('a', 'Back to projects').click()
    cy.wait('@projects')
  })
})
