import { onlineManager } from '@tanstack/react-query'
import {
  cardRequests,
  libraryRequests,
  mountApp,
  projectRequests,
  storageRequests,
  wifRequests,
} from '../../../cypress/support/mountApp'
import {
  makeImageCard,
  makeNoteCard,
  makeWifCard,
  scarf,
} from '../../../cypress/support/madeUpProject'
import { twillWif } from '../../../cypress/support/madeUpWif'
import { makeYarn } from '../../../cypress/support/madeUpYarn'
import { CardSection } from '../../enums/cardSection'
import { readSavedPhoto, removeSavedPhotos, savePhoto } from '../../services/offline/savedPhotos'
import { createPersister, removeSavedData } from '../../services/offline/savedData'

const accountId = 'weaver-id'
const signedLinks = storageRequests.replace('**', 'sign/photos')

const answerRequests = ({ projects = [scarf] } = {}) => {
  cy.intercept('GET', projectRequests, (request) => {
    const isForOne = String(request.query.id ?? '').startsWith('eq.')
    request.reply(
      isForOne ? projects.filter(({ id }) => request.query.id === `eq.${id}`) : projects,
    )
  }).as('projects')
  cy.intercept('GET', cardRequests, {
    body: [
      makeNoteCard('note', CardSection.brainstorming, 'Try a darker weft'),
      makeWifCard('draft', CardSection.brainstorming),
      makeImageCard('loom', CardSection.finalNotes),
    ],
  }).as('cards')
  cy.intercept('GET', wifRequests, { body: { wif_text: twillWif } }).as('wif')
  cy.intercept('GET', libraryRequests, { body: [makeYarn('Slate')] }).as('library')
  cy.intercept('POST', signedLinks, (request) => {
    const { paths } = request.body as { paths: string[] }
    request.reply(
      paths.map((path) => ({
        path,
        error: null,
        signedURL: `/object/sign/photos/${path}?token=made-up`,
      })),
    )
  })
  cy.intercept('GET', storageRequests, {
    body: 'made-up photo',
    headers: { 'content-type': 'image/jpeg' },
  }).as('photo')
}

/** Opens the app online until everything is saved on the device. */
const saveEverything = () => {
  answerRequests()
  mountApp('/', { accountId })
  cy.contains('Twill scarf').should('be.visible')
  cy.wait('@photo').its('request.url').should('contain', 'loom-small.jpg?token=made-up')
  // Written a moment after the last answer. The draft is the last to load.
  cy.wrap(null).should(async () => {
    const saved = await createPersister(accountId).restoreClient()
    const savedKeys = saved?.clientState.queries.map(({ queryKey }) => queryKey[0])
    expect(savedKeys).to.include('wifs')
  })
}

const openOffline = (address: string) => {
  cy.then(() => onlineManager.setOnline(false))
  mountApp(address, { accountId })
}

describe('OfflineCopy', () => {
  beforeEach(() => {
    onlineManager.setOnline(true)
    cy.then(removeSavedData)
    cy.then(removeSavedPhotos)
  })
  afterEach(() => {
    onlineManager.setOnline(true)
  })

  it('shows a project that was never opened, without a connection', () => {
    saveEverything()
    openOffline('/projects/scarf-id')
    cy.contains('[role=status]', 'Offline, view only').should('be.visible')
    cy.get('h1 textarea').should('have.value', 'Twill scarf').and('have.attr', 'readonly')
    cy.contains('Try a darker weft').should('be.visible')
    cy.get('[aria-label*="draft.wif"]').should('exist')
    cy.contains('button', '+ Add note').should('be.disabled')
    cy.contains('button', 'Move note').should('not.exist')
  })

  it('shows the yarn library without a connection, and can search it', () => {
    saveEverything()
    openOffline('/yarn-library')
    cy.contains('label', 'Search').find('input').type('slate')
    cy.contains('Slate').should('be.visible')
    cy.contains('button', 'Import yarns').should('be.disabled')
  })

  it('saves small photos, but not large ones', () => {
    saveEverything()
    cy.then(() => readSavedPhoto('loom-small.jpg')).should('not.equal', undefined)
    cy.then(() => readSavedPhoto('loom.jpg')).should('equal', undefined)
  })

  it('says why a PDF with a large photo cannot be made without a connection', () => {
    saveEverything()
    openOffline('/projects/scarf-id/pdf')
    cy.contains('button', 'Use default layout').should('not.exist')
    cy.contains('button', '+ Add page').should('be.disabled')
    cy.contains('button', 'Export PDF').click()
    cy.contains('[role=alert]', 'not saved on this device').should('be.visible')
  })

  it('says when something was never saved on this device', () => {
    openOffline('/projects/scarf-id')
    cy.contains('[role=status]', 'Not saved on this device').should('be.visible')
  })

  it('loads everything again when the connection returns, and forgets what is gone', () => {
    saveEverything()
    cy.then(() => savePhoto('gone.jpg', async () => URL.createObjectURL(new Blob(['old']))))
    openOffline('/')
    cy.contains('Twill scarf').should('be.visible')
    answerRequests({ projects: [{ ...scarf, id: 'shawl-id', title: 'Lace shawl' }] })
    cy.then(() => onlineManager.setOnline(true))
    cy.contains('Lace shawl').should('be.visible')
    cy.contains('Twill scarf').should('not.exist')
    cy.wrap(null).should(async () => {
      expect(await readSavedPhoto('gone.jpg')).to.equal(undefined)
    })
  })

  it('loads everything again on returning to the app after a while, but not at once', () => {
    saveEverything()
    cy.get('@library.all').should('have.length', 1)
    cy.document().trigger('visibilitychange')
    cy.get('@library.all').should('have.length', 1)
    cy.then(() => {
      const later = Date.now() + 16 * 60 * 1000
      cy.stub(Date, 'now').returns(later)
    })
    cy.document().trigger('visibilitychange')
    cy.get('@library.all').should('have.length', 2)
  })

  it('shows the older copy when loading fails', () => {
    saveEverything()
    cy.intercept('http://127.0.0.1:54321/**', { statusCode: 400, body: { message: 'Made up' } })
    cy.then(() => {
      const later = Date.now() + 60 * 60 * 1000
      cy.stub(Date, 'now').returns(later)
    })
    mountApp('/', { accountId })
    cy.contains('Twill scarf').should('be.visible')
    cy.contains('could not be loaded').should('not.exist')
  })

  it('asks the browser to keep the data once the app is installed', () => {
    cy.stub(window, 'matchMedia')
      .callThrough()
      .withArgs('(display-mode: standalone)')
      .returns({ matches: true })
    cy.stub(navigator.storage, 'persist').as('persist').resolves(true)
    answerRequests()
    mountApp('/', { accountId })
    cy.get('@persist').should('have.been.calledOnce')
  })

  it('keeps nothing of one account for another', () => {
    saveEverything()
    cy.then(() => onlineManager.setOnline(false))
    mountApp('/', { accountId: 'other-id' })
    cy.contains('[role=status]', 'Not saved on this device').should('be.visible')
  })
})
