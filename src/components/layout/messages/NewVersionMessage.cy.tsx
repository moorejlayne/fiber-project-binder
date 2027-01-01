import { checkOnReturn, reportNewVersion } from '../../../services/updates/useNewVersion'
import { NewVersionMessage } from './NewVersionMessage'

describe('NewVersionMessage', () => {
  it('looks for a new version on returning to the app, and offers it once it is there', () => {
    // It fails without a connection, which nobody has to know.
    const update = cy.stub().rejects(new Error('Made-up failure'))
    checkOnReturn('/sw.js', { update })
    cy.document().trigger('visibilitychange')
    cy.wrap(update).should('have.been.called')
    cy.then(() => update.resetHistory())
    cy.window().trigger('focus')
    cy.wrap(update).should('have.been.called')

    cy.mount(<NewVersionMessage />)
    cy.contains('new version').should('not.exist')
    cy.then(reportNewVersion)
    cy.contains('[role=status]', 'A new version of the app is ready.').should('be.visible')
    // Loads the page again in the published app. Here there is no service worker to do so.
    cy.contains('button', 'Reload').click()
  })
})
