describe('Installation', () => {
  it('has an icon for the iPhone where the page says, which is also where iPhones look by themselves', () => {
    cy.request('/')
      .its('body')
      .should('match', /rel="apple-touch-icon" sizes="180x180" href="\/apple-touch-icon\.png"/)
    cy.request('/apple-touch-icon.png')
      .its('headers')
      .its('content-type')
      .should('equal', 'image/png')
  })
})
