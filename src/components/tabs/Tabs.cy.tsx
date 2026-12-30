import { useState } from 'react'
import { TabList, TabPanel } from './Tabs'

const tabLabels = { warp: 'Warp', weft: 'Weft', finish: 'Finish' }

const Example = () => {
  const [selectedTab, setSelectedTab] = useState<keyof typeof tabLabels>('warp')
  return (
    <>
      <TabList
        groupId="example"
        label="Example"
        tabLabels={tabLabels}
        selectedTab={selectedTab}
        onSelect={setSelectedTab}
      />
      <TabPanel groupId="example" selectedTab={selectedTab}>
        About the {selectedTab}
      </TabPanel>
    </>
  )
}

describe('Tabs', () => {
  beforeEach(() => {
    cy.mount(<Example />)
  })

  it('shows the panel of the tab that is clicked', () => {
    cy.contains('[role=tab]', 'Weft').click()
    cy.contains('[role=tab]', 'Weft').should('have.attr', 'aria-selected', 'true')
    cy.contains('[role=tab]', 'Warp').should('have.attr', 'aria-selected', 'false')
    cy.contains('[role=tabpanel]', 'About the weft')
      .should('have.attr', 'aria-labelledby')
      .and('equal', 'example-weft-tab')
  })

  it('moves with the arrow keys, around both ends', () => {
    cy.contains('[role=tab]', 'Warp').focus()
    cy.focused().type('{leftArrow}')
    cy.focused().should('have.text', 'Finish')
    cy.contains('[role=tabpanel]', 'About the finish')
    cy.focused().type('{rightArrow}')
    cy.focused().should('have.text', 'Warp')
    cy.focused().type('x')
    cy.contains('[role=tabpanel]', 'About the warp')
  })
})
