import { createPersister, removeSavedData } from './savedData'

const client = { timestamp: 1, buster: '', clientState: { queries: [], mutations: [] } }

describe('savedData', () => {
  beforeEach(() => {
    cy.then(removeSavedData)
  })

  it('brings back what was written last, until it is removed', () => {
    const persister = createPersister('weaver-id')
    cy.clock()
    cy.then(() => {
      void persister.persistClient({ ...client, buster: 'first' })
      void persister.persistClient(client)
    })
    cy.tick(1000)
    cy.wrap(null).should(async () => {
      expect(await persister.restoreClient()).to.deep.equal(client)
    })
    cy.then(() => persister.removeClient())
    cy.then(() => persister.restoreClient()).should('equal', undefined)
  })

  it('works like an empty one when the browser has no database to offer', () => {
    cy.stub(indexedDB, 'open').callsFake(() => {
      const request = { error: new Error('Made-up refusal') } as unknown as IDBOpenDBRequest
      queueMicrotask(() => request.onerror?.(new Event('error')))
      return request
    })
    cy.then(() => createPersister('weaver-id').restoreClient()).should('equal', undefined)
  })
})
