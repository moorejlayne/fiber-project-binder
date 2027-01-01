import {
  addImageCardRequests,
  cardRequests,
  mountApp,
  photoRequests,
  projectRequests,
  storageRequests,
  unusedFileRequests,
} from '../../../../../cypress/support/mountApp'
import { account, keepSignedIn } from '../../../../../cypress/support/signedInAccount'
import { CardKind } from '../../../../enums/cardKind'
import { CardSection } from '../../../../enums/cardSection'
import { ProjectStatus } from '../../../../enums/projectStatus'
import { ProjectType } from '../../../../enums/projectType'

const scarf = {
  id: 'scarf-id',
  type: ProjectType.weaving,
  status: ProjectStatus.inProgress,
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

const makeImage = (id: string, body: string, sortKey: string, cardSection: CardSection) => ({
  id,
  section: cardSection,
  kind: CardKind.image,
  body,
  sort_key: sortKey,
  photo: {
    id: `${id}-photo`,
    storage_path: `${account.id}/${id}.jpg`,
    thumbnail_path: `${account.id}/${id}-thumbnail.jpg`,
    width: 1500,
    height: 2000,
  },
})

const loom = makeImage('loom', 'On the loom', 'a0', CardSection.progress)
const selvedge = makeImage('selvedge', '', 'a1', CardSection.progress)

/** The Progress Log has only one list of cards, so it needs no title. */
const images = () => cy.get('[role=tabpanel]')
const section = (title: string) =>
  cy.get('[role=tabpanel]').contains('h2, h3', title).closest('section')

const picture = Uint8Array.from(
  atob('R0lGODlhAQABAIAAAP///wAAACH5BAAAAAAALAAAAAABAAEAAAICRAEAOw=='),
  (character) => character.charCodeAt(0),
)

/** Answers like Supabase, with a link for each requested file. */
const answerLinks = () => {
  cy.intercept('POST', storageRequests.replace('**', 'sign/photos'), (request) => {
    request.reply(
      request.body.paths.map((path: string) => ({
        path,
        error: null,
        signedURL: `/object/sign/photos/${path}?token=made-up`,
      })),
    )
  }).as('links')
  cy.intercept('GET', storageRequests, {
    headers: { 'content-type': 'image/gif' },
    body: picture.buffer,
  }).as('picture')
}

const showProject = (cards: object[], project: object = scarf) => {
  cy.viewport(1100, 900)
  cy.intercept('GET', projectRequests, { body: [project] })
  cy.intercept('GET', cardRequests, { body: cards })
  mountApp('/projects/scarf-id')
}

const chooseFiles = (...files: Cypress.FileReference[]) =>
  images().find('input[type=file]').selectFile(files, { force: true })

const heicPhoto = 'cypress/fixtures/made-up-photo.heic'

describe('Image cards', () => {
  beforeEach(() => {
    keepSignedIn()
    answerLinks()
  })

  it('show thumbnails, asking for all their links at once', () => {
    showProject([loom, selvedge])
    cy.wait('@links')
      .its('request.body.paths')
      .should('deep.equal', [loom.photo.thumbnail_path, selvedge.photo.thumbnail_path])
    images().find('img').should('have.length', 2)
    images().find('img').eq(0).should('have.attr', 'alt', 'On the loom')
    images()
      .find('img')
      .eq(1)
      .should('have.attr', 'alt', 'No caption')
      .and('have.attr', 'src')
      .and('contain', 'token=made-up')
    images().find('textarea').eq(0).should('have.value', 'On the loom')
    cy.get('@links.all').should('have.length', 1)
  })

  it('say when a thumbnail cannot be loaded', () => {
    // Not one from another test, which the browser could still have.
    const lost = makeImage('lost', '', 'a0', CardSection.progress)
    cy.intercept('GET', storageRequests.replace('**', '**/lost-thumbnail.jpg*'), {
      statusCode: 404,
    })
    cy.intercept('POST', storageRequests.replace('**', 'sign/photos'), (request) => {
      request.reply(
        request.body.paths.map((path: string) => ({
          path,
          ...(path === selvedge.photo.thumbnail_path
            ? { error: 'Missing', signedURL: null }
            : { error: null, signedURL: `/object/sign/photos/${path}?token=made-up` }),
        })),
      )
    })
    showProject([lost, selvedge])
    images().find('li [role=alert]', { timeout: 10_000 }).should('have.length', 2)
    images().find('img').should('not.exist')
  })

  it('save their captions', () => {
    cy.intercept('PATCH', cardRequests, (request) => {
      request.reply({ body: { ...selvedge, ...request.body } })
    }).as('save')
    showProject([loom, selvedge])
    images().find('textarea').eq(1).type('Neat edges').blur()
    cy.wait('@save').then(({ request }) => {
      expect(request.query.id).to.equal('eq.selvedge')
      expect(request.body).to.deep.equal({ body: 'Neat edges' })
    })
    images().find('img').eq(1).should('have.attr', 'alt', 'Neat edges')
  })

  it('are added from several files, and name the files that fail', () => {
    const requests: string[] = []
    cy.intercept('POST', unusedFileRequests, (request) => {
      requests.push('list')
      request.reply({ statusCode: 201 })
    }).as('list')
    cy.intercept('POST', storageRequests.replace('**', `photos/${account.id}/*`), (request) => {
      requests.push('upload')
      expect(request.headers['content-type']).to.contain('multipart/form-data')
      request.reply({ body: { Id: 'file-id', Key: 'made-up' } })
    }).as('upload')
    cy.intercept('POST', addImageCardRequests, (request) => {
      requests.push('add')
      request.reply({ statusCode: 204, delay: 100 })
    }).as('add')
    showProject([loom])
    chooseFiles(
      heicPhoto,
      { contents: Cypress.Buffer.from('Not an image'), fileName: 'pattern.pdf' },
      heicPhoto,
    )
    images().contains('button', '3…').should('be.disabled')
    cy.wait('@list').then(({ request }) => {
      const paths = request.body.map((file: { path: string }) => file.path)
      cy.wait('@add')
        .its('request.body')
        .then((added) => {
          expect(added).to.include({
            project_id: 'scarf-id',
            section: CardSection.progress,
            sort_key: 'a1',
            width: 64,
            height: 48,
          })
          expect(paths).to.deep.equal([added.storage_path, added.thumbnail_path])
          expect(added.storage_path).to.match(new RegExp(`^${account.id}/[0-9a-f-]{36}\\.jpg$`))
        })
    })
    cy.wait('@add').its('request.body.sort_key').should('equal', 'a2')
    images().find('img').should('have.length', 3)
    images()
      .contains('[role=alert]', 'Could not add pattern.pdf. Check your connection')
      .should('be.visible')
      .then(() => {
        const oneImage = ['list', 'upload', 'upload', 'add']
        expect(requests).to.deep.equal([...oneImage, ...oneImage])
      })
    images().contains('button', 'Add or drop images').should('be.enabled')
  })

  describe('When files are dragged in', () => {
    /** Runs a drag event on an element, and tells whether the page took it over from the browser. */
    const drag = (element: HTMLElement, type: string, files: File[], types = ['Files']) => {
      // A script cannot fill in a real DataTransfer without a file, so this has only what the app reads.
      const event = new Event(type, { bubbles: true, cancelable: true })
      const dataTransfer = { types, files, dropEffect: 'copy' }
      Object.assign(event, { dataTransfer })
      element.dispatchEvent(event)
      return { isTaken: event.defaultPrevented, effect: dataTransfer.dropEffect }
    }

    const answerAdding = () => {
      cy.intercept('POST', unusedFileRequests, { statusCode: 201 })
      cy.intercept('POST', storageRequests.replace('**', 'photos/**'), { body: {} })
      cy.intercept('POST', addImageCardRequests, { statusCode: 204, delay: 200 }).as('add')
    }

    it('adds a file dropped on a card or anywhere in the section', () => {
      answerAdding()
      showProject([loom])
      cy.fixture('made-up-photo.heic', null).then((contents: Uint8Array<ArrayBuffer>) => {
        const file = new File([new Uint8Array(contents)], 'made-up-photo.heic')
        images()
          .find('img')
          .then(($image) => {
            expect(drag($image[0]!, 'dragover', [])).to.deep.equal({
              isTaken: true,
              effect: 'copy',
            })
          })
        images().find('ul').parent().should('not.have.css', 'outline-color', 'rgba(0, 0, 0, 0)')
        images()
          .find('img')
          .then(($image) => {
            expect(drag($image[0]!, 'drop', [file]).isTaken).to.equal(true)
          })
        images().find('ul').parent().should('have.css', 'outline-color', 'rgba(0, 0, 0, 0)')
        images().contains('button', 'Adding…')
        // Another one has to wait until this one is added.
        images()
          .find('ul')
          .then(($list) => {
            expect(drag($list[0]!, 'dragover', []).effect).to.equal('none')
            drag($list[0]!, 'drop', [file])
          })
      })
      cy.wait('@add').its('request.body.section').should('equal', CardSection.progress)
      images().find('img').should('have.length', 2)
      cy.get('@add.all').should('have.length', 1)
    })

    it('removes the outline when they leave', () => {
      showProject([loom])
      images()
        .find('ul')
        .then(($list) => void drag($list[0]!, 'dragover', []))
      images().find('ul').parent().should('not.have.css', 'outline-color', 'rgba(0, 0, 0, 0)')
      images()
        .find('ul')
        .then(($list) => void drag($list[0]!, 'dragleave', []))
      images().find('ul').parent().should('have.css', 'outline-color', 'rgba(0, 0, 0, 0)')
    })

    it('says when the browser passes on no file, until one is added', () => {
      answerAdding()
      showProject([loom])
      images()
        .find('ul')
        .then(($list) => void drag($list[0]!, 'drop', []))
      images().contains('[role=alert]', 'could not get that file').should('be.visible')
      chooseFiles(heicPhoto)
      images().find('img').should('have.length', 2)
      images().find('[role=alert]').should('not.exist')
    })

    it('does not open a file dropped elsewhere, and leaves dragged text alone', () => {
      showProject([loom])
      images().find('ul')
      cy.contains('section', 'Delete this project').then(($section) => {
        for (const type of ['dragover', 'drop'])
          expect(drag($section[0]!, type, [])).to.deep.equal({ isTaken: true, effect: 'none' })
        expect(drag($section[0]!, 'dragover', [], ['text/plain']).isTaken).to.equal(false)
      })
      images()
        .find('ul')
        .then(($list) => {
          expect(drag($list[0]!, 'dragover', [], ['text/plain']).isTaken).to.equal(false)
        })
    })
  })

  it('are not added when the upload fails, and closing the tab asks first', () => {
    cy.intercept('POST', unusedFileRequests, { statusCode: 201 })
    cy.intercept('POST', storageRequests.replace('**', 'photos/**'), {
      statusCode: 400,
      body: { message: 'Made-up failure' },
      delay: 300,
    }).as('upload')
    cy.intercept('POST', addImageCardRequests, cy.spy().as('add'))
    showProject([])
    chooseFiles(heicPhoto)
    images()
      .contains('button', /^Adding…$/)
      .should('be.disabled')
    cy.window().then((window) => {
      const closing = new Event('beforeunload', { cancelable: true })
      window.dispatchEvent(closing)
      expect(closing.defaultPrevented).to.equal(true)
    })
    images().contains('[role=alert]', 'made-up-photo.heic').should('be.visible')
    cy.get('@add').should('not.have.been.called')
    cy.window().then((window) => {
      const closing = new Event('beforeunload', { cancelable: true })
      window.dispatchEvent(closing)
      expect(closing.defaultPrevented).to.equal(false)
    })
  })

  it('are not added after signing out elsewhere', () => {
    cy.then(() => localStorage.clear())
    showProject([])
    chooseFiles(heicPhoto)
    images().contains('[role=alert]', 'made-up-photo.heic').should('be.visible')
  })

  it('are deleted with their photo, whose files are then removed', () => {
    const files = [{ path: 'a/loom.jpg' }, { path: 'a/loom-thumbnail.jpg' }]
    cy.intercept('DELETE', photoRequests, { statusCode: 400, body: { message: 'Made-up failure' } })
    showProject([loom, selvedge])
    images().find('button[aria-label="Delete image"]').first().click()
    cy.contains('dialog button', 'Delete image').click()
    cy.contains('dialog [role=alert]', 'could not be deleted').should('be.visible')

    cy.intercept('DELETE', photoRequests, { statusCode: 204 }).as('delete')
    cy.intercept('GET', unusedFileRequests, { body: files }).as('unused')
    cy.intercept('DELETE', storageRequests.replace('**', 'photos'), { body: [] }).as('remove')
    cy.intercept('DELETE', unusedFileRequests, { statusCode: 204 }).as('unlist')
    cy.contains('dialog button', 'Delete image').click()
    cy.wait('@delete').its('request.query.id').should('equal', 'eq.loom-photo')
    cy.wait('@unused').its('request.query.remove_after').should('equal', 'lte.now')
    cy.wait('@remove')
      .its('request.body.prefixes')
      .should(
        'deep.equal',
        files.map((file) => file.path),
      )
    cy.wait('@unlist').its('request.query.path').should('contain', 'a/loom-thumbnail.jpg')
    images().find('img').should('have.length', 1).and('have.attr', 'alt', 'No caption')
  })

  it('open one at a time, whole and large, with its caption', () => {
    showProject([loom, selvedge])
    cy.get('button[aria-label="Enlarge image: On the loom"]').click()
    cy.wait('@links')
    cy.wait('@links').its('request.body.paths').should('deep.equal', [loom.photo.storage_path])
    cy.get('dialog').should('have.length', 1).contains('h2', 'On the loom').should('be.visible')
    cy.get('dialog img')
      .should('have.attr', 'alt', 'On the loom')
      .and('have.attr', 'src')
      .and('contain', 'loom.jpg')
    cy.get('dialog img').should(($image) => {
      const { width, height, top, bottom } = $image[0]!.getBoundingClientRect()
      expect(width / height).to.be.closeTo(0.75, 0.01)
      expect(height).to.be.greaterThan(600)
      expect(top).to.be.at.least(0)
      expect(bottom).to.be.at.most(900)
    })
    cy.get('dialog button').should('have.length', 1).and('have.text', 'Close').click()
    cy.get('dialog').should('not.exist')
    cy.focused().should('have.attr', 'aria-label', 'Enlarge image: On the loom')

    cy.get('button[aria-label="Enlarge image: No caption"]').click()
    cy.contains('dialog h2', 'Image').should('be.visible')
    cy.get('dialog').trigger('cancel')
    cy.get('dialog').should('not.exist')
  })

  const coverButton = (index: number) =>
    images().find('button[aria-label="Use as cover image"]').eq(index)

  it('can be chosen as the cover, one per project', () => {
    const project = { ...scarf, cover_photo_id: 'selvedge-photo', cover_wif_id: null }
    cy.intercept('PATCH', projectRequests, (request) => {
      request.reply({ body: { ...project, ...request.body } })
    }).as('save')
    showProject([loom, selvedge], project)
    coverButton(0).should('have.attr', 'aria-pressed', 'false')
    // Pressing the cover's own button changes nothing.
    coverButton(1).click().should('have.attr', 'aria-pressed', 'true')
    coverButton(0).click().should('have.attr', 'aria-pressed', 'true')
    coverButton(1).should('have.attr', 'aria-pressed', 'false')
    cy.wait('@save').its('request.body').should('deep.equal', {
      cover_photo_id: 'loom-photo',
      cover_wif_id: null,
    })
    cy.contains('[role=status]', /^Saved$/).should('be.visible')
    cy.get('@save.all').should('have.length', 1)
  })

  it('show which one the database made the cover when the first is added', () => {
    cy.intercept('POST', unusedFileRequests, { statusCode: 201 })
    cy.intercept('POST', storageRequests.replace('**', 'photos/**'), { body: {} })
    let coverPhotoId: string | null = null
    cy.intercept('POST', addImageCardRequests, (request) => {
      coverPhotoId = request.body.photo_id
      request.reply({ statusCode: 204 })
    })
    showProject([])
    cy.intercept('GET', projectRequests, (request) => {
      request.reply([{ ...scarf, cover_photo_id: coverPhotoId }])
    })
    chooseFiles(heicPhoto)
    coverButton(0).should('have.attr', 'aria-pressed', 'true')
  })

  it('show which one the database made the cover when the cover is deleted', () => {
    let coverPhotoId = 'loom-photo'
    cy.intercept('DELETE', photoRequests, (request) => {
      coverPhotoId = 'selvedge-photo'
      request.reply({ statusCode: 204 })
    })
    cy.intercept('GET', unusedFileRequests, { body: [] })
    showProject([loom, selvedge], { ...scarf, cover_photo_id: coverPhotoId })
    coverButton(0).should('have.attr', 'aria-pressed', 'true')
    coverButton(1).should('have.attr', 'aria-pressed', 'false')
    cy.intercept('GET', projectRequests, (request) => {
      request.reply([{ ...scarf, cover_photo_id: coverPhotoId }])
    })
    images().find('button[aria-label="Delete image"]').first().click()
    cy.contains('dialog button', 'Delete image').click()
    images().find('img').should('have.length', 1)
    coverButton(0).should('have.attr', 'aria-pressed', 'true')
  })

  it('go back to the cover before when deleted while that choice is not saved', () => {
    const project = { ...scarf, cover_photo_id: 'selvedge-photo', cover_wif_id: null }
    cy.intercept('PATCH', projectRequests, {
      statusCode: 400,
      body: { message: 'Made-up failure' },
    })
    cy.intercept('DELETE', photoRequests, { statusCode: 204 })
    cy.intercept('GET', unusedFileRequests, { body: [] })
    showProject([loom, selvedge], project)
    coverButton(0).click()
    cy.contains('[role=alert]', 'Not saved').then(() => {
      cy.intercept('PATCH', projectRequests, (request) => {
        request.reply({ body: { ...project, ...request.body } })
      }).as('save')
    })
    images().find('button[aria-label="Delete image"]').first().click()
    cy.contains('dialog button', 'Delete image').click()
    cy.wait('@save').its('request.body').should('deep.equal', {
      cover_photo_id: 'selvedge-photo',
      cover_wif_id: null,
    })
    cy.contains('[role=status]', /^Saved$/).should('be.visible')
    coverButton(0).should('have.attr', 'aria-pressed', 'true')
  })

  it('share one list with notes in Brainstorming, and have their own places elsewhere', () => {
    const planningCards = [
      makeImage('sketch', 'Diamonds', 'a1', CardSection.brainstorming),
      { ...loom, id: 'note', section: CardSection.brainstorming, kind: CardKind.note, photo: null },
      makeImage('sample', 'Whole scarf', 'a0', CardSection.finalNotes),
      makeImage('done', 'Finished scarf', 'a0', CardSection.completed),
    ]
    showProject(planningCards, { ...scarf, status: ProjectStatus.planning })
    section('Brainstorming').find('li').eq(0).should('contain', 'On the loom')
    section('Brainstorming').find('li').eq(1).find('textarea').should('have.value', 'Diamonds')
    section('Brainstorming').contains('button', 'Add note').should('be.visible')
    section('Brainstorming').contains('button', 'Add or drop images or WIFs').should('be.visible')
    cy.contains('h2', 'Final Design')
      .closest('section')
      .find('h3')
      .should((titles) => {
        const texts = titles.toArray().map((title) => title.textContent)
        expect(texts).to.deep.equal(['WIF', 'Notes', 'Yarns'])
      })
    section('Notes').find('img').should('have.attr', 'alt', 'Whole scarf')
    section('Notes').contains('button', 'Add note').should('be.visible')
    section('Notes').contains('button', 'Add or drop images').should('be.visible')
    // The library that moves cards must not mark an only card, and so its caption, as disabled.
    section('Notes').find('li').first().should('not.have.attr', 'aria-disabled')
    cy.contains('[role=tab]', 'Completed').click()
    section('Notes').find('img').should('have.attr', 'alt', 'Finished scarf')
  })
})
