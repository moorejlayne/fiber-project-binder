import { Button } from '../button/Button'
import { Dialog } from './Dialog'

const showWindow = (title: string) =>
  cy.mount(
    <div style={{ height: 3000 }}>
      <Dialog
        layout="window"
        title={title}
        onClose={() => {}}
        actions={
          <>
            <Button>Cancel</Button>
            <Button>Import 1,204</Button>
          </>
        }
      >
        <h2>Default catalog (1,015)</h2>
      </Dialog>
    </div>,
  )

const shouldBeOnOneLine = (heading: string) =>
  cy.contains('h2', heading).should((element) => {
    expect(element.get(0).getBoundingClientRect().height).to.be.lessThan(30)
  })

describe('Dialog', () => {
  it('keeps headings on one line on a phone, and the buttons inside the window', () => {
    cy.viewport(375, 700)
    showWindow('Review yarn colors')
    shouldBeOnOneLine('Review yarn colors')
    shouldBeOnOneLine('Default catalog')
    cy.contains('button', 'Import').then((button) => {
      expect(button.get(0).getBoundingClientRect().right).to.be.lessThan(363)
    })
    showWindow('A_very_long_file_name_without_any_spaces_in_it.wif')
    shouldBeOnOneLine('A_very_long')
  })

  it('keeps the page behind it from scrolling until it closes', () => {
    showWindow('Add a yarn')
    cy.document().its('documentElement').should('have.css', 'overflow-y', 'hidden')
    cy.mount(<p>Page</p>)
    cy.document().its('documentElement').should('not.have.css', 'overflow-y', 'hidden')
  })
})
