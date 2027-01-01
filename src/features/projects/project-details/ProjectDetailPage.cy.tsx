import {
  cardRequests,
  mountApp,
  projectRequests,
  weavingDetailRequests,
} from '../../../../cypress/support/mountApp'
import { CardKind } from '../../../enums/cardKind'
import { CardSection } from '../../../enums/cardSection'
import { Fiber } from '../../../enums/fiber'
import { ProjectStatus } from '../../../enums/projectStatus'
import { ProjectType } from '../../../enums/projectType'
import { WeavingKind } from '../../../enums/weavingKind'

const scarf = {
  id: 'scarf-id',
  type: ProjectType.weaving,
  status: ProjectStatus.planning,
  title: 'Twill scarf',
  sort_key: 'a0',
  summary: '',
  description: '',
  project_date: '2027-01-05',
  fiber: null,
  fiber_size: '',
  fiber_details: '',
  favorite: false,
  weaving_details: null,
}

const field = (label: string) => cy.contains('label', label).find('input, textarea, select')

beforeEach(() => {
  cy.intercept('GET', cardRequests, { body: [] })
})

const detailsButton = () => cy.contains('button', 'Details')

const openWithDetails = () => {
  mountApp('/projects/scarf-id')
  detailsButton().click()
}

describe('Edit project', () => {
  beforeEach(() => {
    cy.intercept('GET', projectRequests, { body: [scarf] })
    const savedScarf = { ...scarf, weaving_details: undefined }
    cy.intercept('PATCH', projectRequests, (request) => {
      Object.assign(savedScarf, request.body)
      request.reply({ body: savedScarf })
    }).as('save')
    let weavingDetails = { kind: WeavingKind.multiShaft }
    cy.intercept('POST', weavingDetailRequests, (request) => {
      weavingDetails = { ...weavingDetails, ...request.body }
      request.reply({ statusCode: 201, body: weavingDetails })
    }).as('saveWeaving')
  })

  it('starts with the details hidden, and shows and hides them', () => {
    mountApp('/projects/scarf-id')
    detailsButton().should('have.attr', 'aria-expanded', 'false')
    field('Title').should('be.visible')
    field('Summary').should('not.be.visible')
    detailsButton().click().should('have.attr', 'aria-expanded', 'true')
    field('Summary').should('be.visible')
    field('Kind').should('be.visible')
    detailsButton().click()
    field('Summary').should('not.be.visible')
  })

  it('saves only the fields that changed', () => {
    openWithDetails()
    field('Title').type(' in wool').blur()
    cy.wait('@save').its('request.body').should('deep.equal', { title: 'Twill scarf in wool' })
    cy.contains('[role=status]', /^Saved$/).should('be.visible')
    cy.title().should('contain', 'Twill scarf in wool')

    field('Summary').type('Warm')
    field('Description').type('For winter')
    field('Date').type('2027-02-01')
    field('Fiber').select('Wool')
    field('Size').type('8/2')
    field('Fiber Details').type('Undyed')
    cy.get('button[aria-label=Favorite]').click()
    cy.get('button[aria-label=Favorite]').should('have.attr', 'aria-pressed', 'true')
    cy.contains('[role=status]', /^Saved$/).should('be.visible')
    cy.get<{ request: { body: object } }[]>('@save.all').then((saves) => {
      expect(Object.assign({}, ...saves.map((save) => save.request.body))).to.deep.equal({
        title: 'Twill scarf in wool',
        summary: 'Warm',
        description: 'For winter',
        project_date: '2027-02-01',
        fiber: Fiber.wool,
        fiber_size: '8/2',
        fiber_details: 'Undyed',
        favorite: true,
      })
    })
  })

  it('creates the weaving details on the first edit, with the fields for the kind of weaving', () => {
    openWithDetails()
    field('Shafts').type('8').blur()
    cy.wait('@saveWeaving')
      .its('request.body')
      .should('deep.equal', { shafts: 8, project_id: 'scarf-id' })
    field('Kind').select('Tablet')
    cy.contains('label', 'Shafts').should('not.exist')
    field('Tablets').type('24')
    field('Holes per tablet').type('4')
    field('Structure').type('Threaded in')
    field('Kind').select('Tapestry')
    cy.contains('label', 'Tablets').should('not.exist')
    cy.contains('[role=status]', /^Saved$/).should('be.visible')
    cy.get<{ request: { body: object } }[]>('@saveWeaving.all').then((saves) => {
      expect(Object.assign({}, ...saves.map((save) => save.request.body))).to.deep.equal({
        project_id: 'scarf-id',
        shafts: 8,
        kind: WeavingKind.tapestry,
        tablet_count: 24,
        holes_per_tablet: 4,
        structure: 'Threaded in',
      })
    })
  })

  it('keeps every field in its place, whatever is chosen', () => {
    cy.viewport(1100, 700)
    openWithDetails()
    const positionOf = (label: string) =>
      field(label).then((input) => {
        const { left, top } = input.get(0).getBoundingClientRect()
        return { left, top }
      })
    positionOf('Size').then((sizePosition) => {
      positionOf('Fiber Details').then((detailsPosition) => {
        field('Fiber').select('Tencel/Bamboo')
        field('Structure').type(
          'A long name for a weaving structure that does not fit in its field',
        )
        field('Kind').select('Tablet')
        positionOf('Fiber Details').should('deep.equal', detailsPosition)
        positionOf('Size').should('deep.equal', sizePosition)
      })
    })
  })

  for (const width of [1100, 375])
    it(`keeps rows the same height for every kind of weaving, ${width} pixels wide`, () => {
      cy.viewport(width, 900)
      openWithDetails()
      const rowOfKind = () => field('Kind').closest('label').parent()
      const heightsOf = (elements: JQuery) =>
        elements.get().map((element) => element.getBoundingClientRect().height)
      const kindLabels = ['Multi-shaft', 'Inkle', 'Tablet', 'Tapestry']
      const fieldHeights = new Set<number>()
      for (const kindLabel of kindLabels) {
        field('Kind').select(kindLabel)
        rowOfKind()
          .children()
          .then((children) => {
            heightsOf(children).forEach((height) => fieldHeights.add(height))
          })
        if (width > 760)
          rowOfKind().then((row) => {
            heightsOf(row).forEach((height) => fieldHeights.add(height))
          })
      }
      cy.then(() => {
        expect([...fieldHeights]).to.have.length(1)
      })
    })

  it('keeps an edit that could not be saved after leaving the page, and retries it', () => {
    cy.intercept('PATCH', projectRequests, {
      statusCode: 400,
      body: { message: 'Made-up failure' },
    })
    openWithDetails()
    field('Summary').type('Warm').blur()
    cy.contains('[role=alert]', 'Not saved').should('be.visible')
    cy.contains('a', 'Back to projects').click()
    cy.contains('a', 'Twill scarf').click()
    detailsButton().click()
    field('Summary').should('have.value', 'Warm')
    cy.intercept('PATCH', projectRequests, { body: { ...scarf, summary: 'Warm' } })
    cy.contains('button', 'Retry').click()
    cy.contains('[role=status]', /^Saved$/).should('be.visible')
    field('Summary').should('have.value', 'Warm')
  })

  it('opens on the tab for its status, and changing the status opens that tab', () => {
    cy.intercept('GET', projectRequests, { body: [{ ...scarf, status: ProjectStatus.inProgress }] })
    openWithDetails()
    const selectedTab = () => cy.get('[role=tab][aria-selected=true]')
    selectedTab().should('have.text', 'Progress Log')
    cy.contains('[role=tab]', 'Planning').click()
    selectedTab().should('have.text', 'Planning')
    field('Status').should('have.value', ProjectStatus.inProgress)
    field('Status').select('Completed')
    selectedTab().should('have.text', 'Completed')
    cy.wait('@save').its('request.body').should('deep.equal', { status: ProjectStatus.completed })
    field('Summary').type('Warm').blur()
    cy.contains('[role=tab]', 'Planning').click()
    cy.contains('[role=status]', /^Saved$/).should('be.visible')
    selectedTab().should('have.text', 'Planning')
  })

  describe('While scrolling', () => {
    const topOf = (selector: string) =>
      cy.get(selector).then((element) => element.get(0).getBoundingClientRect().top)

    const openLongPage = (width: number, height: number) => {
      cy.viewport(width, height)
      openWithDetails()
      cy.get('[role=tabpanel]').then((panel) => {
        panel.css('height', 3000)
      })
      field('Summary').type('Warm').blur()
      cy.contains('[role=status]', /^Saved$/).should('be.visible')
    }

    for (const [width, height] of [
      [1100, 800],
      [1100, 560],
    ] as const)
      it(`moves only the tab content on a desktop, ${height} pixels tall`, () => {
        openLongPage(width, height)
        for (const selector of ['header', 'h1', 'textarea', '[role=tablist]'])
          topOf(selector).as(`before ${selector}`)
        cy.scrollTo(0, 1500)
        for (const selector of ['header', 'h1', 'textarea', '[role=tablist]'])
          cy.get(`@before ${selector}`).then((topBefore) => {
            topOf(selector).should('equal', topBefore)
          })
        topOf('[role=tabpanel]').should('be.lessThan', 0)
      })

    it('keeps a card that is in use below what is pinned', () => {
      cy.intercept('GET', cardRequests, {
        body: [
          {
            id: 'note-id',
            section: CardSection.brainstorming,
            kind: CardKind.note,
            body: 'Try a darker border.',
            sort_key: 'a0',
            photo: null,
            wif: null,
          },
        ],
      })
      openLongPage(1100, 800)
      cy.contains('li', 'Try a darker border.').find('button').first().focus()
      cy.get('[role=tablist]').then((tabList) => {
        const { bottom } = tabList.get(0).getBoundingClientRect()
        cy.contains('li', 'Try a darker border.').then((card) => {
          const { left, top } = card.get(0).getBoundingClientRect()
          cy.scrollTo(0, window.scrollY + top - bottom + 30)
          cy.document().should((page) => {
            expect(card.get(0).getBoundingClientRect().top).to.be.lessThan(bottom)
            expect(card.get(0).contains(page.elementFromPoint(left + 30, bottom - 10))).to.equal(
              false,
            )
          })
        })
      })
    })

    for (const [width, height] of [
      [375, 700],
      [850, 400],
    ] as const)
      it(`keeps only the back link and saving message on a phone, ${width} pixels wide`, () => {
        openLongPage(width, height)
        cy.scrollTo(0, 1500)
        for (const selector of ['h1', 'textarea', '[role=tablist]'])
          topOf(selector).should('be.lessThan', 0)
        cy.contains('a', 'Fiber Project Binder').then((link) => {
          expect(link.get(0).getBoundingClientRect().bottom).to.be.at.most(0)
        })
        topOf('header [role=status]').should('be.within', 0, 36)
        cy.contains('a', 'Back to projects').then((link) => {
          expect(link.get(0).getBoundingClientRect().top).to.equal(0)
        })
        // Fails if something covers it.
        cy.contains('a', 'Back to projects').click({ scrollBehavior: false })
        cy.contains('h1', 'My projects').should('be.visible')
      })
  })

  it('wraps a long title instead of cutting it off, and keeps it free of line breaks', () => {
    cy.viewport(375, 700)
    mountApp('/projects/scarf-id')
    const title = () => field('Title')
    title()
      .invoke('outerHeight')
      .then((oneLineHeight) => {
        title().type('{moveToEnd}{enter} in a very long pattern of undulating twill')
        title().should('have.value', 'Twill scarf in a very long pattern of undulating twill')
        title().should((box) => {
          expect(box.outerHeight()).to.be.greaterThan(Number(oneLineHeight) * 1.7)
          expect(box.get(0).scrollHeight).to.be.at.most(box.get(0).clientHeight + 1)
        })
      })
    title().type('{selectall}')
    title().then(() => {
      document.execCommand('insertText', false, 'Two\nlines')
    })
    title().should('have.value', 'Two lines')
  })

  it('makes the description taller as its text grows, up to four lines', () => {
    cy.viewport(1100, 900)
    openWithDetails()
    field('Description').type('{selectall}One')
    field('Description')
      .invoke('outerHeight')
      .then((oneLineHeight) => {
        field('Description').type('{enter}two{enter}three{enter}four{enter}{enter}')
        field('Description').should('have.value', 'One\ntwo\nthree\nfour')
        field('Description')
          .invoke('outerHeight')
          .should('be.closeTo', Number(oneLineHeight) + 3 * 21, 1)
      })
  })

  it('takes four lines of description in a short window too, and scrolls them', () => {
    cy.viewport(1100, 600)
    openWithDetails()
    field('Description').type('{selectall}One{enter}two{enter}three{enter}four{enter}')
    field('Description').should('have.value', 'One\ntwo\nthree\nfour')
    field('Description').invoke('outerHeight').should('be.lessThan', 60)
  })

  it('shows no weaving fields for another type of project', () => {
    cy.intercept('GET', projectRequests, {
      body: [{ ...scarf, type: ProjectType.dyeing, dyes: [], dyeing_steps: [] }],
    })
    openWithDetails()
    field('Fiber').should('be.visible')
    cy.contains('label', 'Kind').should('not.exist')
  })
})

describe('Delete project', () => {
  beforeEach(() => {
    cy.intercept('GET', projectRequests, { body: [scarf] })
    mountApp('/projects/scarf-id')
    cy.contains('section', 'Delete this project').contains('button', 'Delete project').click()
    cy.contains('dialog', 'Delete “Twill scarf”?').should('contain', 'cannot be undone')
  })

  it('deletes after confirming, then shows the list without it', () => {
    cy.intercept('DELETE', projectRequests, { statusCode: 204 }).as('delete')
    cy.intercept('GET', projectRequests, { body: [] })
    cy.contains('dialog button', 'Delete project').click()
    cy.wait('@delete').its('request.query.id').should('equal', 'eq.scarf-id')
    cy.contains('h1', 'My projects').should('be.visible')
    cy.contains('No projects yet.').should('be.visible')
  })

  it('says when deleting fails', () => {
    cy.intercept('DELETE', projectRequests, {
      statusCode: 400,
      body: { message: 'Made-up failure' },
    })
    cy.contains('dialog button', 'Delete project').click()
    cy.contains('dialog [role=alert]', 'could not be deleted').should('be.visible')
  })
})
