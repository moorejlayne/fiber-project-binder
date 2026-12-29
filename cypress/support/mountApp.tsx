import { MemoryRouter } from 'react-router'
import { AppRoutes } from '../../src/app/AppRoutes'
import { DataProvider } from '../../src/app/DataProvider'

/** Requests for projects. Tests answer them, so they need no database. */
export const projectRequests = 'http://127.0.0.1:54321/rest/v1/projects*'

/** Shows the signed-in app at an address. */
export const mountApp = (address: string) =>
  cy.mount(
    <DataProvider>
      <MemoryRouter initialEntries={[address]}>
        <AppRoutes />
      </MemoryRouter>
    </DataProvider>,
  )
