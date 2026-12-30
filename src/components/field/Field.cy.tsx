import { useState } from 'react'
import { DateField, NumberField, SelectField, TextField } from './Field'

const ShaftsField = ({ onChange }: { onChange: (value: number | null) => void }) => {
  const [value, setValue] = useState<number | null>(8)
  return (
    <NumberField
      label="Shafts"
      min={1}
      value={value}
      onChange={(newValue) => {
        setValue(newValue)
        onChange(newValue)
      }}
    />
  )
}

const TitleField = () => {
  const [value, setValue] = useState('')
  return <TextField label="Title" placeholder="Title" value={value} onChange={setValue} />
}

const DescriptionField = ({ initialValue }: { initialValue: string }) => {
  const [value, setValue] = useState(initialValue)
  return <TextField label="Description" multiline="grows" value={value} onChange={setValue} />
}

/** Replaces the selected text in one step, as pasting does. */
const paste = (text: string) =>
  cy.get('textarea').then(() => {
    document.execCommand('insertText', false, text)
  })

const select = (start: number, end = start) =>
  cy.get('textarea').then(($box) => {
    const box = $box[0] as HTMLTextAreaElement
    box.focus()
    box.setSelectionRange(start, end)
  })

const shouldHaveCursorAt = (position: number) =>
  cy.get('textarea').should(($box) => {
    expect(($box[0] as HTMLTextAreaElement).selectionStart).to.equal(position)
  })

describe('Fields', () => {
  it('has a white background only while empty, and a space is not empty', () => {
    const white = 'rgb(255, 255, 255)'
    cy.mount(<TitleField />)
    cy.get('input').should('have.css', 'background-color', white)
    cy.get('input').type(' ')
    cy.get('input').blur()
    cy.get('input').should('not.have.css', 'background-color', white)
  })

  it('never passes on a number that is not allowed, and brings back the last allowed one', () => {
    const onChange = cy.stub()
    cy.mount(<ShaftsField onChange={onChange} />)
    cy.get('input').type('{selectall}0')
    cy.get('input:invalid').should('have.value', '0').blur()
    cy.get('input').should('have.value', '8')
    cy.get('input').type('{selectall}2.5')
    cy.get('input').blur()
    cy.get('input')
      .should('have.value', '2')
      .then(() => {
        expect(onChange).to.have.been.calledOnceWith(2)
      })
  })

  it('passes on null for an emptied number, date or choice', () => {
    const onChange = cy.stub()
    cy.mount(
      <>
        <ShaftsField onChange={onChange} />
        <DateField label="Date" value="2027-01-05" onChange={onChange} />
        <SelectField<'wool' | null>
          label="Fiber"
          emptyLabel="Not set"
          choiceLabels={{ wool: 'Wool' }}
          value="wool"
          onChange={onChange}
        />
      </>,
    )
    cy.contains('label', 'Shafts').find('input').clear()
    cy.contains('label', 'Date').find('input').clear()
    cy.contains('label', 'Fiber').find('select').select('Not set')
    cy.wrap(onChange).then(() => {
      expect(onChange).to.have.been.calledThrice.and.always.have.been.calledWith(null)
    })
  })

  it('fits a drop-down to the chosen word, and keeps room for the longest', () => {
    const choiceLabels = { short: 'Silk', long: 'A much longer choice' }
    const mountChoice = (value: keyof typeof choiceLabels) =>
      cy.mount(
        <div style={{ display: 'inline-block' }} data-cy="room">
          <SelectField
            label="Fiber"
            choiceLabels={choiceLabels}
            value={value}
            onChange={() => {}}
          />
        </div>,
      )
    const widthOf = (selector: string) =>
      cy.get(selector).then((element) => element.get(0).getBoundingClientRect().width)

    mountChoice('long')
    widthOf('select').then((longWidth) => {
      widthOf('[data-cy=room]').then((roomWidth) => {
        mountChoice('short')
        widthOf('select').should('be.lessThan', longWidth / 2)
        widthOf('[data-cy=room]').should('equal', roomWidth)
      })
    })
  })

  describe('A growing text field', () => {
    it('takes no line breaks or text after four lines, and keeps the cursor in place', () => {
      cy.mount(<DescriptionField initialValue={'one\ntwo\nthree\nfour'} />)
      select(3)
      paste('\n')
      cy.get('textarea').should('have.value', 'one\ntwo\nthree\nfour')
      shouldHaveCursorAt(3)
      paste('!')
      cy.get('textarea').should('have.value', 'one!\ntwo\nthree\nfour')
      select(0, 3)
      paste('\n')
      cy.get('textarea').should('have.value', 'one!\ntwo\nthree\nfour')
    })

    it('keeps as much of a long paste as fits', () => {
      cy.mount(<DescriptionField initialValue="Start end" />)
      select(6)
      paste('1\n2\n3\n4\n5\n6 ')
      cy.get('textarea').should('have.value', 'Start 1\n2\n3\n4end')
      shouldHaveCursorAt(13)
    })

    it('shows at most four lines, also when the text wraps', () => {
      cy.viewport(400, 400)
      cy.mount(<DescriptionField initialValue="" />)
      select(0)
      // Narrow letters fill a line to its edge, where a scrollbar taking room would add a line.
      paste('i'.repeat(1000))
      cy.get('textarea').should(($box) => {
        const box = $box[0] as HTMLTextAreaElement
        const { lineHeight, paddingTop, paddingBottom } = getComputedStyle(box)
        const textHeight = box.scrollHeight - parseFloat(paddingTop) - parseFloat(paddingBottom)
        expect(Math.round(textHeight / parseFloat(lineHeight))).to.equal(4)
        expect(box.scrollHeight).to.equal(box.clientHeight)
      })
    })

    it('lets someone shorten text that is already too tall', () => {
      cy.mount(<DescriptionField initialValue={'1\n2\n3\n4\n5\n6'} />)
      cy.get('textarea').type('{backspace}')
      cy.get('textarea').should('have.value', '1\n2\n3\n4\n5\n')
      cy.get('textarea').type('x')
      cy.get('textarea').should('have.value', '1\n2\n3\n4\n5\n')
    })
  })

  describe('A scrolling text field', () => {
    const NoteField = ({ initialValue }: { initialValue: string }) => {
      const [value, setValue] = useState(initialValue)
      return <TextField label="Note" multiline="scrolls" value={value} onChange={setValue} />
    }

    const thumb = () => cy.get('textarea + span')

    it('shows a thumb only while there is more text than fits', () => {
      cy.mount(<NoteField initialValue={'1\n2\n3\n4\n5\n6'} />)
      thumb().should('not.be.visible')
      cy.get('textarea').type('{enter}7')
      thumb().should('be.visible')
      cy.get('textarea').type('{backspace}{backspace}')
      thumb().should('not.be.visible')
    })

    it('scrolls when the thumb is dragged, and keeps the cursor in the text', () => {
      cy.mount(<NoteField initialValue={'line\n'.repeat(20)} />)
      cy.get('textarea').focus()
      cy.get('textarea').scrollTo('top')
      thumb().then(($thumb) => {
        // Only a real pointer can be captured.
        const element = $thumb[0] as HTMLElement
        cy.stub(element, 'setPointerCapture').as('capture')
        cy.stub(element, 'hasPointerCapture').callsFake(() => true)
      })
      thumb().trigger('pointerdown', { pointerId: 1 })
      cy.get('@capture').should('have.been.calledWith', 1)
      thumb().trigger('pointermove', { pointerId: 1, movementY: 20 })
      cy.get('textarea').invoke('scrollTop').should('be.greaterThan', 40)
      thumb().click()
      cy.get('textarea').should('have.focus')
    })
  })
})
