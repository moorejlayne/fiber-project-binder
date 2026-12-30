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
})
