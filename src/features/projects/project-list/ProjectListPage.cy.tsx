import {
  cardRequests,
  mountApp,
  projectRequests,
  storageRequests,
  weavingDetailRequests,
  wifRequests,
} from '../../../../cypress/support/mountApp'
import { twillWif } from '../../../../cypress/support/madeUpWif'
import { DyeType } from '../../../enums/dyeType'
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
  summary: 'Warm and light',
  project_date: '2027-01-05',
  fiber: Fiber.wool,
  favorite: false,
  weaving_details: { kind: WeavingKind.multiShaft, shafts: 8, holes_per_tablet: null },
}

const createProject = (type: string) => {
  cy.contains('button', 'New project').click()
  cy.contains('dialog button', type).click()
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
    createProject('Weaving')
    cy.wait('@create')
      .its('request.body')
      .then((project) => {
        expect(project).to.include({ type: ProjectType.weaving, project_date: '2027-01-05' })
        expect(project.id).to.match(/^[0-9a-f-]{36}$/)
        expect(project.sort_key < scarf.sort_key).to.equal(true)
      })
    cy.get('h1 textarea')
      .should('have.value', '')
      .and('have.attr', 'placeholder', 'Untitled project')
    // Open, to fill in. A project that already existed starts with them hidden.
    cy.contains('button', 'Details').should('have.attr', 'aria-expanded', 'true')
  })

  it('creates the first project', () => {
    cy.intercept('GET', projectRequests, { body: [] })
    cy.intercept('POST', projectRequests, { statusCode: 201, body: scarf }).as('create')
    mountApp('/')
    createProject('Weaving')
    cy.wait('@create').its('request.body.sort_key').should('be.a', 'string').and('not.be.empty')
    cy.get('h1 textarea').should('have.value', 'Twill scarf')
  })

  it('says when creating fails, and can be tried again', () => {
    cy.intercept('GET', projectRequests, { body: [scarf] })
    cy.intercept('POST', projectRequests, {
      statusCode: 400,
      body: { message: 'Made-up failure' },
      delay: 200,
    })
    mountApp('/')
    createProject('Spinning')
    cy.contains('button', 'Creating…').should('be.disabled')
    cy.contains('dialog [role=alert]', 'could not be created').should('be.visible')
    cy.contains('dialog button', 'Spinning').should('be.enabled')
    cy.contains('dialog button', 'Cancel').click()
    cy.get('dialog').should('not.exist')
    cy.contains('button', 'New project').click()
    cy.get('dialog [role=alert]').should('not.exist')
  })

  it('creates a spinning project, with its own fields', () => {
    cy.intercept('GET', projectRequests, { body: [] })
    cy.intercept('POST', projectRequests, (request) => {
      request.reply({ statusCode: 201, body: { ...scarf, ...request.body, spinning_fibers: [] } })
    }).as('create')
    mountApp('/')
    createProject('Spinning')
    cy.wait('@create').its('request.body.type').should('equal', ProjectType.spinning)
    cy.contains('label', 'Singles thickness').should('be.visible')
  })
})

describe('Project cards', () => {
  const band = {
    ...scarf,
    id: 'band-id',
    title: 'Tablet band',
    summary: '',
    project_date: null,
    fiber: null,
    sort_key: 'a1',
    // The shafts were entered before the kind changed.
    weaving_details: { kind: WeavingKind.tablet, shafts: 8, holes_per_tablet: 4 },
  }

  const card = (title: string) => cy.contains('li', title)

  /** Answers like the database: a save changes what later requests load. */
  const showProjects = (...projects: object[]) => {
    const savedProjects = projects as { id: string }[]
    cy.intercept('GET', projectRequests, (request) => {
      const id = String(request.query.id ?? '').replace('eq.', '')
      request.reply(savedProjects.filter((project) => !id || project.id === id))
    }).as('load')
    cy.intercept('PATCH', projectRequests, (request) => {
      const id = String(request.query.id).replace('eq.', '')
      const project = savedProjects.find((savedProject) => savedProject.id === id)
      request.reply({ body: Object.assign(project!, request.body) })
    }).as('save')
    cy.intercept('GET', cardRequests, { body: [] })
    mountApp('/')
  }

  it('show the details of a project, and leave out what is not entered', () => {
    showProjects({ ...scarf }, { ...band })
    card('Twill scarf')
      .should('contain', 'Warm and light')
      .and('contain', 'Wool')
      .and('contain', 'Multi-shaft · 8 shafts')
      .find('time')
      .should('have.attr', 'datetime', '2027-01-05')
      .and('contain', '2027')
      .and('contain', '5')
    card('Tablet band')
      .should('contain', 'Tablet · 4 holes')
      .and('not.contain', 'shaft')
      .find('time')
      .should('not.exist')
  })

  it('show the kind of weaving above the fiber, with a count only when there is one', () => {
    showProjects(
      { ...scarf, weaving_details: null },
      { ...scarf, id: 'inkle-id', title: 'Belt', weaving_details: { kind: WeavingKind.inkle } },
      {
        ...scarf,
        id: 'loom-id',
        title: 'Rug',
        weaving_details: { kind: WeavingKind.multiShaft, shafts: 1 },
      },
      {
        ...scarf,
        id: 'dye-id',
        title: 'Blue skeins',
        type: ProjectType.dyeing,
        dyeing_details: { dye_type: DyeType.acid, method: 'Immersion' },
      },
      { ...scarf, id: 'yarn-id', title: 'Singles', type: ProjectType.spinning },
    )
    card('Twill scarf')
      .contains('div', /^Multi-shaft$/)
      .next()
      .should('have.text', 'Wool')
    card('Belt')
      .contains('div', /^Inkle$/)
      .should('be.visible')
    card('Rug')
      .contains('div', /^Multi-shaft · 1 shaft$/)
      .should('be.visible')
    card('Singles').should('contain', 'Wool').and('not.contain', 'Multi-shaft')
  })

  it('show a WIF that is the cover, and leave a draft that fails to load', () => {
    cy.intercept('GET', wifRequests, (request) => {
      if (request.query.id === 'eq.lost-wif') request.reply({ statusCode: 500, body: {} })
      else request.reply({ body: { wif_text: twillWif } })
    }).as('wif')
    showProjects({ ...scarf, cover_wif_id: 'scarf-wif' }, { ...band, cover_wif_id: 'lost-wif' })
    cy.wait('@wif').its('request.query.select').should('equal', 'wif_text')
    card('Twill scarf').find('canvas').should('have.attr', 'aria-hidden', 'true')
    card('Tablet band')
      .contains('[role=alert]', 'could not be loaded', { timeout: 10_000 })
      .should('be.visible')
  })

  it('show the cover, or no picture without images', () => {
    const photo = (name: string) => ({ thumbnail_path: `made-up/${name}.jpg` })
    cy.intercept('POST', storageRequests.replace('**', 'sign/photos'), (request) => {
      request.reply(
        request.body.paths.map((path: string) => ({
          path,
          error: null,
          signedURL: `/object/sign/photos/${path}?token=made-up`,
        })),
      )
    }).as('links')
    cy.intercept('GET', storageRequests, {
      headers: { 'content-type': 'image/svg+xml' },
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>',
    })
    showProjects(
      { ...scarf, cover_photo: photo('cover') },
      { ...band, cover_photo: photo('band') },
      { ...scarf, id: 'rug-id', title: 'Rug', cover_photo: null },
    )
    cy.wait('@links')
      .its('request.body.paths')
      .should('deep.equal', ['made-up/cover.jpg', 'made-up/band.jpg'])
    card('Twill scarf').find('img').should('have.attr', 'src').and('contain', 'cover.jpg')
    card('Tablet band').find('img').should('have.attr', 'alt', '')
    card('Rug').find('img').should('not.exist')
    // The picture opens the project too.
    card('Twill scarf').click('top')
    cy.get('h1 textarea').should('have.value', 'Twill scarf')
  })

  it('open the project when clicked anywhere but on a control', () => {
    showProjects({ ...scarf })
    card('Twill scarf').click('bottom')
    cy.get('h1 textarea').should('have.value', 'Twill scarf')
  })

  it('open the page for a PDF with their button', () => {
    showProjects({
      ...scarf,
      pdf_export_layouts: {},
      spinning_fibers: [],
      dyes: [],
      dyeing_steps: [],
    })
    card('Twill scarf').find('button[aria-label="Export PDF"]').click()
    cy.contains('h1', 'PDF of Twill scarf')
  })

  it('change the status and favorite without opening the project', () => {
    showProjects({ ...scarf }, { ...band })
    card('Twill scarf').find('select').select('Completed')
    card('Twill scarf').find('button[aria-label=Favorite]').click()
    // Leaving the drop-down saves the status before the favorite.
    cy.wait('@save').then(({ request }) => {
      expect(request.query.id).to.equal('eq.scarf-id')
      expect(request.body).to.deep.equal({ status: ProjectStatus.completed })
    })
    cy.wait('@save').its('request.body').should('deep.equal', { favorite: true })
    cy.contains('[role=status]', /^Saved$/).should('be.visible')
    card('Twill scarf').find('select').should('have.value', ProjectStatus.completed)
    card('Twill scarf')
      .find('button[aria-label=Favorite]')
      .should('have.attr', 'aria-pressed', 'true')
    card('Tablet band').find('select').should('have.value', ProjectStatus.planning)
    cy.contains('h1', 'My projects').should('be.visible')
  })

  it('delete the project after asking, and stay on the list', () => {
    showProjects({ ...scarf }, { ...band })
    card('Twill scarf').find('button[aria-label="Delete project"]').click()
    cy.contains('dialog', 'Delete “Twill scarf”?').should('contain', 'cannot be undone')
    cy.contains('dialog button', 'Cancel').click()
    card('Twill scarf').find('button[aria-label="Delete project"]').click()
    cy.intercept('DELETE', projectRequests, { statusCode: 204 }).as('delete')
    cy.intercept('GET', projectRequests, { body: [{ ...band }] })
    cy.contains('dialog button', 'Delete project').click()
    cy.wait('@delete').its('request.query.id').should('equal', 'eq.scarf-id')
    cy.contains('Twill scarf').should('not.exist')
    cy.get('dialog').should('not.exist')
    card('Tablet band').should('be.visible')
  })

  it('keep a change that could not be saved, and offer to retry', () => {
    showProjects({ ...scarf })
    cy.intercept('PATCH', projectRequests, {
      statusCode: 400,
      body: { message: 'Made-up failure' },
    })
    card('Twill scarf').find('select').select('Completed')
    cy.contains('[role=alert]', 'Not saved').should('be.visible')
    card('Twill scarf').find('select').should('have.value', ProjectStatus.completed)
  })

  it('show edits made on the project page right after returning', () => {
    showProjects({ ...scarf })
    cy.intercept('POST', weavingDetailRequests, {
      statusCode: 201,
      body: { kind: WeavingKind.multiShaft, shafts: 16 },
      delay: 300,
    }).as('saveWeaving')
    cy.contains('a', 'Twill scarf').click()
    cy.contains('button', 'Details').click()
    cy.contains('label', 'Shafts').find('input').type('{selectall}16')
    cy.contains('label', 'Summary').find('textarea').type('{selectall}Very warm')
    cy.contains('a', 'Back to projects').click()
    card('Twill scarf').should('contain', '16 shafts').and('contain', 'Very warm')
    cy.wait('@saveWeaving')
    cy.contains('[role=status]', /^Saved$/).should('be.visible')
    card('Twill scarf').should('contain', 'Very warm')
  })
})
