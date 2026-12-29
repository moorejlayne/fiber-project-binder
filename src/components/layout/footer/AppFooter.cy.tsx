import { AppFooter } from './AppFooter'

describe('AppFooter', () => {
  it('shows the version that CI built', () => {
    cy.mount(<AppFooter version="0.1.25" />)
    cy.contains('footer', 'Version 0.1.25').should('be.visible')
  })

  it('says when the build has no version', () => {
    cy.mount(<AppFooter version={undefined} />)
    cy.contains('footer', 'Development version').should('be.visible')
  })
})
