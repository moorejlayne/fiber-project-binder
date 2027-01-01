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
  makeNote('border', CardSection.brainstorming, 'Try a darker border.'),
  makeNote('fringe', CardSection.brainstorming, 'Twist the fringe.', 'a1'),
  makeNote('sketch', CardSection.brainstorming, 'Diamonds in the middle.', 'a2'),
  makeNote('final', CardSection.finalNotes, 'Eight shafts.'),
  makeNote('progress', CardSection.progress, 'Fixed the tension.'),
  makeNote('completed', CardSection.completed, 'The hem is wavy.'),
]

/** The innermost section with this title, inside another section if one is given. */
const section = (title: string, outerTitle?: string) =>
  (outerTitle ? cy.contains('section', outerTitle) : cy.get('[role=tabpanel]'))
    .contains('h2, h3', title)
    .closest('section')

const notesIn = (title: string, outerTitle?: string) =>
  section(title, outerTitle).find('button[aria-label^="Open note"]')

const openNote = (index: number) => {
  notesIn('Brainstorming').eq(index).click()
  return cy.get('dialog textarea')
}
const closeNote = () => cy.contains('dialog button', 'Close').click()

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
    section('Brainstorming').contains('h3', 'Notes').should('not.exist')
    notesIn('Brainstorming').should('have.length', 3)
    notesIn('Brainstorming').eq(0).should('have.text', 'Try a darker border.')
    notesIn('Brainstorming').eq(2).should('have.text', 'Diamonds in the middle.')
    notesIn('Notes', 'Final Design').should('have.length', 1).and('have.text', 'Eight shafts.')
    cy.contains('[role=tab]', 'Progress Log').click()
    cy.get('[role=tabpanel]').find('h2, h3').should('have.length', 1).and('have.text', 'Notes')
    cy.get('[role=tabpanel] button[aria-label^="Open note"]')
      .should('have.length', 1)
      .and('have.text', 'Fixed the tension.')
    cy.contains('[role=tab]', 'Completed').click()
    notesIn('Notes').should('have.length', 1).and('have.text', 'The hem is wavy.')
  })

  it('saves a note as it is edited, and keeps an edit that failed on another tab', () => {
    mountApp('/projects/scarf-id')
    openNote(2).should('have.value', 'Diamonds in the middle.').and('have.focus')
    cy.get('dialog textarea').type('{moveToEnd} And a border.')
    closeNote()
    cy.wait('@save').then(({ request }) => {
      expect(request.query.id).to.equal('eq.sketch')
      expect(request.body).to.deep.equal({ body: 'Diamonds in the middle. And a border.' })
    })
    cy.contains('[role=status]', /^Saved$/).should('be.visible')

    cy.intercept('PATCH', cardRequests, { statusCode: 400, body: { message: 'Made-up failure' } })
    openNote(2).type('{selectall}Stars')
    cy.get('dialog').trigger('cancel')
    cy.contains('[role=alert]', 'Not saved').should('be.visible')
    cy.contains('[role=tab]', 'Completed').click()
    cy.contains('[role=tab]', 'Planning').click()
    notesIn('Brainstorming').eq(2).should('have.text', 'Stars')
  })

  it('adds a blank note after the last one, ready to type in', () => {
    cy.intercept('POST', cardRequests, (request) => {
      request.reply({ statusCode: 201, body: { ...request.body, body: '' }, delay: 100 })
    }).as('add')
    mountApp('/projects/scarf-id')
    section('Brainstorming').contains('button', 'Add note').click()
    section('Brainstorming').contains('button', 'Adding…').should('be.disabled')
    cy.wait('@add')
      .its('request.body')
      .then((card) => {
        expect(card).to.include({
          project_id: 'scarf-id',
          section: CardSection.brainstorming,
          kind: CardKind.note,
        })
        expect(card.sort_key > 'a2').to.equal(true)
      })
    notesIn('Brainstorming').should('have.length', 4)
    cy.get('dialog textarea').should('have.value', '').and('have.focus')
    notesIn('Brainstorming').eq(3).should('have.text', 'Write a note…')
    notesIn('Notes', 'Final Design').should('have.length', 1)
  })

  it('does not keep a new note that is closed while blank, but keeps an older one', () => {
    let addedCard: object
    cy.intercept('POST', cardRequests, (request) => {
      addedCard = { ...request.body, body: '' }
      request.reply({ statusCode: 201, body: addedCard })
    })
    cy.intercept('PATCH', cardRequests, (request) => {
      addedCard = { ...addedCard, ...request.body }
      request.reply({ body: addedCard })
    })
    cy.intercept('DELETE', cardRequests, { statusCode: 204 }).as('delete')
    mountApp('/projects/scarf-id')
    const addNote = () => section('Brainstorming').contains('button', 'Add note').click()
    addNote()
    cy.get('dialog textarea').type('  ')
    closeNote()
    cy.wait('@delete')
    notesIn('Brainstorming').should('have.length', 3)

    addNote()
    cy.get('dialog textarea').type('Fringe')
    closeNote()
    notesIn('Brainstorming').eq(3).should('have.text', 'Fringe')
    openNote(3).clear()
    closeNote()
    notesIn('Brainstorming').eq(3).should('have.text', 'Write a note…')
    cy.get('@delete.all').should('have.length', 1)
  })

  it('adds the first note of a section, and says when adding fails', () => {
    cy.intercept('GET', cardRequests, { body: [] })
    cy.intercept('POST', cardRequests, { statusCode: 400, body: { message: 'Made-up failure' } })
    mountApp('/projects/scarf-id')
    section('Brainstorming').contains('button', 'Add note').click()
    section('Brainstorming').contains('[role=alert]', 'could not be added').should('be.visible')
    cy.intercept('POST', cardRequests, (request) => {
      request.reply({ statusCode: 201, body: { ...request.body, body: '' } })
    })
    section('Brainstorming').contains('button', 'Add note').click()
    cy.get('dialog textarea').should('be.visible')
    notesIn('Brainstorming').should('have.length', 1).and('have.text', 'Write a note…')
    section('Brainstorming').find('[role=alert]').should('not.exist')
  })

  it('deletes a note after confirming', () => {
    cy.intercept('DELETE', cardRequests, { statusCode: 400, body: { message: 'Made-up failure' } })
    mountApp('/projects/scarf-id')
    section('Brainstorming').find('button[aria-label="Delete note"]').first().click()
    cy.contains('dialog', 'Delete this note?').contains('button', 'Delete note').click()
    cy.contains('dialog [role=alert]', 'could not be deleted').should('be.visible')
    cy.intercept('DELETE', cardRequests, { statusCode: 204 }).as('delete')
    cy.contains('dialog button', 'Delete note').click()
    cy.wait('@delete').its('request.query.id').should('equal', 'eq.border')
    cy.get('dialog').should('not.exist')
    notesIn('Brainstorming')
      .should('have.length', 2)
      .first()
      .should('have.text', 'Twist the fringe.')
  })

  it('keeps its height, and shows all of a long note in a box that scrolls', () => {
    mountApp('/projects/scarf-id')
    notesIn('Brainstorming')
      .eq(2)
      .invoke('outerHeight')
      .then((height) => {
        openNote(2).type(`{moveToEnd}${'{enter}line'.repeat(40)}`, { delay: 0 })
        closeNote()
        notesIn('Brainstorming').eq(2).invoke('outerHeight').should('equal', height)
      })
    openNote(2).should((box) => {
      expect(box.get(0).scrollHeight).to.be.greaterThan(box.get(0).clientHeight)
      expect(box.get(0).scrollTop).to.equal(0)
    })
  })

  it('opens without the keyboard on a phone', () => {
    cy.stub(window, 'matchMedia')
      .callThrough()
      .withArgs('(pointer: coarse)')
      .returns({ matches: true })
    mountApp('/projects/scarf-id')
    openNote(2).should('be.visible').and('not.have.focus')
  })

  it('says when the notes cannot be loaded', () => {
    cy.intercept('GET', cardRequests, { statusCode: 400, body: { message: 'Made-up failure' } })
    mountApp('/projects/scarf-id')
    cy.contains('[role=tabpanel] [role=alert]', 'could not be loaded').should('be.visible')
  })

  describe('While moving a note', () => {
    const brainstormingNotes = (...bodies: string[]) =>
      bodies.map((body, index) =>
        makeNote(`note-${index}`, CardSection.brainstorming, body, `a${index}`),
      )

    const showNotes = (notes: ReturnType<typeof makeNote>[]) => {
      const savedNotes = new Map(notes.map((note) => [note.id, note]))
      cy.intercept('GET', cardRequests, { body: notes })
      cy.intercept('PATCH', cardRequests, (request) => {
        const id = String(request.query.id).replace('eq.', '')
        savedNotes.set(id, { ...savedNotes.get(id), ...request.body })
        request.reply({ body: savedNotes.get(id) })
      }).as('save')
      mountApp('/projects/scarf-id')
    }

    /** Waits for the description, which the library adds once the grip can be used. */
    const grip = (index: number) =>
      cy.get('button[aria-label="Move note"][aria-describedby]').eq(index)

    const { SPACE, LEFT, ESC } = Cypress.Keyboard.Keys

    const shouldBeInOrder = (...bodies: string[]) =>
      notesIn('Brainstorming').should(($boxes) => {
        const shownBodies = $boxes.toArray().map((box) => box.textContent)
        expect(shownBodies).to.deep.equal(bodies)
      })

    /** What a screen reader hears. Waiting for it also gives each step time to finish. */
    const shouldAnnounce = (message: string) => cy.contains('[aria-live]', message).should('exist')

    it('saves the new place after dragging, and keeps unsaved text', () => {
      showNotes(brainstormingNotes('One', 'Two', 'Three'))
      openNote(0).type('{moveToEnd}!')
      closeNote()
      grip(0).trigger('pointerdown', {
        button: 0,
        isPrimary: true,
        pointerId: 1,
        eventConstructor: 'PointerEvent',
      })
      grip(2).then(($grip) => {
        const { x, y } = ($grip[0] as HTMLElement).getBoundingClientRect()
        for (const distance of [60, 30, 0])
          cy.document().trigger('pointermove', {
            clientX: x + 8 - distance,
            clientY: y + 8,
            isPrimary: true,
            eventConstructor: 'PointerEvent',
            pointerId: 1,
          })
      })
      shouldAnnounce('Moved to position 3.')
      cy.document().trigger('pointerup', {
        isPrimary: true,
        pointerId: 1,
        eventConstructor: 'PointerEvent',
      })
      shouldBeInOrder('Two', 'Three', 'One!')
      cy.contains('[role=status]', 'Saved')
      cy.get('@save.all').then((saves) => {
        const requests = saves as unknown as { request: { body: object } }[]
        const saved = Object.assign({}, ...requests.map(({ request }) => request.body))
        expect(saved).to.deep.equal({ body: 'One!', sort_key: 'a3' })
      })
      shouldBeInOrder('Two', 'Three', 'One!')
    })

    it('moves with the arrow keys, and stays in place when canceled', () => {
      showNotes(brainstormingNotes('One', 'Two', 'Three'))
      grip(2).focus()
      cy.press(SPACE)
      shouldAnnounce('Picked up from position 3.')
      cy.press(LEFT)
      shouldAnnounce('Moved to position 2.')
      cy.press(SPACE)
      shouldAnnounce('Dropped at position 2.')
      shouldBeInOrder('One', 'Three', 'Two')
      cy.wait('@save').its('request.body').should('deep.equal', { sort_key: 'a0V' })
      cy.focused().should('have.attr', 'aria-label', 'Move note')
      cy.press(SPACE)
      shouldAnnounce('Picked up from position 2.')
      cy.press(LEFT)
      shouldAnnounce('Moved to position 1.')
      cy.press(ESC)
      shouldAnnounce('Move canceled.')
      shouldBeInOrder('One', 'Three', 'Two')
    })

    it('moves past notes that share a sort key', () => {
      const [first, second, third] = brainstormingNotes('One', 'Two', 'Three')
      showNotes([first!, { ...second!, sort_key: 'a0' }, third!])
      grip(2).focus()
      cy.press(SPACE)
      shouldAnnounce('Picked up from position 3.')
      cy.press(LEFT)
      shouldAnnounce('Moved to position 2.')
      cy.press(SPACE)
      cy.wait('@save').its('request.body').should('deep.equal', { sort_key: 'a1' })
    })

    it('has no grip on the only note of a section', () => {
      showNotes(brainstormingNotes('One'))
      notesIn('Brainstorming').should('have.length', 1)
      cy.get('button[aria-label="Move note"]').should('not.exist')
    })
  })
})
