import {
  cardRequests,
  mountApp,
  projectRequests,
  storageRequests,
  unusedFileRequests,
  wifRequests,
} from '../../../cypress/support/mountApp'
import { makeImageCard, makeWifCard, scarf } from '../../../cypress/support/madeUpProject'
import { twillWif } from '../../../cypress/support/madeUpWif'
import { account, keepSignedIn } from '../../../cypress/support/signedInAccount'
import { CardSection } from '../../enums/cardSection'
import { makeZip } from '../../services/zip/makeZip'
import { openZip } from '../../services/zip/openZip'
import type { BackupData } from './backupFile'

const functionRequests = 'http://127.0.0.1:54321/rest/v1/rpc'
const listRequests = 'http://127.0.0.1:54321/storage/v1/object/list/photos'

const loom = {
  id: 'photo-loom',
  project_id: scarf.id,
  storage_path: `${account.id}/loom.jpg`,
  thumbnail_path: `${account.id}/loom-thumbnail.jpg`,
}
const savedData: BackupData = {
  version: 1,
  tables: {
    projects: [{ id: scarf.id, title: scarf.title, pdf_export_layouts: {} }],
    library_yarns: [{}, {}],
    photos: [loom],
    wifs: [{ project_id: scarf.id, filename: 'draft.wif', wif_text: twillWif }],
  },
}
const withTables = (tables: Partial<BackupData['tables']>): BackupData => ({
  ...savedData,
  tables: { ...savedData.tables, ...tables },
})

const makeJpeg = () =>
  new Cypress.Promise<Blob>((resolve) =>
    document.createElement('canvas').toBlob((photo) => resolve(photo!), 'image/jpeg'),
  ).then((photo) => photo.arrayBuffer())

const answerData = (data = savedData) =>
  cy.intercept('POST', `${functionRequests}/make_backup*`, { body: data }).as('data')

/** Answers what the PDFs need, and the photos. */
const answerProject = (project: typeof scarf = scarf) => {
  const imageCard = makeImageCard('loom', CardSection.completed)
  imageCard.photo = { ...imageCard.photo!, ...loom }
  cy.intercept('GET', projectRequests, (request) => {
    const isForOne = String(request.query.id ?? '').startsWith('eq.')
    request.reply(isForOne ? { ...project, id: String(request.query.id).slice(3) } : [project])
  })
  cy.intercept('GET', cardRequests, {
    body: [imageCard, makeWifCard('draft', CardSection.finalWifs)],
  })
  cy.intercept('GET', wifRequests, { body: { wif_text: twillWif } })
  cy.then(makeJpeg).then((body) => {
    cy.intercept('GET', storageRequests, { body, headers: { 'content-type': 'image/jpeg' } })
  })
}

const makeButton = () => cy.contains('button', 'Make a backup')

/** Presses the button, and gives the files in the backup instead of saving it. */
const makeBackup = () => {
  cy.window().then((window) => {
    cy.spy(window.URL, 'createObjectURL').as('file')
    cy.stub(window.HTMLAnchorElement.prototype, 'click').as('download')
  })
  makeButton().click()
  return cy
    .get('@file', { timeout: 20_000 })
    .should('have.been.calledOnce')
    .its('lastCall.args.0')
    .then((file: Blob) => openZip(file))
}

beforeEach(() => {
  keepSignedIn()
  cy.intercept('GET', unusedFileRequests, { body: [] })
})

describe('Making a backup', () => {
  it('saves the data, photos, drafts and PDFs in one file', () => {
    answerData()
    answerProject()
    mountApp('/')
    cy.contains('a', 'Backup').click()
    makeBackup().then(async (files) => {
      expect([...files.keys()]).to.have.members([
        'backup.json',
        'Photos/loom.jpg',
        'Photos/loom-thumbnail.jpg',
        'WIFs/Twill scarf - draft.wif',
        'PDFs/Twill scarf (Letter).pdf',
      ])
      const content = JSON.parse(await (await files.get('backup.json')!()).text())
      expect(content.data).to.deep.equal(savedData)
      const pdf = await (await files.get('PDFs/Twill scarf (Letter).pdf')!()).text()
      expect(pdf)
        .to.match(/^%PDF-/)
        .and.to.contain('DCTDecode')
    })
    cy.get('@download')
      .its('lastCall.thisValue.download')
      .should('match', /^Fiber Project Binder \d{4}-\d\d-\d\d\.zip$/)
    cy.contains('[role=status]', 'in your downloads: 1 project, 1 photo, 2 library yarns')
    cy.contains('[role=alert]').should('not.exist')
  })

  it('has a PDF for each paper size that was arranged, and tells equal titles apart', () => {
    const layout = {
      placements: { metadata: { page: 0, column: 0, row: 0, columns: 1, rows: 1 } },
      pageCount: 1,
    }
    const project = { ...scarf, pdf_export_layouts: { a5: layout } }
    answerData(
      withTables({
        projects: [project, { ...project, id: 'other-id', title: 'twill scarf' }] as never,
        photos: [],
        wifs: [],
      }),
    )
    answerProject(project)
    mountApp('/backup')
    makeBackup().then((files) => {
      expect([...files.keys()]).to.have.members([
        'backup.json',
        'PDFs/Twill scarf (A5).pdf',
        'PDFs/twill scarf (A5) (2).pdf',
      ])
    })
  })

  it('goes on without a photo that the storage lost, and says so', () => {
    answerData()
    answerProject()
    // How Supabase says that a file is not there.
    const body = { statusCode: '404', code: 'NoSuchKey', message: 'Object not found' }
    cy.intercept('GET', storageRequests, { statusCode: 400, body })
    mountApp('/backup')
    makeBackup().then((files) => {
      expect([...files.keys()]).to.include('PDFs/Twill scarf (Letter).pdf')
      expect([...files.keys()]).not.to.include('Photos/loom.jpg')
    })
    cy.contains('[role=alert]', 'A photo of “Twill scarf” is missing.')
  })

  it('goes on without a PDF that cannot be made, and says so', () => {
    answerData()
    answerProject()
    cy.intercept('GET', cardRequests, { statusCode: 400, body: {} })
    mountApp('/backup')
    makeBackup().then((files) => {
      expect([...files.keys()]).to.include('Photos/loom.jpg')
    })
    cy.contains('[role=alert]', 'The PDF of “Twill scarf” could not be made.')
  })

  it('makes none when a photo that exists cannot be loaded', () => {
    answerData()
    answerProject()
    cy.intercept('GET', storageRequests, { statusCode: 400, body: { message: 'Made up' } })
    mountApp('/backup')
    makeButton().click()
    cy.contains('[role=alert]', 'could not be made. Check your connection', { timeout: 15_000 })
  })

  it('waits until the last edits are saved', () => {
    cy.intercept('GET', projectRequests, { body: scarf })
    cy.intercept('GET', cardRequests, { body: [] })
    cy.intercept('PATCH', projectRequests, { statusCode: 400, body: {} })
    mountApp('/projects/scarf-id')
    cy.get('h1 textarea').type(' in blue')
    cy.contains('Not saved')
    cy.contains('a', 'Backup').click()
    makeButton().should('be.disabled')
    cy.contains('not saved yet, so a backup has to wait')
  })

  it('is there for the demo, but restoring is not', () => {
    cy.intercept('GET', projectRequests, { body: [] })
    mountApp('/', { isDemo: true })
    cy.contains('a', 'Backup & Restore').click()
    cy.contains('h1', 'Backup & Restore')
    makeButton().should('be.enabled')
    cy.contains('Restoring is off in the demo')
    cy.contains('button', 'Choose a backup').should('not.exist')
  })
})

describe('Restoring a backup', () => {
  const chooseFile = (data: unknown, { photoNames = ['loom.jpg', 'loom-thumbnail.jpg'] } = {}) =>
    cy
      .then(async () => {
        const madeAt = new Date(2027, 0, 31, 13, 45)
        // As a Mac zips the folder that Safari unpacked.
        const file = await makeZip(
          [
            { name: '__MACOSX/Folder/backup.json', content: new Blob(['not data']) },
            {
              name: 'Folder/backup.json',
              content: new Blob([JSON.stringify(data && { madeAt: madeAt.toISOString(), data })]),
            },
            ...photoNames.map((name) => ({
              name: `Folder/Photos/${name}`,
              content: new Blob([name]),
            })),
          ],
          madeAt,
        )
        return Cypress.Buffer.from(await file.arrayBuffer())
      })
      .then((contents) => {
        cy.get('main input[type=file]').selectFile(
          { contents, fileName: 'backup.zip', mimeType: 'application/zip' },
          { force: true },
        )
      })

  /** Answers the uploads, and notes what happens in which order. */
  const answerRestore = (storedNames: string[], storedData: BackupData) => {
    const steps: string[] = []
    answerData(storedData)
    cy.intercept('POST', unusedFileRequests, (request) => {
      const files = request.body as { path: string; remove_after: string }[]
      for (const { path, remove_after } of files) {
        expect(new Date(remove_after).getTime()).to.be.greaterThan(Date.now())
        steps.push(`list ${path}`)
      }
      request.reply({ statusCode: 201 })
    })
    cy.intercept('POST', storageRequests, (request) => {
      steps.push(`upload ${new URL(request.url).pathname.split('/photos/')[1]}`)
      request.reply({ body: {} })
    })
    cy.intercept('POST', listRequests, (request) => {
      const { offset, limit } = request.body as { offset: number; limit: number }
      request.reply(storedNames.slice(offset, offset + limit).map((name) => ({ name })))
    })
    cy.intercept('POST', `${functionRequests}/restore_backup*`, (request) => {
      steps.push('restore')
      expect(request.body).to.deep.equal({ backup: savedData })
      request.reply({ statusCode: 204 })
    }).as('restore')
    return steps
  }
  const confirmRestore = () => {
    cy.contains('button', 'Restore this backup').click()
    cy.contains('dialog', 'backup of January 31, 2027')
      .contains('button', 'Replace everything')
      .click()
  }

  beforeEach(() => {
    cy.intercept('GET', projectRequests, { body: [scarf] })
  })

  it('uploads the photos that are gone, replaces everything, and shows the projects', () => {
    const steps = answerRestore([], withTables({ photos: [] }))
    mountApp('/backup')
    chooseFile(savedData)
    cy.contains('[role=status]', '1 project, 1 photo, 2 library yarns')
    confirmRestore()
    cy.contains('h1', 'My projects').should('be.visible')
    cy.contains('Twill scarf').then(() => {
      const paths = [loom.storage_path, loom.thumbnail_path]
      expect(steps.slice(0, 2)).to.have.members(paths.map((path) => `list ${path}`))
      expect(steps.slice(2, 4)).to.have.members(paths.map((path) => `upload ${path}`))
      expect(steps.slice(4)).to.deep.equal(['restore'])
    })
  })

  it('uploads nothing that is still stored, and never lists a file in use', () => {
    // More than fit in one answer, with the photo after those.
    const otherNames = Array.from({ length: 1000 }, (_name, index) => `${index}.jpg`)
    const steps = answerRestore([...otherNames, 'loom.jpg', 'loom-thumbnail.jpg'], savedData)
    mountApp('/backup')
    chooseFile(savedData)
    confirmRestore()
    cy.wait('@restore').then(() => expect(steps).to.deep.equal(['restore']))
  })

  it('says how many photos the file does not have', () => {
    mountApp('/backup')
    chooseFile(savedData, { photoNames: [] })
    cy.contains('[role=alert]', '1 photo is not in this file')
    chooseFile(withTables({ photos: [loom, { ...loom, storage_path: 'folder/other.jpg' }] }), {
      photoNames: [],
    })
    cy.contains('[role=alert]', '2 photos are not in this file')
  })

  it('says when it fails, and stays open to try again', () => {
    answerRestore([], savedData)
    cy.intercept('POST', listRequests, { statusCode: 400, body: { message: 'Made up' } })
    mountApp('/backup')
    chooseFile(savedData)
    confirmRestore()
    cy.contains('dialog [role=alert]', 'could not be restored')
    cy.get('@restore.all').should('have.length', 0)
  })

  it('refuses a file that is not a backup', () => {
    const refuses = () => cy.contains('[role=alert]', 'not a backup, or it is damaged')
    mountApp('/backup')
    chooseFile(null)
    refuses()
    chooseFile({ version: 1, tables: { projects: [] } })
    refuses()
    cy.get('main input[type=file]').selectFile(
      { contents: Cypress.Buffer.from('photo'), fileName: 'photo.zip' },
      { force: true },
    )
    refuses()
    cy.then(() => makeZip([], new Date()))
      .then((file) => file.arrayBuffer())
      .then((contents) => {
        cy.get('main input[type=file]').selectFile(
          { contents: Cypress.Buffer.from(contents), fileName: 'empty.zip' },
          { force: true },
        )
      })
    refuses()
    cy.contains('button', 'Restore this backup').should('not.exist')
  })
})
