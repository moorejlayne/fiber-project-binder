import { cardRequests, mountApp, projectRequests } from '../../../../../cypress/support/mountApp'
import { CardKind } from '../../../../enums/cardKind'
import { CardSection } from '../../../../enums/cardSection'
import { ProjectStatus } from '../../../../enums/projectStatus'
import { ProjectType } from '../../../../enums/projectType'

const scarf = {
  id: 'scarf-id',
  type: ProjectType.weaving,
  status: ProjectStatus.planning,
  title: 'Twill scarf',
  summary: '',
  description: '',
  project_date: null,
  fiber: null,
  fiber_size: '',
  fiber_details: '',
  favorite: false,
  weaving_details: null,
}

const makeNote = (id: string, section: CardSection, body: string, sortKey = 'a0') => ({
  id,
  section,
  kind: CardKind.note,
  body,
  sort_key: sortKey,
})

const cards = [
  makeNote('border', CardSection.brainstormNotes, 'Try a darker border.'),
  makeNote('fringe', CardSection.brainstormNotes, 'Twist the fringe.', 'a1'),
  makeNote('sketch', CardSection.sketches, 'Diamonds in the middle.'),
  makeNote('final', CardSection.finalNotes, 'Eight shafts.'),
  makeNote('progress', CardSection.progressNotes, 'Fixed the tension.'),
  makeNote('completed', CardSection.completedNotes, 'The hem is wavy.'),
]

/** The innermost section with this title, inside another section if one is given. */
const section = (title: string, outerTitle?: string) =>
  (outerTitle ? cy.contains('section', outerTitle) : cy.get('[role=tabpanel]'))
    .contains('h2, h3', title)
    .closest('section')

const notesIn = (title: string, outerTitle?: string) => section(title, outerTitle).find('textarea')

describe('Note cards', () => {
  beforeEach(() => {
    cy.viewport(1100, 900)
    cy.intercept('GET', projectRequests, { body: [scarf] })
    cy.intercept('GET', cardRequests, { body: cards }).as('load')
    cy.intercept('PATCH', cardRequests, (request) => {
      const id = String(request.query.id).replace('eq.', '')
      request.reply({ body: { ...cards.find((card) => card.id === id), ...request.body } })
    }).as('save')
  })

  it('shows each note in its own section and tab', () => {
    mountApp('/projects/scarf-id')
    cy.wait('@load').its('request.query').should('include', {
      project_id: 'eq.scarf-id',
      order: 'sort_key.asc',
    })
    notesIn('Notes', 'Brainstorming').should('have.length', 2)
    notesIn('Notes', 'Brainstorming').eq(0).should('have.value', 'Try a darker border.')
    notesIn('Sketches').should('have.length', 1).and('have.value', 'Diamonds in the middle.')
    notesIn('Notes', 'Final Design').should('have.length', 1).and('have.value', 'Eight shafts.')
    cy.contains('[role=tab]', 'Progress Log').click()
    notesIn('Notes').should('have.length', 1).and('have.value', 'Fixed the tension.')
    cy.contains('[role=tab]', 'Completed').click()
    notesIn('Notes').should('have.length', 1).and('have.value', 'The hem is wavy.')
  })

  it('saves a note as it is edited, and keeps an edit that failed on another tab', () => {
    mountApp('/projects/scarf-id')
    notesIn('Sketches').type(' And a border.').blur()
    cy.wait('@save').then(({ request }) => {
      expect(request.query.id).to.equal('eq.sketch')
      expect(request.body).to.deep.equal({ body: 'Diamonds in the middle. And a border.' })
    })
    cy.contains('[role=status]', /^Saved$/).should('be.visible')

    cy.intercept('PATCH', cardRequests, { statusCode: 400, body: { message: 'Made-up failure' } })
    notesIn('Sketches').type('{selectall}Stars').blur()
    cy.contains('[role=alert]', 'Not saved').should('be.visible')
    cy.contains('[role=tab]', 'Completed').click()
    cy.contains('[role=tab]', 'Planning').click()
    notesIn('Sketches').should('have.value', 'Stars')
  })

  it('adds a blank note after the last one, ready to type in', () => {
    cy.intercept('POST', cardRequests, (request) => {
      request.reply({ statusCode: 201, body: { ...request.body, body: '' }, delay: 100 })
    }).as('add')
    mountApp('/projects/scarf-id')
    section('Notes', 'Brainstorming').contains('button', 'Add note').click()
    section('Notes', 'Brainstorming').contains('button', 'Adding…').should('be.disabled')
    cy.wait('@add')
      .its('request.body')
      .then((card) => {
        expect(card).to.include({
          project_id: 'scarf-id',
          section: CardSection.brainstormNotes,
          kind: CardKind.note,
        })
        expect(card.sort_key > 'a1').to.equal(true)
      })
    notesIn('Notes', 'Brainstorming').should('have.length', 3)
    notesIn('Notes', 'Brainstorming').eq(2).should('have.value', '').and('have.focus')
    notesIn('Notes', 'Final Design').should('have.length', 1)
  })

  it('adds the first note of a section, and says when adding fails', () => {
    cy.intercept('GET', cardRequests, { body: [] })
    cy.intercept('POST', cardRequests, { statusCode: 400, body: { message: 'Made-up failure' } })
    mountApp('/projects/scarf-id')
    section('Sketches').contains('button', 'Add note').click()
    section('Sketches').contains('[role=alert]', 'could not be added').should('be.visible')
    cy.intercept('POST', cardRequests, (request) => {
      request.reply({ statusCode: 201, body: { ...request.body, body: '' } })
    })
    section('Sketches').contains('button', 'Add note').click()
    notesIn('Sketches').should('have.length', 1)
    section('Sketches').find('[role=alert]').should('not.exist')
  })

  it('deletes a note after confirming', () => {
    cy.intercept('DELETE', cardRequests, { statusCode: 400, body: { message: 'Made-up failure' } })
    mountApp('/projects/scarf-id')
    section('Notes', 'Brainstorming').find('button[aria-label="Delete note"]').first().click()
    cy.contains('dialog', 'Delete this note?').contains('button', 'Delete note').click()
    cy.contains('dialog [role=alert]', 'could not be deleted').should('be.visible')
    cy.intercept('DELETE', cardRequests, { statusCode: 204 }).as('delete')
    cy.contains('dialog button', 'Delete note').click()
    cy.wait('@delete').its('request.query.id').should('equal', 'eq.border')
    cy.get('dialog').should('not.exist')
    notesIn('Notes', 'Brainstorming')
      .should('have.length', 1)
      .and('have.value', 'Twist the fringe.')
  })

  it('keeps its height and scrolls, without an outline, and shows the start when left', () => {
    mountApp('/projects/scarf-id')
    notesIn('Sketches')
      .invoke('outerHeight')
      .then((height) => {
        notesIn('Sketches').type('{enter}line'.repeat(8))
        notesIn('Sketches').invoke('outerHeight').should('equal', height)
      })
    notesIn('Sketches').should('have.focus').and('have.css', 'outline-style', 'none')
    notesIn('Sketches').scrollTo('bottom')
    notesIn('Sketches').invoke('scrollTop').should('be.greaterThan', 0)
    notesIn('Sketches').blur()
    notesIn('Sketches').invoke('scrollTop').should('equal', 0)
    // As when a trackpad's scrolling glides on.
    notesIn('Sketches').scrollTo('bottom')
    notesIn('Sketches').invoke('scrollTop').should('equal', 0)
  })

  it('says when the notes cannot be loaded', () => {
    cy.intercept('GET', cardRequests, { statusCode: 400, body: { message: 'Made-up failure' } })
    mountApp('/projects/scarf-id')
    cy.contains('[role=tabpanel] [role=alert]', 'could not be loaded').should('be.visible')
  })
})
