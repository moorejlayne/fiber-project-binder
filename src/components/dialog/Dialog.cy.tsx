import { Button } from '../button/Button'
import { TextField } from '../field/Field'
import { Form } from '../form/Form'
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
    // As a browser can do to show a focused field.
    cy.window().then((page) => page.scrollTo(0, 200))
    cy.window().its('scrollY').should('equal', 0)
    cy.mount(<p>Page</p>)
    cy.document().its('documentElement').should('not.have.css', 'overflow-y', 'hidden')
  })

  /** Answers as a phone does whose keyboard has opened, or whose screen is zoomed in on. */
  const changeVisibleArea = (area: { height: number; offsetTop?: number; scale?: number }) =>
    cy.window().then(({ visualViewport }) => {
      Object.entries({ offsetTop: 0, scale: 1, ...area }).forEach(([name, value]) =>
        Object.defineProperty(visualViewport, name, { configurable: true, value }),
      )
      visualViewport!.dispatchEvent(new Event('resize'))
      visualViewport!.dispatchEvent(new Event('scroll'))
    })

  afterEach(() => {
    cy.window().then(({ visualViewport }) => {
      ;['offsetTop', 'scale', 'height'].forEach((name) =>
        Reflect.deleteProperty(visualViewport!, name),
      )
    })
  })

  const showForm = () => {
    cy.viewport(402, 700)
    cy.mount(
      <Dialog
        title="Add a yarn"
        onClose={() => {}}
        actions={
          <Button type="submit" form="yarn">
            Add
          </Button>
        }
      >
        <Form id="yarn" onSubmit={() => {}}>
          <TextField label="Size" value="8/2" onChange={() => {}} />
          <div style={{ height: 100 }} />
          <TextField label="Name" isRequired value="" onChange={() => {}} />
          <div style={{ height: 300 }} />
          <TextField label="Brand" value="" onChange={() => {}} />
        </Form>
      </Dialog>,
    )
  }

  const shouldFit = (top: number, height: number) =>
    cy.get('dialog').should((dialog) => {
      const box = dialog.get(0).getBoundingClientRect()
      expect(box.top).to.equal(top + 8)
      expect(box.height).to.equal(height - 16)
    })

  it('fits above the keyboard, with the invalid field at the top', () => {
    showForm()
    cy.contains('button', 'Add').click()
    cy.contains('label', 'Name').find('input').should('have.focus')
    // The whole dialog fits until the keyboard opens, so nothing could scroll yet.
    cy.get('dialog').its('0.scrollTop').should('equal', 0)
    changeVisibleArea({ height: 360, offsetTop: 120 })
    shouldFit(120, 360)
    cy.contains('label', 'Name')
      .find('input')
      .should((input) => {
        expect(input.get(0).getBoundingClientRect().top).to.be.within(128, 165)
      })
    // With the keyboard still open.
    cy.get('dialog').scrollTo('bottom')
    cy.contains('button', 'Add').click()
    cy.contains('label', 'Name')
      .find('input')
      .should((input) => {
        expect(input.get(0).getBoundingClientRect().top).to.be.within(128, 165)
      })
    changeVisibleArea({ height: 700 })
    cy.get('dialog').should('not.have.attr', 'data-above-keyboard')
  })

  it('keeps a field in view that the keyboard would cover', () => {
    showForm()
    cy.contains('label', 'Brand').find('input').focus()
    changeVisibleArea({ height: 360 })
    cy.contains('label', 'Brand')
      .find('input')
      .should((input) => {
        expect(input.get(0).getBoundingClientRect().bottom).to.be.lessThan(352)
      })
  })

  it('makes a window fit above the keyboard too, but stays as it is when zoomed in on', () => {
    cy.viewport(402, 700)
    showWindow('Add a yarn')
    changeVisibleArea({ height: 350, scale: 2 })
    cy.get('dialog').should('not.have.attr', 'data-above-keyboard')
    changeVisibleArea({ height: 360 })
    shouldFit(0, 360)
  })

  /** Whether a finger that moves this far may scroll something. */
  const canSwipe = (
    selector: string,
    {
      down = 0,
      right = 0,
      fingers = 1,
      startY,
    }: {
      down?: number
      right?: number
      fingers?: number
      startY?: number
    },
  ) =>
    cy.get(selector).then((elements) => {
      const target = elements.get(0)
      const box = target.getBoundingClientRect()
      const send = (name: string, clientX: number, clientY: number) =>
        target.dispatchEvent(
          new TouchEvent(name, {
            bubbles: true,
            cancelable: true,
            touches: Array.from(
              { length: fingers },
              (_finger, identifier) => new Touch({ identifier, target, clientX, clientY }),
            ),
          }),
        )
      const fingerX = box.left + 5
      const fingerY = startY ?? box.top + 5
      send('touchstart', fingerX, fingerY)
      return cy.wrap(send('touchmove', fingerX + right, fingerY + down))
    })

  it('does not let a finger move the page behind it', () => {
    showForm()
    // Nothing in it has to scroll.
    canSwipe('dialog h2', { down: -40 }).should('equal', false)
    canSwipe('dialog h2', { down: -40, fingers: 2 }).should('equal', true)
    changeVisibleArea({ height: 360 })
    shouldFit(0, 360)
    canSwipe('dialog h2', { down: -40 }).should('equal', true)
    canSwipe('dialog h2', { down: 40 }).should('equal', false)
    canSwipe('dialog h2', { right: 40 }).should('equal', false)
    // Dragging the end of a selection.
    cy.contains('label', 'Size').find('input').type('{selectAll}')
    canSwipe('dialog input:first', { down: 40 }).should('equal', true)
    // On the background.
    canSwipe('dialog', { down: -40, startY: 2 }).should('equal', false)
    cy.get('dialog').scrollTo('bottom')
    canSwipe('dialog h2', { down: -40, startY: 100 }).should('equal', false)
    canSwipe('dialog h2', { down: 40, startY: 100 }).should('equal', true)
  })
})
