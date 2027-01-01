import { InstallButton } from './InstallButton'

const setDevice = (userAgent: string, maxTouchPoints = 0) => {
  cy.stub(Navigator.prototype, 'userAgent').get(() => userAgent)
  cy.stub(Navigator.prototype, 'maxTouchPoints').get(() => maxTouchPoints)
}

const offerInstallation = () => {
  const prompt = cy.stub().as('prompt').resolves()
  cy.then(() => {
    window.dispatchEvent(Object.assign(new Event('beforeinstallprompt'), { prompt }))
  })
}

describe('InstallButton', () => {
  it('asks the browser to install the app, once per offer', () => {
    setDevice('Chrome on Windows')
    cy.mount(<InstallButton />)
    cy.contains('button', 'Install app').should('not.exist')
    offerInstallation()
    cy.contains('button', 'Install app').click()
    cy.get('@prompt').should('have.been.calledOnce')
    cy.contains('button', 'Install app').should('not.exist')
  })

  it('goes away once the app is installed another way', () => {
    setDevice('Chrome on Windows')
    cy.mount(<InstallButton />)
    offerInstallation()
    cy.contains('button', 'Install app')
      .should('be.visible')
      .then(() => window.dispatchEvent(new Event('appinstalled')))
    cy.contains('button', 'Install app').should('not.exist')
  })

  const macSafari =
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15'
  const devicesWithSteps: [string, string, number, string][] = [
    [
      'an iPhone',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)',
      5,
      'Add to Home Screen',
    ],
    ['an iPad, which says it is a Mac', macSafari, 5, 'Add to Home Screen'],
    ['Safari on a Mac', macSafari, 0, 'Add to Dock'],
  ]
  devicesWithSteps.forEach(([device, userAgent, touchPoints, step]) => {
    it(`lists the steps on ${device}`, () => {
      setDevice(userAgent, touchPoints)
      cy.mount(<InstallButton />)
      cy.contains('button', 'Install app').click()
      cy.contains('dialog', step).should('be.visible')
      cy.contains('button', 'Close').click()
      cy.get('dialog').should('not.exist')
    })
  })

  it('shows nothing in Firefox on a Mac, or in the installed app', () => {
    setDevice(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:140.0) Gecko/20100101 Firefox/140.0',
    )
    cy.mount(<InstallButton />)
    cy.contains('button', 'Install app').should('not.exist')
    cy.then(() => {
      cy.stub(window, 'matchMedia').returns({ matches: true })
    })
    offerInstallation()
    cy.contains('button', 'Install app').should('not.exist')
  })
})
