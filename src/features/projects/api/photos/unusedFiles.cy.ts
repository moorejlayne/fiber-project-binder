import { storageRequests, unusedFileRequests } from '../../../../../cypress/support/mountApp'
import { removeUnusedFiles } from './unusedFiles'

const makeFiles = (count: number) =>
  Array.from({ length: count }, (_unused, index) => ({ path: `account/${index}.jpg` }))

describe('Unused photo files', () => {
  it('are removed in batches until none are left', () => {
    const batches = [makeFiles(50), makeFiles(3)]
    cy.intercept('GET', unusedFileRequests, (request) => request.reply(batches.shift() ?? []))
    cy.intercept('DELETE', storageRequests.replace('**', 'photos'), { body: [] }).as('remove')
    cy.intercept('DELETE', unusedFileRequests, { statusCode: 204 }).as('unlist')
    cy.then(removeUnusedFiles)
    cy.get('@remove.all').should('have.length', 2)
    cy.get('@unlist.all').should('have.length', 2)
  })

  it('stay on the list when removing them fails', () => {
    cy.intercept('GET', unusedFileRequests, { body: makeFiles(1) })
    cy.intercept('DELETE', storageRequests.replace('**', 'photos'), {
      statusCode: 400,
      body: { message: 'Made-up failure' },
    })
    cy.intercept('DELETE', unusedFileRequests, cy.spy().as('unlist'))
    cy.then(() =>
      removeUnusedFiles().then(
        () => expect.fail('It did not fail'),
        (error: Error) => expect(error.message).to.contain('Made-up failure'),
      ),
    )
    cy.get('@unlist').should('not.have.been.called')
  })
})
