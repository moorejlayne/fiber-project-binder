import { createAutosaveStore } from './autosaveStore'

const failure = () => Promise.reject(new Error('Made-up failure'))

describe('Autosave store', () => {
  it('saves once typing stops, with only the latest value of each edited field', () => {
    const store = createAutosaveStore()
    const save = cy.stub().resolves()
    cy.clock().then((clock) => {
      store.change('scarf', { title: 'T' }, save)
      clock.tick(700)
      store.change('scarf', { title: 'Twill', summary: 'Warm' }, save)
      expect(store.getStatus()).to.equal('saving')
      clock.tick(700)
      expect(save.callCount).to.equal(0)
      clock.tick(200)
      expect(save).to.have.been.calledOnceWith({ title: 'Twill', summary: 'Warm' })
    })
  })

  it('sends an edit made during a save after it, never at the same time', () => {
    const store = createAutosaveStore()
    const finishSave: (() => void)[] = []
    const save = cy.stub().callsFake(() => new Promise<void>((resolve) => finishSave.push(resolve)))
    store.change('scarf', { title: 'First', summary: 'Same' }, save)
    store.saveNow()
    store.change('scarf', { title: 'Second' }, save)
    store.saveNow()
    expect(save.callCount).to.equal(1)
    cy.wrap(finishSave).invoke('0')
    cy.wrap(store).invoke('getChanges', 'scarf').should('deep.equal', { title: 'Second' })
    // Saved by itself once the first one is done.
    cy.wrap(finishSave).should('have.length', 2).invoke('1')
    cy.wrap(store).invoke('getStatus').should('equal', 'saved')
    cy.wrap(save).its('secondCall.args.0').should('deep.equal', { title: 'Second' })
  })

  it('keeps edits that failed, until a retry saves them', () => {
    const store = createAutosaveStore()
    const save = cy.stub().onFirstCall().callsFake(failure).resolves()
    store.change('scarf', { title: 'Twill' }, save)
    store.saveNow()
    cy.wrap(store).invoke('getStatus').should('equal', 'failed')
    cy.then(() => {
      store.saveNow()
      expect(save.callCount).to.equal(1)
      store.retry()
    })
    cy.wrap(store).invoke('getStatus').should('equal', 'saved')
    cy.wrap(save).its('secondCall.args.0').should('deep.equal', { title: 'Twill' })
  })

  it('forgets the edits of one project only, even while they are being saved', () => {
    const store = createAutosaveStore()
    store.change('scarf/shared', { title: 'Twill' }, failure)
    store.change('band/shared', { title: 'Band' }, cy.stub().resolves())
    store.saveNow()
    store.forget('scarf/')
    expect(store.getChanges('scarf/shared')).to.deep.equal({})
    expect(store.getChanges('band/shared')).to.deep.equal({ title: 'Band' })
    cy.wrap(store).invoke('getStatus').should('equal', 'saved')
  })
})
