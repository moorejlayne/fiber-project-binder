import { readSavedPhoto, removeSavedPhotos, savePhoto } from './savedPhotos'

describe('savedPhotos', () => {
  beforeEach(() => {
    cy.then(removeSavedPhotos)
  })

  it('downloads a photo only once', () => {
    const getLink = cy.stub().callsFake(async () => URL.createObjectURL(new Blob(['photo'])))
    cy.then(() => savePhoto('loom.jpg', getLink))
    cy.then(() => savePhoto('loom.jpg', getLink))
    cy.then(() => readSavedPhoto('loom.jpg').then((file) => file?.text())).should('equal', 'photo')
    cy.wrap(getLink).should('have.been.calledOnce')
  })

  it('does not save an error in place of a photo', () => {
    cy.stub(window, 'fetch').resolves(new Response('', { status: 400 }))
    cy.then(() =>
      savePhoto('loom.jpg', async () => '/made-up').catch((error: Error) => error.message),
    ).should('equal', 'The photo could not be loaded.')
    cy.then(() => readSavedPhoto('loom.jpg')).should('equal', undefined)
  })
})
