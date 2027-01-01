import { makeYarn } from '../../../../cypress/support/madeUpYarn'
import { libraryRequests, mountApp, saveYarnRequests } from '../../../../cypress/support/mountApp'
import { pickColor } from '../../../../cypress/support/pickColor'
import { Fiber } from '../../../enums/fiber'
import { YarnOrigin } from '../../../enums/yarnOrigin'
import type { LibraryYarn } from '../api/libraryQueries'

const usedTwice = [{ project_id: 'scarf-id' }, { project_id: 'scarf-id' }, { project_id: 'rug-id' }]
const indigo = makeYarn('Indigo', { project_yarns: usedTwice, notes: 'Approximate.' })
const sage = makeYarn('Sage', { origin: YarnOrigin.custom, brand: '', line: 'Handspun' })

const showLibrary = (...yarns: LibraryYarn[]) => {
  cy.intercept('GET', libraryRequests, { body: yarns }).as('load')
  mountApp('/yarn-library')
  cy.wait('@load')
}
const card = (name: string) => cy.contains('li', name)
const editButton = '[aria-label="Edit yarn"]'
const deleteButton = '[aria-label="Delete yarn"]'
const field = (label: string | RegExp) =>
  cy.contains('dialog label', label).find('input, select, textarea')
const pressInDialog = (label: string) => cy.contains('dialog button', label).click()

describe('Custom yarns', () => {
  it('are grouped by brand, and show their line and how many projects use them', () => {
    showLibrary(
      { ...sage, project_yarns: usedTwice },
      makeYarn('Moss', { origin: YarnOrigin.custom, project_yarns: [{ project_id: 'rug-id' }] }),
    )
    cy.contains('h2', 'Custom yarns (2)')
    cy.contains('section', 'No brand').should('contain', 'Handspun')
    card('Sage').should('contain', 'Used in 2 projects')
    card('Moss').should('contain', 'Used in 1 project')
  })

  it('marks the name and the fiber when they are missing, but not before', () => {
    showLibrary()
    cy.intercept('POST', libraryRequests, cy.spy().as('add'))
    cy.contains('button', 'Add custom yarn').click()
    cy.contains('dialog', '* Required')
    cy.get('dialog :user-invalid').should('not.exist')
    pressInDialog('Add yarn')
    cy.get('dialog :user-invalid').should('have.length', 2)
    field('Name').should('have.focus')
    field('Fiber').select('Wool')
    // Spaces are not a name.
    field('Name').type('  ')
    field('Brand').focus()
    pressInDialog('Add yarn')
    field('Name').should('have.focus')
    cy.get('dialog :user-invalid').should('have.length', 1)
    cy.get('@add').should('not.have.been.called')
  })

  it('adds one once it has a name and a fiber', () => {
    showLibrary()
    cy.intercept('POST', libraryRequests, { statusCode: 201, delay: 100 }).as('add')
    cy.contains('button', 'Add custom yarn').click()
    cy.focused().type('Sage from stash')
    field('Fiber').select('Wool')
    field('Size').type('DK')
    field('Brand').type('Mill')
    field(/^Line$/).type('Handspun')
    field('Number').type('7')
    field('Notes').type('A gift')
    pickColor('#7c8b6f')
    pressInDialog('Add yarn')
    cy.contains('button', 'Saving…').should('be.disabled')
    cy.get('dialog').trigger('cancel')
    cy.get('dialog').should('be.visible')
    cy.wait('@add').then(({ request }) => {
      expect(request.body.id).to.match(/^[0-9a-f-]{36}$/)
      expect(request.body).to.deep.equal({
        id: request.body.id,
        origin: YarnOrigin.custom,
        brand: 'Mill',
        line: 'Handspun',
        color_name: 'Sage from stash',
        color_number: '7',
        hex: '#7C8B6F',
        fiber: Fiber.wool,
        size: 'DK',
        notes: 'A gift',
      })
    })
    cy.get('dialog').should('not.exist')
    cy.wait('@load')
  })

  it('keeps what was typed when saving fails, and tries again with the same id', () => {
    showLibrary()
    cy.intercept('POST', libraryRequests, { statusCode: 400, body: {} }).as('add')
    cy.contains('button', 'Add custom yarn').click()
    field('Name').type('Sage')
    field('Fiber').select('Wool')
    pressInDialog('Add yarn')
    cy.contains('dialog [role=alert]', 'could not be saved').should('be.visible')
    field('Name').should('have.value', 'Sage')
    pressInDialog('Add yarn')
    cy.wait(['@add', '@add']).then(([first, second]) => {
      expect(second!.request.body.id).to.equal(first!.request.body.id)
    })
    pressInDialog('Cancel')
    cy.get('dialog').should('not.exist')
  })
})

describe('Editing a yarn', () => {
  beforeEach(() => {
    cy.intercept('POST', saveYarnRequests, { body: '"saved-id"' }).as('save')
  })

  it('saves an edited catalog yarn as a custom one, and can move its projects to it', () => {
    showLibrary(indigo)
    cy.contains('h4 button', 'Cotton 8/2').click()
    card('Indigo').find(editButton).click()
    cy.contains('dialog', 'The catalog yarn stays as it is.')
    cy.contains('dialog', 'Save as a new yarn').should('not.exist')
    field('Notes').should('have.value', 'Approximate.').clear()
    field('Name').type(' deep')
    field('Also update the 2 projects').check()
    pressInDialog('Save as new custom yarn')
    cy.wait('@save')
      .its('request.body')
      .then((body) => {
        expect(body).to.include({ yarn_id: indigo.id, save_as_new: true, propagate: true })
        expect(body.new_id).to.match(/^[0-9a-f-]{36}$/)
        expect(body.fields).to.include({ color_name: 'Indigo deep', notes: null })
      })
    cy.get('dialog').should('not.exist')
    cy.wait('@load')
  })

  it('changes a custom yarn in place, or keeps it and saves another', () => {
    showLibrary({ ...sage, project_yarns: usedTwice })
    card('Sage').find(editButton).click()
    cy.contains('dialog', 'no longer follows the library')
    field('Also update').check()
    cy.contains('dialog', 'no longer follows the library').should('not.exist')
    field('Also update').uncheck()
    cy.contains('dialog button', /^Save$/).click()
    cy.wait('@save').its('request.body').should('include', { save_as_new: false, propagate: false })
    card('Sage').find(editButton).click()
    field('Save as a new yarn').check()
    cy.contains('dialog', 'no longer follows the library').should('not.exist')
    pressInDialog('Save as new custom yarn')
    cy.wait('@save').its('request.body').should('include', { save_as_new: true })
  })
})

describe('Deleting a yarn', () => {
  it('erases a custom yarn after asking', () => {
    showLibrary(sage)
    cy.intercept('DELETE', libraryRequests, { statusCode: 204 }).as('delete')
    card('Sage').find(deleteButton).click()
    cy.contains('dialog', 'Delete Sage?')
      .should('contain', 'This cannot be undone.')
      .and('not.contain', 'project')
    pressInDialog('Delete yarn')
    cy.wait('@delete').its('request.query.id').should('equal', `eq.${sage.id}`)
    cy.wait('@load')
  })

  it('hides a catalog yarn, and says when that fails', () => {
    showLibrary(indigo)
    cy.intercept('PATCH', libraryRequests, { statusCode: 400, body: {} }).as('hide')
    cy.contains('h4 button', 'Cotton 8/2').click()
    card('Indigo').find(deleteButton).click()
    cy.contains('dialog', 'The 2 projects using it will keep a copy.')
    cy.contains('dialog', 'A later import can bring it back.')
    pressInDialog('Delete yarn')
    cy.wait('@hide')
      .its('request.body.hidden_at')
      .should('match', /^\d{4}-/)
    cy.contains('dialog [role=alert]', 'could not be deleted').should('be.visible')
  })
})
