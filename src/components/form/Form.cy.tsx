import { Button } from '../button/Button'
import { TextField } from '../field/Field'
import { Form } from './Form'

const mountForm = (name: string) => {
  const onSubmit = cy.stub().as('submit')
  cy.mount(
    <Form onSubmit={onSubmit}>
      <TextField label="Size" value="" onChange={() => undefined} />
      <div style={{ height: '150vh' }} />
      <TextField label="Name" isRequired value={name} onChange={() => undefined} />
      <div style={{ height: '150vh' }} />
      <TextField label="Fiber" isRequired value="" onChange={() => undefined} />
      <Button type="submit">Save</Button>
    </Form>,
  )
}

const field = (label: string) => cy.contains('label', label).find('input')

const shouldBeInTheMiddle = (label: string) =>
  field(label).should((input) => {
    const { top, bottom } = input.get(0).getBoundingClientRect()
    const viewHeight = input.get(0).ownerDocument.documentElement.clientHeight
    expect((top + bottom) / 2).to.be.closeTo(viewHeight / 2, 2)
  })

describe('Form', () => {
  it('moves to the topmost missing field instead of submitting, every time', () => {
    mountForm('')
    cy.contains('button', 'Save').click()
    field('Name').should('have.focus')
    shouldBeInTheMiddle('Name')
    // Now it has the focus already.
    cy.contains('button', 'Save').click()
    field('Name').should('have.focus')
    shouldBeInTheMiddle('Name')
    cy.get('@submit').should('not.have.been.called')
  })

  it('skips fields that are filled in, and does not rely on the browser to move', () => {
    mountForm('Sage')
    // Checks the fields without the browser moving to one itself.
    cy.get('form').then((form) => {
      expect((form.get(0) as HTMLFormElement).checkValidity()).to.equal(false)
    })
    field('Fiber').should('have.focus').and('be.visible')
  })
})
