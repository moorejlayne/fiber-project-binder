import { createRef } from 'react'
import { MemoryRouter } from 'react-router'
import { Button, ButtonLink } from './Button'

const madderRed = 'rgb(168, 68, 60)'
const transparent = 'rgba(0, 0, 0, 0)'

describe('Button', () => {
  it('has a filled primary style and an outlined red warning style', () => {
    cy.mount(
      <>
        <Button variant="primary">Save</Button>
        <Button variant="warning">Delete</Button>
      </>,
    )
    cy.contains('button', 'Save').should('not.have.css', 'background-color', transparent)
    cy.contains('button', 'Delete')
      .should('have.css', 'background-color', transparent)
      .and('have.css', 'color', madderRed)
      .and('have.css', 'border-color', madderRed)
  })

  it('runs its action and passes on refs and accessibility labels', () => {
    const buttonReference = createRef<HTMLButtonElement>()
    const onClick = cy.stub()
    cy.mount(
      <Button ref={buttonReference} aria-label="Close the list" onClick={onClick}>
        ×
      </Button>,
    )
    cy.get('button[aria-label="Close the list"]').click()
    cy.get('button[aria-label="Close the list"]').then((button) => {
      expect(onClick).to.have.callCount(1)
      expect(buttonReference.current).to.equal(button[0])
    })
  })

  it('cannot be pressed while busy or disabled', () => {
    cy.mount(
      <>
        <Button isBusy busyLabel="Saving…">
          Save
        </Button>
        <Button isBusy>Add</Button>
        <Button disabled>Export</Button>
      </>,
    )
    for (const label of ['Saving…', 'Add', 'Export'])
      cy.contains('button', label).should('be.disabled')
  })

  it('offers the same styles for links', () => {
    cy.mount(
      <MemoryRouter>
        <ButtonLink to="/yarn-library">Yarn library</ButtonLink>
        <ButtonLink to="/" variant="primary">
          Projects
        </ButtonLink>
      </MemoryRouter>,
    )
    cy.contains('a', 'Yarn library').should('have.attr', 'href', '/yarn-library')
    cy.contains('a', 'Projects').should('not.have.css', 'background-color', transparent)
  })
})

describe('Button with a confirmation', () => {
  const mountDelete = (onConfirm: () => Promise<unknown>) => {
    cy.mount(
      <Button
        variant="warning"
        busyLabel="Deleting…"
        confirmation={{
          title: 'Delete this?',
          message: 'This cannot be undone.',
          failureMessage: 'It could not be deleted.',
          onConfirm,
        }}
      >
        Delete
      </Button>,
    )
    cy.contains('button', 'Delete').click()
  }

  it('acts only after confirming, then closes', () => {
    const onConfirm = cy.stub().resolves()
    mountDelete(onConfirm)
    cy.contains('dialog', 'This cannot be undone.')
      .should('be.visible')
      .then(() => expect(onConfirm).to.have.callCount(0))
    cy.contains('dialog button', 'Delete').should('have.css', 'color', madderRed).click()
    cy.get('dialog')
      .should('not.exist')
      .then(() => expect(onConfirm).to.have.callCount(1))
  })

  it('does nothing when canceled, by button, Escape or a click on the background', () => {
    const onConfirm = cy.stub().resolves()
    mountDelete(onConfirm)
    cy.contains('dialog button', 'Cancel').click()
    cy.get('dialog').should('not.exist')
    cy.contains('button', 'Delete').click()
    cy.get('dialog').trigger('cancel')
    cy.get('dialog').should('not.exist')
    cy.contains('button', 'Delete').click()
    cy.get('dialog').should('be.visible')
    cy.get('dialog').click(-20, -20, { force: true })
    cy.get('dialog')
      .should('not.exist')
      .then(() => expect(onConfirm).to.have.callCount(0))
  })

  it('stays open when the click is inside, or only ends on the background', () => {
    mountDelete(cy.stub().resolves())
    cy.contains('dialog p', 'This cannot be undone.').click()
    cy.contains('dialog p', 'This cannot be undone.').trigger('mousedown')
    cy.get('dialog').trigger('click', { force: true })
    cy.get('dialog').should('be.visible')
  })

  it('stays open while busy and after a failure, and forgets the failure once closed', () => {
    mountDelete(
      () =>
        new Promise((_resolve, reject) => {
          setTimeout(() => reject(new Error('Made-up failure')), 300)
        }),
    )
    cy.contains('dialog button', 'Delete').click()
    cy.contains('dialog button', 'Deleting…').should('be.disabled')
    cy.get('dialog').trigger('cancel')
    cy.contains('dialog [role=alert]', 'could not be deleted').should('be.visible')
    cy.contains('dialog button', 'Cancel').click()
    cy.contains('button', 'Delete').click()
    cy.get('dialog').should('be.visible').find('[role=alert]').should('not.exist')
  })
})
