describe('Home', () => {
  it('loads under the GitHub Pages sub-path', () => {
    cy.visit('/')
    cy.location('pathname').should('eq', '/fiber-project-binder/')
    cy.contains('h1', 'Fiber Project Binder').should('be.visible')
  })
})
