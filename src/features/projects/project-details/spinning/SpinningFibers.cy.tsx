import { scarf } from '../../../../../cypress/support/madeUpProject'
import {
  cardRequests,
  mountApp,
  projectRequests,
  spinningDetailRequests,
  spinningFiberRequests,
} from '../../../../../cypress/support/mountApp'
import { ProjectType } from '../../../../enums/projectType'
import { defaultSpinningDetails } from '../../api/spinning/spinningSaving'

const corriedale = { id: 'corriedale-id', name: 'Corriedale', weight_oz: 4, sort_key: 'a0' }
const silk = { id: 'silk-id', name: 'Silk', weight_oz: 1.5, sort_key: 'a1' }

const field = (label: string) => cy.contains('label', label).find('input')
const fiberRow = (index: number) =>
  cy.get('[role=group][aria-label="Fibers"] button[aria-label="Remove fiber"]').eq(index).parent()

const openProject = (project: object = {}) => {
  cy.viewport(1100, 900)
  cy.intercept('GET', projectRequests, {
    body: [
      { ...scarf, type: ProjectType.spinning, spinning_fibers: [silk, corriedale], ...project },
    ],
  })
  cy.intercept('GET', cardRequests, { body: [] })
  mountApp('/projects/scarf-id')
  cy.contains('button', 'Details').click()
}

describe('The yarn of a spinning project', () => {
  it('is saved as it is edited', () => {
    let savedDetails = { ...defaultSpinningDetails, ply: '2-ply' }
    cy.intercept('POST', spinningDetailRequests, (request) => {
      savedDetails = { ...savedDetails, ...request.body }
      request.reply({ body: savedDetails })
    }).as('save')
    openProject({ spinning_details: savedDetails })
    cy.contains('label', 'Fiber Details').should('not.exist')
    field('Ply').should('have.value', '2-ply').clear().type('Chain')
    field('Type of spinning').type('Long draw')
    field('Singles thickness').type('30 wpi')
    field('Yarn thickness').type('14 wpi')
    field('Color').type('Rust')
    field('Yards').type('220.5')
    cy.contains('[role=status]', 'Saved').then(() => {
      expect(savedDetails).to.include({
        ply: 'Chain',
        spinning_type: 'Long draw',
        singles_thickness: '30 wpi',
        yarn_thickness: '14 wpi',
        color: 'Rust',
        yardage_yd: 220.5,
      })
    })
  })

  it('has only notes and images in Planning', () => {
    openProject()
    cy.get('[role=tabpanel]').find('h2, h3').should('have.length', 1).and('have.text', 'Notes')
    cy.get('[role=tabpanel]').contains('button', 'Add note')
    cy.get('[role=tabpanel]').contains('button', /^\+ Add or drop images$/)
  })
})

describe('Fibers', () => {
  it('are listed in order, and add up as they are edited', () => {
    cy.intercept('PATCH', spinningFiberRequests, { statusCode: 204 }).as('save')
    openProject()
    fiberRow(0).find('input').eq(0).should('have.value', 'Corriedale')
    fiberRow(1).find('input').eq(0).should('have.value', 'Silk')
    cy.contains('Total 5.5 oz')
    fiberRow(1).find('input').eq(1).clear().type('2')
    cy.contains('Total 6 oz')
    cy.wait('@save').then(({ request }) => {
      expect(request.query.id).to.equal('eq.silk-id')
      expect(request.body).to.deep.equal({ weight_oz: 2 })
    })
    cy.contains('[role=status]', /^Saved$/)
    fiberRow(1).find('input').eq(1).should('have.value', '2')
  })

  it('have room between the name, the ounces and the unit', () => {
    openProject()
    fiberRow(0).then((row) => {
      const boxOf = (selector: string) => row.find(selector).get(0)!.getBoundingClientRect()
      const ounces = boxOf('input[type=number]')
      expect(ounces.left - boxOf('input[type=text]').right).to.be.at.least(8)
      expect(boxOf('span:contains(oz)').left - ounces.right).to.be.within(2, 6)
    })
  })

  it('can be added, ready to type in, and says when that fails', () => {
    cy.intercept('POST', spinningFiberRequests, { statusCode: 400, body: {} })
    openProject()
    cy.contains('button', 'Add fiber').click()
    cy.contains('[role=alert]', 'could not be added').then(() => {
      cy.intercept('POST', spinningFiberRequests, { statusCode: 201 }).as('add')
    })
    cy.contains('button', 'Add fiber').click()
    cy.wait('@add').its('request.body').should('include', {
      project_id: 'scarf-id',
      sort_key: 'a2',
    })
    fiberRow(2).find('input').eq(0).should('have.focus').and('have.value', '')
    cy.intercept('PATCH', spinningFiberRequests, { statusCode: 204 }).as('save')
    fiberRow(2).find('input').eq(0).type('Alpaca')
    cy.wait('@save').its('request.body').should('deep.equal', { name: 'Alpaca' })
  })

  it('can be removed after confirming', () => {
    cy.intercept('DELETE', spinningFiberRequests, { statusCode: 204 }).as('delete')
    openProject()
    fiberRow(0).find('button').click()
    cy.contains('dialog', 'Remove Corriedale?').contains('button', 'Remove fiber').click()
    cy.wait('@delete').its('request.query.id').should('equal', 'eq.corriedale-id')
    cy.get('dialog').should('not.exist')
    fiberRow(0).find('input').eq(0).should('have.value', 'Silk')
    // One fiber is its own total.
    cy.contains('Total').should('not.exist')
  })
})
