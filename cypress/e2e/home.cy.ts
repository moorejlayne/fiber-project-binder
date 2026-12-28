describe('Home', () => {
  it('loads at the site root', () => {
    cy.visit('/')
    cy.location('pathname').should('eq', '/')
    cy.contains('h1', 'Fiber Project Binder').should('be.visible')
  })
})
