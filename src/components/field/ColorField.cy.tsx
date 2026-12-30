import { useState } from 'react'
import { pickColor } from '../../../cypress/support/pickColor'
import { ColorField } from './ColorField'

const DyeField = ({ onChange }: { onChange: (hex: string) => void }) => {
  const [value, setValue] = useState('#35496B')
  return (
    <ColorField
      label="Color"
      value={value}
      onChange={(hex) => {
        setValue(hex)
        onChange(hex)
      }}
    />
  )
}

describe('ColorField', () => {
  it('takes a picked or a typed color, and brings back the last one after a mistake', () => {
    const onChange = cy.stub()
    cy.mount(<DyeField onChange={onChange} />)
    pickColor('#a8443c')
    cy.contains('label', 'Color')
    cy.get('input[type=text]').should('have.value', '#A8443C').clear()
    cy.get('input[type=text]').type('#8c7a2')
    cy.get('input[type=text]').should('match', ':invalid').blur()
    cy.get('input[type=text]').should('have.value', '#A8443C').clear()
    cy.get('input[type=text]').type('#8c7a2e')
    cy.get('input[type=text]').blur()
    cy.get('input[type=text]').should('have.value', '#8C7A2E')
    cy.get('input[type=color]').should('have.value', '#8c7a2e')
    cy.then(() => expect(onChange.args.flat()).to.deep.equal(['#A8443C', '#8C7A2E']))
  })
})
