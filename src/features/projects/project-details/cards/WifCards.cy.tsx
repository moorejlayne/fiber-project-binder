import {
  liftplanWif,
  makeSection,
  makeWif,
  twillWif,
} from '../../../../../cypress/support/madeUpWif'
import {
  addWifCardRequests,
  cardRequests,
  mountApp,
  projectRequests,
  weavingDetailRequests,
  wifRequests,
} from '../../../../../cypress/support/mountApp'
import { CardKind } from '../../../../enums/cardKind'
import { CardSection } from '../../../../enums/cardSection'
import { ProjectStatus } from '../../../../enums/projectStatus'
import { ProjectType } from '../../../../enums/projectType'
import { WeavingKind } from '../../../../enums/weavingKind'
import { WifDrive } from '../../../../enums/wifDrive'
import { WifShed } from '../../../../enums/wifShed'
import { defaultWeavingDetails } from '../../api/projectSaving'

const scarf = {
  id: 'scarf-id',
  type: ProjectType.weaving,
  status: ProjectStatus.planning,
  title: 'Twill scarf',
  summary: '',
  description: '',
  project_date: null,
  fiber: null,
  fiber_size: '',
  fiber_details: '',
  favorite: false,
  weaving_details: null,
}

const makeWifCard = (id: string, sortKey: string, cardSection: CardSection, counts = {}) => ({
  id,
  section: cardSection,
  kind: CardKind.wif,
  body: '',
  sort_key: sortKey,
  photo: null,
  wif: {
    id: `${id}-wif`,
    filename: `${id}.wif`,
    shafts: 3,
    treadles: 2,
    ends: 4,
    picks: 3,
    ...counts,
  },
})
const twill = makeWifCard('twill', 'a0', CardSection.finalWifs)
const plain = makeWifCard('plain', 'a1', CardSection.finalWifs, { shafts: 1, treadles: 0 })

const section = (title: string) =>
  cy.get('[role=tabpanel]').contains('h2, h3', title).closest('section')

const showProject = (cards: object[], project: object = scarf, options = {}) => {
  cy.viewport(1100, 900)
  cy.intercept('GET', projectRequests, { body: [project] })
  cy.intercept('GET', cardRequests, { body: cards })
  mountApp('/projects/scarf-id', options)
}

const wifFile = (text: string, fileName: string) => ({
  contents: Cypress.Buffer.from(text),
  fileName,
})

describe('WIF cards', () => {
  it('does not offer to drop files on a phone, also a simulated one with a mouse', () => {
    showProject([])
    const addButton = (label: RegExp) => section('Brainstorming').contains('button', label)
    addButton(/^\+ Add or drop images or WIFs$/).should('be.visible')
    cy.viewport(402, 874)
    addButton(/^\+ Add images or WIFs$/).should('be.visible')
    cy.viewport(874, 402)
    addButton(/^\+ Add images or WIFs$/).should('be.visible')
    cy.viewport(1100, 900)
    addButton(/^\+ Add or drop images or WIFs$/).should('be.visible')
  })

  it('show the cloth, the tie-up unless it is a liftplan, and the counts', () => {
    cy.intercept('GET', wifRequests, (request) => {
      request.reply({
        body: { wif_text: request.query.id === 'eq.twill-wif' ? twillWif : liftplanWif },
      })
    })
    showProject([twill, plain])
    section('WIF').find('li').eq(0).as('twill')
    cy.get('@twill').find('canvas').should('have.length', 2)
    cy.get('@twill').find('[role=img]').should('have.attr', 'aria-label', 'Drawdown of twill.wif')
    cy.get('@twill').contains('twill.wif').should('have.attr', 'title', 'twill.wif')
    cy.get('@twill').should('contain', '3 shafts · 2 treadles · 4 ends · 3 picks')
    section('WIF').find('li').eq(1).find('canvas').should('have.length', 1)
    section('WIF').find('li').eq(1).should('contain', '1 shaft · 4 ends')
    cy.get('button[aria-label="Open draft: twill.wif"]').click()
    cy.contains('dialog h2', 'twill.wif').should('be.visible')
    cy.contains('dialog button', 'Close').click()
    cy.get('dialog').should('not.exist')
  })

  it('say when there is no cloth to draw', () => {
    const wif_text = makeWif(makeSection('THREADING', [1, 2]))
    cy.intercept('GET', wifRequests, { body: { wif_text } })
    showProject([twill])
    section('WIF').contains('This file has no cloth to draw.').should('be.visible')
  })

  it('are added from files, in Final Design', () => {
    cy.intercept('POST', addWifCardRequests, { statusCode: 204, delay: 100 }).as('add')
    cy.intercept('GET', wifRequests, cy.spy().as('load'))
    showProject([])
    section('WIF')
      .find('input[type=file]')
      .selectFile(
        [
          wifFile(twillWif, 'Twill.WIF'),
          wifFile('Not a draft', 'letter.wif'),
          wifFile(liftplanWif.replace('Rising Shed=true', ''), 'lift.wif'),
        ],
        { force: true },
      )
    section('WIF').contains('button', 'Adding 1 of 3…').should('be.disabled')
    cy.wait('@add').its('request.body').should('deep.include', {
      project_id: 'scarf-id',
      section: CardSection.finalWifs,
      sort_key: 'a0',
      filename: 'Twill.WIF',
      wif_text: twillWif,
      shafts: 3,
      treadles: 2,
      ends: 4,
      picks: 3,
      shed: WifShed.rising,
      drive: WifDrive.treadled,
    })
    cy.wait('@add').its('request.body').should('include', { sort_key: 'a1', treadles: 0 })
    section('WIF').find('[role=img]').should('have.length', 2)
    section('WIF')
      .contains('[role=alert]', 'Could not add letter.wif.')
      .should('contain', 'a WIF file with a draft in it')
    // The text is already here.
    cy.get('@load').should('not.have.been.called')
  })

  it('leave out a shed and a treadling that the file does not state', () => {
    cy.intercept('POST', addWifCardRequests, { statusCode: 204 }).as('add')
    showProject([])
    section('WIF')
      .find('input[type=file]')
      .selectFile(wifFile(makeWif(makeSection('THREADING', [1])), 'threading.wif'), { force: true })
    cy.wait('@add').its('request.body').should('not.have.any.keys', 'shed', 'drive')
  })

  it('explain the limit of the demo when one cannot be added', () => {
    cy.intercept('POST', addWifCardRequests, {
      statusCode: 400,
      body: { code: 'P0001', message: 'The demo has room for one WIF file.' },
    })
    showProject([twill], scarf, { isDemo: true })
    section('WIF')
      .find('input[type=file]')
      .selectFile(wifFile(twillWif, 'second.wif'), { force: true })
    section('WIF')
      .contains(
        '[role=alert]',
        'Could not add second.wif. The demo has room for one WIF and two images',
      )
      .should('be.visible')
  })

  it('share Brainstorming with images, and go by the name of a dropped file', () => {
    cy.intercept('POST', addWifCardRequests, { statusCode: 204, delay: 200 }).as('add')
    showProject([])
    section('Brainstorming').contains('button', 'Add or drop images or WIFs').should('be.visible')
    // Yarn options has a list of its own, which can appear at any moment.
    section('Brainstorming').contains('button', 'Add yarn').should('be.visible')
    section('Brainstorming')
      .find('ul')
      .first()
      .selectFile(wifFile(twillWif, 'twill.wif'), { action: 'drag-drop' })
    section('Brainstorming').contains('button', 'Adding…').should('be.disabled')
    cy.wait('@add').its('request.body.section').should('equal', CardSection.brainstorming)
    section('Brainstorming').find('[role=img]').should('have.length', 1)
    section('Brainstorming').contains('button', 'Add or drop images or WIFs').should('be.enabled')
    // Final Design keeps them apart.
    section('WIF')
      .contains('button', /^\+ Add or drop WIFs$/)
      .should('be.visible')
    section('Mockup')
      .contains('button', /^\+ Add or drop images$/)
      .should('be.visible')
    section('Mockup').find('ul').selectFile(wifFile(twillWif, 'twill.wif'), { action: 'drag-drop' })
    section('Mockup')
      .contains('[role=alert]', 'Could not add twill.wif.', { timeout: 10_000 })
      .should('contain', 'each file is an image, then')
  })

  const showNumbers = (weavingDetails: object) => {
    cy.intercept('GET', wifRequests, { body: { wif_text: twillWif } })
    cy.intercept('POST', weavingDetailRequests, (request) => {
      request.reply({ body: { ...weavingDetails, ...request.body } })
    }).as('save')
    showProject([twill], { ...scarf, weaving_details: weavingDetails })
  }
  const useNumbers = () => section('WIF').contains('button', 'Use numbers in project').click()

  it('fill blank project fields without asking', () => {
    showNumbers({ kind: WeavingKind.multiShaft, shafts: 3, total_ends: null })
    useNumbers()
    cy.get('dialog').should('not.exist')
    cy.wait('@save').its('request.body').should('deep.equal', {
      project_id: 'scarf-id',
      total_ends: 4,
      width_on_loom_in: null,
      picks_per_project: 3,
      length_on_loom_in: null,
    })
    section('WIF').contains('button', 'Numbers are in project').should('be.disabled')
  })

  const typedDetails = {
    ...defaultWeavingDetails,
    shafts: 8,
    // The ends follow from these.
    width_on_loom_in: 15,
    sett_epi: 20,
  }

  it('ask before replacing typed fields, and can fill only the blank ones', () => {
    showNumbers(typedDetails)
    useNumbers()
    cy.get('dialog').should('contain', 'Shafts: 8 → 3')
    cy.get('dialog').should('contain', 'Total ends: 300 → 4. This clears the width on the loom')
    cy.get('dialog').should('not.contain', 'Picks per project')
    cy.contains('dialog button', 'Cancel').click()
    cy.get('dialog').should('not.exist')
    useNumbers()
    cy.contains('dialog button', 'Only fill blanks').click()
    cy.wait('@save').its('request.body').should('deep.equal', {
      project_id: 'scarf-id',
      picks_per_project: 3,
      length_on_loom_in: null,
    })
    useNumbers()
    cy.contains('dialog button', 'Only fill blanks').should('not.exist')
    cy.get('dialog').trigger('cancel')
    cy.get('dialog').should('not.exist')
  })

  it('replace typed fields after a yes', () => {
    showNumbers({ ...typedDetails, sett_epi: null })
    useNumbers()
    cy.get('dialog').should('contain', 'Total ends: not known yet → 4')
    cy.contains('dialog button', 'Replace').click()
    cy.wait('@save')
      .its('request.body')
      .should('include', { shafts: 3, total_ends: 4, width_on_loom_in: null, picks_per_project: 3 })
    section('WIF').contains('button', 'Numbers are in project').should('be.disabled')
  })

  it('leave out shafts for weaving without them, and offer no numbers in Brainstorming', () => {
    showNumbers({ ...defaultWeavingDetails, kind: WeavingKind.tablet })
    useNumbers()
    cy.wait('@save').its('request.body').should('not.have.property', 'shafts')
    cy.intercept('GET', cardRequests, { body: [{ ...twill, section: CardSection.brainstorming }] })
    mountApp('/projects/scarf-id')
    section('Brainstorming').find('[role=img]').should('be.visible')
    cy.contains('button', 'numbers').should('not.exist')
  })

  const coverButton = (index: number) =>
    section('WIF').find('button[aria-label="Use as cover image"]').eq(index)

  it('can be chosen as the cover, in place of an image', () => {
    const project = { ...scarf, cover_photo_id: 'loom-photo' }
    cy.intercept('GET', wifRequests, { body: { wif_text: twillWif } })
    cy.intercept('PATCH', projectRequests, (request) => {
      request.reply({ body: { ...project, ...request.body } })
    }).as('save')
    showProject([twill, plain], project)
    coverButton(0).should('have.attr', 'aria-pressed', 'false')
    coverButton(1).click().should('have.attr', 'aria-pressed', 'true')
    cy.wait('@save')
      .its('request.body')
      .should('deep.equal', { cover_photo_id: null, cover_wif_id: 'plain-wif' })
    cy.contains('[role=status]', /^Saved$/).should('be.visible')
    coverButton(1).click().should('have.attr', 'aria-pressed', 'true')
    coverButton(0).should('have.attr', 'aria-pressed', 'false')
    cy.get('@save.all').should('have.length', 1)
  })

  it('show which one the database made the cover when the first is added', () => {
    let coverWifId: string | null = null
    cy.intercept('POST', addWifCardRequests, (request) => {
      coverWifId = request.body.wif_id
      request.reply({ statusCode: 204 })
    })
    showProject([])
    cy.intercept('GET', projectRequests, (request) => {
      request.reply([{ ...scarf, cover_wif_id: coverWifId }])
    })
    section('WIF')
      .find('input[type=file]')
      .selectFile(wifFile(twillWif, 'twill.wif'), { force: true })
    coverButton(0).should('have.attr', 'aria-pressed', 'true')
  })

  it('are deleted with their file', () => {
    cy.intercept('GET', wifRequests, { body: { wif_text: twillWif } })
    cy.intercept('DELETE', wifRequests, { statusCode: 400, body: { message: 'Made-up failure' } })
    showProject([twill, plain])
    section('WIF').find('button[aria-label="Delete WIF"]').first().click()
    cy.contains('dialog', 'twill.wif').contains('button', 'Delete WIF').click()
    cy.contains('dialog [role=alert]', 'could not be deleted').should('be.visible')
    cy.intercept('DELETE', wifRequests, { statusCode: 204 }).as('delete')
    cy.contains('dialog button', 'Delete WIF').click()
    cy.wait('@delete').its('request.query.id').should('equal', 'eq.twill-wif')
    section('WIF').find('li [role=img]').should('have.length', 1)
  })
})
