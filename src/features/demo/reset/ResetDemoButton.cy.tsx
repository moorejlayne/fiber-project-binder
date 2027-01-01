import {
  mountApp,
  projectRequests,
  storageRequests,
  unusedFileRequests,
} from '../../../../cypress/support/mountApp'
import { account, keepSignedIn } from '../../../../cypress/support/signedInAccount'
import { ProjectStatus } from '../../../enums/projectStatus'
import { ProjectType } from '../../../enums/projectType'
import { samplePhotos } from '../samples/samplePhotos'

const resetRequests = 'http://127.0.0.1:54321/rest/v1/rpc/reset_demo*'
const listRequests = 'http://127.0.0.1:54321/storage/v1/object/list/photos'

const sampleProject = {
  id: 'sample-id',
  type: ProjectType.weaving,
  status: ProjectStatus.completed,
  title: 'Sample hanging',
}

const allFileNames = samplePhotos.flatMap(({ name }) => [`${name}.jpg`, `${name}-thumbnail.jpg`])

/** Answers what the demo's storage already holds, and notes what is uploaded to it. */
const answerStorage = (storedNames: string[]) => {
  const uploadedPaths: string[] = []
  cy.intercept('POST', storageRequests, (request) => {
    uploadedPaths.push(new URL(request.url).pathname.split('/photos/')[1]!)
    request.reply({ body: {} })
  })
  cy.intercept('POST', listRequests, { body: storedNames.map((name) => ({ name })) }).as('list')
  return uploadedPaths
}

const confirmReset = () => {
  cy.contains('button', 'Reset demo').click()
  cy.contains('dialog', 'also those of other people').contains('button', 'Reset demo').click()
}

describe('Reset demo button', () => {
  beforeEach(() => {
    keepSignedIn()
    cy.intercept('GET', unusedFileRequests, { body: [] })
  })

  it('is only there for the demo login', () => {
    cy.intercept(projectRequests, { body: [] })
    mountApp('/')
    cy.contains('button', 'Sign out').should('be.visible')
    cy.contains('button', 'Reset demo').should('not.exist')
  })

  it('uploads the missing photos, resets, and shows the samples in the project list', () => {
    const projects: object[] = []
    const missingNames = ['skeins.jpg', 'skeins-thumbnail.jpg', 'singles-thumbnail.jpg']
    const uploadedPaths = answerStorage(allFileNames.filter((name) => !missingNames.includes(name)))
    cy.intercept('POST', resetRequests, (request) => {
      // Only now are the samples there to load.
      expect(uploadedPaths).to.have.members(
        missingNames.map((name) => `${account.id}/samples/${name}`),
      )
      projects.push(sampleProject)
      request.reply({ statusCode: 204 })
    }).as('reset')
    cy.intercept('GET', projectRequests, (request) => request.reply({ body: projects }))
    mountApp('/yarn-library', { isDemo: true })
    confirmReset()
    cy.wait('@list').its('request.body.prefix').should('equal', `${account.id}/samples`)
    cy.wait('@reset')
    cy.contains('h1', 'My projects').should('be.visible')
    cy.contains('Sample hanging').should('be.visible')
    cy.get('dialog').should('not.exist')
  })

  it('uploads nothing when all photos are there', () => {
    const uploadedPaths = answerStorage(allFileNames)
    cy.intercept('GET', projectRequests, { body: [] })
    cy.intercept('POST', resetRequests, { statusCode: 204 }).as('reset')
    mountApp('/', { isDemo: true })
    confirmReset()
    cy.wait('@reset').then(() => expect(uploadedPaths).to.deep.equal([]))
  })

  it('says when it fails, before or during the reset', () => {
    cy.intercept('GET', projectRequests, { body: [] })
    cy.intercept('POST', listRequests, { statusCode: 400, body: { message: 'Made-up failure' } })
    mountApp('/', { isDemo: true })
    confirmReset()
    cy.contains('[role=alert]', 'could not be reset').should('be.visible')
    answerStorage(allFileNames)
    cy.intercept('POST', resetRequests, { statusCode: 400, body: { message: 'Made-up failure' } })
    cy.get('dialog').contains('button', 'Reset demo').click()
    cy.wait('@list')
    cy.contains('[role=alert]', 'could not be reset').should('be.visible')
  })
})
