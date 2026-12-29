import { SaveStatus } from '../../components/layout/messages/SaveStatus'
import { AutosaveProvider } from './AutosaveProvider'
import { useAutosave } from './useAutosave'

const Editor = ({ save }: { save: () => Promise<unknown> }) => {
  const { change } = useAutosave<{ title: string }>('scarf', save)
  return <button onClick={() => change({ title: 'Twill' })}>Edit</button>
}

const mountEditor = (save: () => Promise<unknown>) => {
  cy.mount(
    <AutosaveProvider>
      <SaveStatus />
      <Editor save={save} />
    </AutosaveProvider>,
  )
  cy.contains('button', 'Edit').click()
}

const askedBeforeClosing = () =>
  cy.window().then((appWindow) => {
    const event = new appWindow.Event('beforeunload', { cancelable: true })
    appWindow.dispatchEvent(event)
    return event.defaultPrevented
  })

describe('Autosave provider', () => {
  it('asks before closing with unsaved edits, and saves when the connection returns', () => {
    const save = cy.stub().onFirstCall().rejects(new Error('Made-up failure')).resolves()
    mountEditor(save)
    askedBeforeClosing().should('equal', true)
    cy.contains('[role=alert]', 'Not saved').should('be.visible')
    cy.window().trigger('online')
    cy.contains('[role=status]', /^Saved$/).should('be.visible')
    askedBeforeClosing().should('equal', false)
  })

  it('saves straight away when the app is hidden', () => {
    cy.clock()
    const save = cy.stub().resolves()
    mountEditor(save)
    cy.contains('Saving…').should('be.visible')
    cy.document().trigger('visibilitychange')
    cy.contains(/^Saved$/).should('be.visible')
  })
})
