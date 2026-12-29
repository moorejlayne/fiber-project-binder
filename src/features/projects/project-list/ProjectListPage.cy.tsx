import { mountApp, projectRequests } from '../../../../cypress/support/mountApp'
import { ProjectStatus } from '../../../enums/projectStatus'
import { ProjectType } from '../../../enums/projectType'

const scarf = {
  id: 'scarf-id',
  type: ProjectType.weaving,
  status: ProjectStatus.planning,
  title: 'Twill scarf',
  sort_key: 'a0',
}

describe('New project', () => {
  it('creates a weaving project dated today, before the others, and opens it', () => {
    // Late evening, when the date in UTC can already be tomorrow.
    cy.clock(new Date(2027, 0, 5, 23, 30), ['Date'])
    cy.intercept('GET', projectRequests, { body: [scarf] })
    cy.intercept('POST', projectRequests, (request) => {
      request.reply({ statusCode: 201, body: { ...scarf, id: request.body.id, title: '' } })
    }).as('create')
    mountApp('/')
    cy.contains('button', 'New project').click()
    cy.wait('@create')
      .its('request.body')
      .then((project) => {
        expect(project).to.include({ type: ProjectType.weaving, project_date: '2027-01-05' })
        expect(project.id).to.match(/^[0-9a-f-]{36}$/)
        expect(project.sort_key < scarf.sort_key).to.equal(true)
      })
    cy.get('h1 input').should('have.value', '').and('have.attr', 'placeholder', 'Untitled project')
  })

  it('creates the first project', () => {
    cy.intercept('GET', projectRequests, { body: [] })
    cy.intercept('POST', projectRequests, { statusCode: 201, body: scarf }).as('create')
    mountApp('/')
    cy.contains('button', 'New project').click()
    cy.wait('@create').its('request.body.sort_key').should('be.a', 'string').and('not.be.empty')
    cy.get('h1 input').should('have.value', 'Twill scarf')
  })

  it('says when creating fails, and can be tried again', () => {
    cy.intercept('GET', projectRequests, { body: [scarf] })
    cy.intercept('POST', projectRequests, {
      statusCode: 400,
      body: { message: 'Made-up failure' },
      delay: 200,
    })
    mountApp('/')
    cy.contains('button', 'New project').click()
    cy.contains('button', 'Creating…').should('be.disabled')
    cy.contains('[role=alert]', 'could not be created').should('be.visible')
    cy.contains('button', 'New project').should('be.enabled')
  })
})
