import { MemoryRouter } from 'react-router'
import { AppRoutes } from '../../src/app/AppRoutes'
import { DataProvider } from '../../src/app/DataProvider'
import { SessionContext } from '../../src/features/authentication/session/useIsDemo'
import { demoSession } from './signedInAccount'

/** Requests for projects. Tests answer them, so they need no database. */
export const projectRequests = 'http://127.0.0.1:54321/rest/v1/projects*'
export const weavingDetailRequests = 'http://127.0.0.1:54321/rest/v1/weaving_details*'
export const spinningDetailRequests = 'http://127.0.0.1:54321/rest/v1/spinning_details*'
export const spinningFiberRequests = 'http://127.0.0.1:54321/rest/v1/spinning_fibers*'
export const dyeingDetailRequests = 'http://127.0.0.1:54321/rest/v1/dyeing_details*'
export const dyeRequests = 'http://127.0.0.1:54321/rest/v1/dyes*'
export const dyeingStepRequests = 'http://127.0.0.1:54321/rest/v1/dyeing_steps*'
export const cardRequests = 'http://127.0.0.1:54321/rest/v1/cards*'

export const unusedFileRequests = 'http://127.0.0.1:54321/rest/v1/unused_files*'
export const addImageCardRequests = 'http://127.0.0.1:54321/rest/v1/rpc/add_image_card*'
export const photoRequests = 'http://127.0.0.1:54321/rest/v1/photos*'
export const addWifCardRequests = 'http://127.0.0.1:54321/rest/v1/rpc/add_wif_card*'
export const wifRequests = 'http://127.0.0.1:54321/rest/v1/wifs*'
export const libraryRequests = 'http://127.0.0.1:54321/rest/v1/library_yarns*'
export const importRequests = 'http://127.0.0.1:54321/rest/v1/rpc/import_library_yarns*'
export const saveYarnRequests = 'http://127.0.0.1:54321/rest/v1/rpc/save_library_yarn*'
export const projectYarnRequests = 'http://127.0.0.1:54321/rest/v1/project_yarns*'
export const yarnOptionRequests = 'http://127.0.0.1:54321/rest/v1/yarn_options*'
export const addYarnOptionRequests = 'http://127.0.0.1:54321/rest/v1/rpc/add_yarn_option*'
export const paletteRequests = 'http://127.0.0.1:54321/rest/v1/palettes*'
export const swatchRequests = 'http://127.0.0.1:54321/rest/v1/palette_swatches*'
export const addSwatchRequests = 'http://127.0.0.1:54321/rest/v1/rpc/add_palette_swatch*'
export const finalDesignRequests = 'http://127.0.0.1:54321/rest/v1/final_design_yarns*'
export const addFinalDesignYarnRequests =
  'http://127.0.0.1:54321/rest/v1/rpc/add_final_design_yarn*'
export const addToLibraryRequests =
  'http://127.0.0.1:54321/rest/v1/rpc/add_project_yarn_to_library*'
/** Uploads, deletions and links of photo files. */
export const storageRequests = 'http://127.0.0.1:54321/storage/v1/object/**'

/**
 * Shows the signed-in app at an address, as the demo login if asked. With an accountId, it also saves
 * everything for viewing offline, which asks for more than the page needs.
 */
export const mountApp = (
  address: string,
  { isDemo = false, accountId }: { isDemo?: boolean; accountId?: string } = {},
) => {
  // Asked for as the app opens.
  cy.intercept({ method: 'GET', url: unusedFileRequests, times: 1 }, { body: [] })
  return cy.mount(
    <SessionContext value={isDemo ? demoSession : null}>
      <DataProvider accountId={accountId}>
        <MemoryRouter initialEntries={[address]}>
          <AppRoutes />
        </MemoryRouter>
      </DataProvider>
    </SessionContext>,
  )
}
