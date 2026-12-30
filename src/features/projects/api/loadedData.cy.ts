import { QueryClient, queryOptions, QueryObserver } from '@tanstack/react-query'
import { updateLoadedData } from './loadedData'

describe('Loaded data', () => {
  it('starts the first load again if a save interrupts it', () => {
    const queryClient = new QueryClient()
    const load = cy.stub()
    load.onFirstCall().returns(new Promise(() => {}))
    load.onSecondCall().resolves('loaded')
    const query = queryOptions<string>({ queryKey: ['example'], queryFn: load })
    const stopObserving = new QueryObserver(queryClient, query).subscribe(() => {})
    cy.then(() =>
      updateLoadedData(queryClient, ['example'] as unknown as typeof query.queryKey, () => 'saved'),
    )
    cy.wrap(queryClient).invoke('getQueryData', ['example']).should('equal', 'loaded')
    cy.then(stopObserving)
  })
})
