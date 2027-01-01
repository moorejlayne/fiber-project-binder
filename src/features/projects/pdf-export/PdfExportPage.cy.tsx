import { twillWif } from '../../../../cypress/support/madeUpWif'
import {
  makeDye,
  makeImageCard,
  makeNoteCard,
  makeStep,
  makeWifCard,
  scarf,
} from '../../../../cypress/support/madeUpProject'
import { makeProjectYarn, makeYarn } from '../../../../cypress/support/madeUpYarn'
import {
  cardRequests,
  mountApp,
  paletteRequests,
  projectRequests,
  projectYarnRequests,
  storageRequests,
  wifRequests,
} from '../../../../cypress/support/mountApp'
import { CardSection } from '../../../enums/cardSection'
import { ProjectType } from '../../../enums/projectType'
import { YardageRole } from '../../../enums/yardageRole'
import type { Placement } from './layout/pdfLayout'

const cards = [
  makeNoteCard('idea', CardSection.brainstorming, '\nTry a twill\nwith a border'),
  makeImageCard('swatch', CardSection.brainstorming),
  makeWifCard('first-draft', CardSection.brainstorming, 0),
  makeNoteCard('blank', CardSection.finalNotes, ''),
  makeWifCard('final-draft', CardSection.finalWifs),
  { ...makeImageCard('loom', CardSection.progress), body: 'On the loom' },
  makeNoteCard('long', CardSection.progress, `A long thought.\n${'It goes on. '.repeat(50)}`),
  makeNoteCard('warping', CardSection.progress, 'Warped the loom'),
]
const indigo = makeProjectYarn(makeYarn('Indigo'), 'a0', {
  final_design: { sort_key: 'a0', yardage_role: YardageRole.warp, ends: 4, picks: null },
  swatches: [{ palette_id: 'autumn-id', sort_key: 'a0' }],
})
const unnamed = makeProjectYarn(makeYarn(''), 'a1')
const palettes = [
  { id: 'autumn-id', name: 'Autumn', sort_key: 'a0' },
  { id: 'nameless-id', name: '', sort_key: 'a1' },
]

const blank = { placements: {}, pageCount: 1 }
/** Opens the page, with blank layouts unless there are others. */
const openPage = (project: object = {}) => {
  cy.viewport(1200, 900)
  const savedProject = {
    ...scarf,
    pdf_export_layouts: { letter: blank, a5: blank },
    ...project,
  }
  cy.intercept('GET', projectRequests, { body: [savedProject] })
  cy.intercept('PATCH', projectRequests, (request) => {
    request.reply({ body: Object.assign(savedProject, request.body) })
  }).as('save')
  cy.intercept('GET', cardRequests, { body: cards })
  cy.intercept('GET', paletteRequests, { body: palettes })
  cy.intercept('GET', projectYarnRequests, { body: [indigo, unnamed] })
  cy.intercept('GET', wifRequests, { body: { wif_text: twillWif } })
  cy.intercept('POST', storageRequests, { statusCode: 400, body: {} })
  mountApp('/projects/scarf-id/pdf')
}

const page = (number: number) => cy.get(`section[aria-label="Page ${number}"]`)
const placed = (label: string) => cy.get(`section button[aria-label="${label}"]`)
const selected = () => cy.get('section[aria-label="Selected"]')
const step = (label: string) => selected().find(`button[aria-label="${label}"]`)
const at = (place: number, column: number, row: number, columns = 1, rows = 1): Placement => ({
  page: place,
  column,
  row,
  columns,
  rows,
})
const layoutOf = (placements: Record<string, Placement>, pageCount = 1) => ({
  pdf_export_layouts: { letter: { placements, pageCount }, a5: blank },
})
/** Waits until this is what was saved last. */
const expectSaved = (layouts: object, otherLayouts: object = { a5: blank }) =>
  cy.get('@save.all').should((saves) => {
    const requests = saves as unknown as { request: { body: object } }[]
    expect(requests.at(-1)?.request.body).to.deep.equal({
      pdf_export_layouts: { ...otherLayouts, ...layouts },
    })
  })

describe('Choosing what to print', () => {
  it('opens from the project, and goes back to it', () => {
    openPage()
    cy.contains('a', 'Back to project').click()
    cy.contains('a', 'Export PDF').click()
    cy.contains('h1', 'PDF of Twill scarf')
  })

  it('lists everything in the project, and saves what is checked', () => {
    openPage()
    for (const label of ['Project details', 'Try a twill', 'Image 1', 'Autumn', 'Unnamed palette'])
      cy.contains('label', label).should('be.visible')
    cy.contains('label', 'Blank note')
    cy.contains('label', 'On the loom')
    cy.contains('label', 'Unnamed yarn')
    cy.contains('label', 'Calculations')
    cy.contains('label', 'Finishing')
    cy.contains('label', 'Project details').click()
    cy.contains('label', 'Try a twill').click()
    page(1).should('contain', 'with a border')
    expectSaved({
      letter: {
        placements: { metadata: at(0, 0, 0, 3, 2), 'card:idea': at(0, 0, 2) },
        pageCount: 1,
      },
    })
    cy.contains('[role=status]', /^Saved$/)
    cy.contains('label', 'Try a twill').click()
    placed('Try a twill').should('not.exist')
  })

  it('has the dyes and steps of a dyeing project', () => {
    openPage({
      type: ProjectType.dyeing,
      pdf_export_layouts: {},
      dyes: [makeDye('sapphire-id', 'Sapphire'), makeDye('unnamed-id', '', 'a1')],
      dyeing_steps: [makeStep('soak-id', 'Soak'), makeStep('unnamed-id', '', 'a1')],
    })
    cy.contains('label', 'Calculations').should('not.exist')
    for (const label of ['Sapphire', 'Unnamed dye', '1. Soak', '2. Unnamed step', 'Finishing'])
      placed(label).should('exist')
  })

  it('has the planning and finishing of a spinning project', () => {
    openPage({ type: ProjectType.spinning, pdf_export_layouts: {} })
    cy.intercept('GET', cardRequests, {
      body: [makeNoteCard('goal', CardSection.planning, 'Enough for a hat')],
    })
    cy.contains('label', 'Calculations').should('not.exist')
    for (const label of ['Project details', 'Enough for a hat', 'Finishing'])
      placed(label).should('exist')
    page(1).contains('h3', 'Planning').should('be.visible')
  })

  it('adds the parts of a draft one by one, and starts a page for the Final Design', () => {
    openPage()
    cy.get('[role=group][aria-label="first-draft.wif"]')
      .should('contain', 'Liftplan')
      .and('not.contain', 'Tie-up')
      .contains('button', 'Preview')
      .click()
    page(1).find('canvas')
    cy.get('[role=group][aria-label="final-draft.wif"]').within(() => {
      cy.contains('button', 'Tie-up').click()
      cy.contains('button', 'Threading').click()
      cy.contains('button', 'Threading').should('have.attr', 'aria-pressed', 'true')
    })
    page(2).find('button[aria-pressed]').should('have.length', 2)
    cy.contains('Page 2 of 2')
    cy.get('[role=group][aria-label="final-draft.wif"]').within(() => {
      cy.contains('button', 'Tie-up').click()
      cy.contains('button', 'Threading').click()
    })
    page(2).should('not.exist')
  })

  it('adds and removes a whole group, with only the preview of a WIF', () => {
    openPage()
    const everything = () => cy.get('input[aria-label="All of Brainstorming"]')
    cy.contains('label', 'Autumn').click()
    everything().should('have.prop', 'indeterminate', true).click()
    everything().should('be.checked')
    placed('Preview of first-draft.wif')
    placed('Liftplan of first-draft.wif').should('not.exist')
    placed('Autumn')
    everything().click()
    everything().should('not.be.checked').and('have.prop', 'indeterminate', false)
    cy.get('section[aria-label^="Page"] button[aria-pressed]').should('not.exist')
  })
})

describe('The default layout', () => {
  it('has the details, the Final Design and what was completed, until it is changed', () => {
    openPage({ pdf_export_layouts: {} })
    for (const label of ['Project details', 'Blank note', 'Indigo', 'Finishing'])
      placed(label).should('exist')
    placed('Preview of final-draft.wif').should('not.exist')
    for (const part of ['Threading', 'Treadling', 'Tie-up', 'Drawdown'])
      placed(`${part} of final-draft.wif`).should('exist')
    // The Final Design has the order of the project page: WIF, Notes, Yarns.
    page(1).should('not.contain', 'Final Design')
    cy.get('section button[aria-label]').should((buttons) => {
      const labels = buttons.toArray().map((button) => button.getAttribute('aria-label'))
      const places = ['Threading of final-draft.wif', 'Blank note', 'Indigo'].map((label) =>
        labels.indexOf(label),
      )
      expect(places).to.deep.equal(places.toSorted((first, second) => first - second))
    })
    placed('Calculations').should('not.exist')
    placed('Try a twill').should('not.exist')
    cy.contains('button', 'Use default layout').should('not.exist')
    cy.contains('button', 'Clear layout').click()
    cy.contains('dialog button', 'Clear layout').click()
    expectSaved({ letter: blank }, {})
    placed('Project details').should('not.exist')
    cy.contains('button', 'Use default layout').click()
    placed('Drawdown of final-draft.wif').should('exist')
  })
})

describe('What the pages show', () => {
  it('is the content of each block', () => {
    openPage(
      layoutOf({
        metadata: at(0, 0, 0, 3, 1),
        calculations: at(0, 0, 1, 2, 3),
        finishing: at(0, 2, 1),
      }),
    )
    placed('Project details').should('contain', 'Multi-shaft')
    placed('Calculations').should('contain', 'Total warp length').and('contain', 'Needs')
  })

  it('has the marks of a threading, treadling and tie-up', () => {
    const parts = ['Threading', 'Treadling', 'Tie-up']
    openPage(
      layoutOf({
        'wifThreading:final-draft': at(0, 0, 0, 3, 2),
        'wifTreadling:final-draft': at(0, 0, 2, 2, 2),
        'wifTieUp:final-draft': at(0, 2, 2),
      }),
    )
    for (const part of parts)
      placed(`${part} of final-draft.wif`)
        .find('canvas')
        .should(([canvas]) => {
          const { width, height } = canvas!
          const { data } = canvas!.getContext('2d')!.getImageData(0, 0, width, height)
          // The marks, in the color of ink.
          const inkCount = data.filter((value, index) => index % 4 === 0 && value === 0x2b).length
          expect(inkCount).to.be.greaterThan(100)
        })
  })

  it('says when a draft cannot be loaded', () => {
    openPage(layoutOf({ 'wifTieUp:final-draft': at(0, 0, 0) }))
    cy.intercept('GET', wifRequests, { statusCode: 400, body: {} })
    placed('Tie-up of final-draft.wif').contains('[role=alert]', 'could not be loaded')
  })

  it('has a heading for each section while some of it is on the page', () => {
    openPage(layoutOf({ metadata: at(0, 0, 0, 3, 1), 'card:idea': at(0, 0, 1) }))
    page(1).contains('h3', 'Project Details').should('be.visible')
    page(1).contains('h3', 'Brainstorming').should('be.visible')
    page(1).contains('h3', 'Completed').should('not.exist')
    cy.contains('label', 'Finishing').click()
    page(1).contains('h3', 'Completed').should('be.visible')
    cy.contains('label', 'Try a twill').click()
    page(1).contains('h3', 'Brainstorming').should('not.exist')
  })
})

describe('The columns beside the pages', () => {
  it('keep the paper and the buttons in view at the end of the page', () => {
    openPage({ pdf_export_layouts: {} })
    placed('Drawdown of final-draft.wif').should('exist')
    cy.scrollTo('bottom')
    for (const name of ['A5', 'Clear layout', 'Export PDF'])
      cy.contains('button', name).should((button) => {
        const { top, bottom } = button.get(0).getBoundingClientRect()
        expect(top).to.be.greaterThan(0)
        expect(bottom).to.be.lessThan(130)
      })
  })
})

describe('Arranging the pages', () => {
  const drag = (getSource: () => Cypress.Chainable, pageNumber: number, cell: string) => {
    getSource().then(([source]: [HTMLElement]) => {
      page(pageNumber)
        .find(`[data-cell="${cell}"]`)
        .then(([target]) => {
          const from = source.getBoundingClientRect()
          const to = target!.getBoundingClientRect()
          const pointer = {
            eventConstructor: 'PointerEvent',
            pointerId: 1,
            isPrimary: true,
            button: 0,
            pointerType: 'mouse',
          }
          const start = { clientX: from.left + 8, clientY: from.top + 8 }
          const end = { clientX: to.left + 12, clientY: to.top + 12 }
          cy.wrap(source).trigger('pointerdown', { ...pointer, ...start, scrollBehavior: false })
          cy.document().trigger('pointermove', {
            ...pointer,
            clientX: start.clientX + 10,
            clientY: start.clientY + 10,
          })
          // The library looks for what is below the pointer once per frame.
          cy.get('[data-dnd-dragging]')
          cy.document().trigger('pointermove', { ...pointer, ...end })
          // The pages are measured after dragging starts, so the first move can be too early.
          cy.wait(100) // eslint-disable-line cypress/no-unnecessary-waiting
          cy.document().trigger('pointermove', { ...pointer, ...end, clientX: end.clientX + 1 })
          cy.get('[class*=landing]').should('exist')
          cy.document().trigger('pointerup', { ...pointer, ...end })
        })
    })
  }

  it('drags something from the list onto a page, where it shrinks to fit', () => {
    openPage(layoutOf({ metadata: at(0, 0, 0, 3, 1) }))
    drag(() => cy.contains('li', 'Calculations').find('[aria-hidden=true]'), 1, '2,1')
    expectSaved({
      letter: {
        placements: { metadata: at(0, 0, 0, 3, 1), calculations: at(0, 2, 1, 1, 2) },
        pageCount: 1,
      },
    })
  })

  it('drags a block to another page with its size', () => {
    openPage(layoutOf({ metadata: at(0, 0, 0, 2, 2), finishing: at(0, 0, 3) }, 2))
    drag(() => placed('Project details'), 2, '1,1')
    expectSaved({
      letter: {
        placements: { metadata: at(1, 1, 1, 2, 2), finishing: at(0, 0, 3) },
        pageCount: 2,
      },
    })
  })

  it('moves, resizes and removes the selected block with buttons', () => {
    openPage(layoutOf({ finishing: at(0, 0, 0), calculations: at(0, 1, 0) }))
    placed('Finishing').click()
    placed('Finishing').should('have.attr', 'aria-pressed', 'true')
    step('Increase width').should('be.disabled')
    step('Decrease page').should('be.disabled')
    step('Increase height').click()
    step('Increase column').click()
    expectSaved({
      letter: {
        placements: { finishing: at(0, 2, 0, 1, 2), calculations: at(0, 1, 0) },
        pageCount: 1,
      },
    })
    selected().contains('button', 'Rotate').should('not.exist')
    selected().contains('button', 'Done').click()
    selected().should('not.exist')
    placed('Finishing').click()
    placed('Finishing').click()
    selected().should('not.exist')
    placed('Finishing').click()
    selected().contains('button', 'Take off page').click()
    placed('Finishing').should('not.exist')
    selected().should('not.exist')
  })

  it('rotates a threading', () => {
    openPage(layoutOf({ 'wifThreading:final-draft': at(0, 0, 0, 3, 2) }))
    placed('Threading of final-draft.wif').click()
    selected().contains('button', 'Rotate').click()
    expectSaved({
      letter: {
        placements: { 'wifThreading:final-draft': { ...at(0, 0, 0, 2, 3), isRotated: true } },
        pageCount: 1,
      },
    })
    step('Increase height').click()
    selected().contains('button', 'Rotate').should('be.disabled')
  })

  it('adds and deletes pages, and asks first if something is on them', () => {
    openPage(layoutOf({ metadata: at(0, 0, 0, 3, 1) }))
    cy.contains('button', 'Add page').click()
    cy.contains('Page 2 of 2')
    cy.get('[aria-label="Delete page 2"]').click()
    cy.contains('Page 1 of 1')
    cy.get('[aria-label="Delete page 1"]').click()
    // Not the small text of the page number that the button is beside.
    cy.contains('dialog p', 'taken out of the PDF')
      .should('have.css', 'font-family')
      .and('contain', 'Inter')
    cy.contains('dialog button', 'Delete page 1').click()
    placed('Project details').should('not.exist')
    cy.contains('Page 1 of 1')
    cy.get('[aria-label^="Delete page"]').should('not.exist')
  })

  it('keeps a layout for each paper, and clears only one', () => {
    openPage(layoutOf({ metadata: at(0, 0, 0, 3, 1) }))
    cy.contains('button', 'A5').click()
    placed('Project details').should('not.exist')
    cy.contains('button', 'Clear layout').should('be.disabled')
    cy.contains('label', 'Project details').click()
    expectSaved({
      letter: { placements: { metadata: at(0, 0, 0, 3, 1) }, pageCount: 1 },
      a5: { placements: { metadata: at(0, 0, 0, 2, 1) }, pageCount: 1 },
    })
    cy.contains('button', 'Letter').click()
    cy.contains('button', 'Clear layout').click()
    cy.contains('dialog button', 'Clear layout').click()
    expectSaved({
      letter: { placements: {}, pageCount: 1 },
      a5: { placements: { metadata: at(0, 0, 0, 2, 1) }, pageCount: 1 },
    })
  })

  it('says how to drag on a phone, where the list comes first', () => {
    openPage(layoutOf({ metadata: at(0, 0, 0, 3, 1) }))
    cy.viewport(402, 800)
    cy.contains('hold it, then drag')
    placed('Project details').click()
    step('Increase row').should('be.visible')
  })
})

describe('Saving the PDF', () => {
  const everyBlock = {
    metadata: at(0, 0, 0, 3, 1),
    'card:idea': at(0, 0, 1),
    'card:swatch': at(0, 1, 1),
    'palette:autumn-id': at(0, 2, 1),
    [`finalYarn:${indigo.id}`]: at(0, 0, 2),
    finishing: at(0, 1, 2),
    'wifPreview:final-draft': at(1, 0, 0, 2, 2),
    'wifTieUp:final-draft': at(1, 2, 0),
    'wifThreading:final-draft': at(1, 0, 2, 3, 1),
    'wifTreadling:final-draft': at(1, 0, 3),
    'wifDrawdown:final-draft': at(2, 0, 0, 3, 4),
    calculations: at(3, 0, 0, 2, 3),
  }
  const saveButton = () => cy.contains('button', 'Export PDF')
  const answerPhotos = () =>
    cy
      .then(
        () =>
          new Cypress.Promise<Blob>((resolve) => {
            const canvas = document.createElement('canvas')
            canvas.toBlob((photo) => resolve(photo!), 'image/jpeg')
          }),
      )
      .then((photo) => photo.arrayBuffer())
      .then((body) => {
        cy.intercept('GET', storageRequests, { body, headers: { 'content-type': 'image/jpeg' } })
      })

  it('downloads every page with the project’s name', () => {
    openPage({ ...layoutOf(everyBlock, 4), title: 'Scarf 1/2', summary: 'Łódź 😀' })
    answerPhotos()
    saveButton().should('be.enabled')
    cy.window().then((window) => {
      cy.spy(window.URL, 'createObjectURL').as('file')
      // Stopped, so the browser does not really save the file.
      cy.stub(window.HTMLAnchorElement.prototype, 'click').as('download')
    })
    saveButton().click()
    cy.get('@file', { timeout: 15_000 }).should('have.been.calledOnce')
    cy.get('@download').its('lastCall.thisValue.download').should('equal', 'Scarf 1 2.pdf')
    cy.get('@file')
      .its('lastCall.args.0')
      .then((file: Blob) => file.text())
      .then((text) => {
        expect(text).to.match(/^%PDF-/)
        expect(text).to.match(/\/Count 4\b/)
        expect(text).to.contain('DCTDecode')
        // Besides the photo, there is a picture of the emoji, which the fonts do not have.
        expect(text.match(/\/Subtype \/Image/g)).to.have.length.greaterThan(1)
      })
  })

  it('says when a photo cannot be loaded, rather than leaving it out', () => {
    openPage(layoutOf({ 'card:swatch': at(0, 0, 0) }))
    cy.intercept('GET', storageRequests, { statusCode: 400, body: {} })
    saveButton().click()
    cy.contains('[role=alert]', 'The PDF could not be made', { timeout: 15_000 })
  })

  it('marks a block whose text is cut off, until it is large enough', () => {
    openPage(layoutOf({ 'card:long': at(0, 0, 0) }))
    cy.contains('Text cut off', { timeout: 15_000 })
    placed('A long thought.').click()
    selected().should('contain', 'does not fit')
    step('Increase height').click()
    cy.contains('Text cut off').should('not.exist')
  })
})

describe('When loading fails', () => {
  it('says so', () => {
    openPage()
    cy.intercept('GET', cardRequests, { statusCode: 400, body: {} })
    cy.contains('[role=alert]', 'content could not be loaded')
  })

  it('says so for the project, and for one that does not exist', () => {
    openPage()
    cy.intercept('GET', projectRequests, { statusCode: 400, body: {} })
    cy.contains('[role=alert]', 'project could not be loaded').then(() => {
      cy.intercept('GET', projectRequests, { body: [] })
      mountApp('/projects/other-id/pdf')
      cy.contains('Page not found')
    })
  })
})
