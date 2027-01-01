import { loadNewVersion } from './useNewVersion'

/** A new version that is on the device. Its state changes when the test says so. */
const createWaitingWorker = () => {
  const worker = Object.assign(new EventTarget(), {
    state: 'installed',
    postMessage: cy.stub().as('postMessage'),
  })
  const changeState = (state: ServiceWorkerState) => {
    worker.state = state
    worker.dispatchEvent(new Event('statechange'))
  }
  return { worker: worker as unknown as ServiceWorker, changeState }
}

describe('loadNewVersion', () => {
  it('loads the page again at once when the new version has already taken over', () => {
    const reload = cy.stub()
    loadNewVersion({ waiting: null }, reload)
    expect(reload).to.have.callCount(1)
  })

  it('asks a waiting version to take over, and loads the page again once it has', () => {
    const { worker, changeState } = createWaitingWorker()
    const reload = cy.stub()
    cy.clock()
    cy.then(() => {
      loadNewVersion({ waiting: worker }, reload)
      changeState('activating')
      expect(reload).to.have.callCount(0)
      changeState('activated')
      expect(reload).to.have.callCount(1)
    })
    cy.get('@postMessage').should('have.been.calledOnceWith', { type: 'SKIP_WAITING' })
    cy.tick(5000)
    cy.then(() => expect(reload).to.have.callCount(1))
  })

  it('loads the page again anyway when the new version does not answer', () => {
    const { worker } = createWaitingWorker()
    const reload = cy.stub()
    cy.clock()
    cy.then(() => loadNewVersion({ waiting: worker }, reload))
    cy.tick(5000)
    cy.then(() => expect(reload).to.have.callCount(1))
  })
})
