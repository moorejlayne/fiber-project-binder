import codeCoverageTask from '@cypress/code-coverage/task'
import { defineConfig } from 'cypress'

// Read by vite.config.ts when Cypress starts Vite for component tests.
process.env.VITE_COVERAGE = 'true'

const setupNodeEvents: Cypress.Config['setupNodeEvents'] = (on, config) => {
  codeCoverageTask(on, config)
  return config
}

export default defineConfig({
  video: false,
  component: {
    devServer: { framework: 'react', bundler: 'vite' },
    specPattern: 'src/**/*.cy.{ts,tsx}',
    setupNodeEvents,
  },
  e2e: {
    baseUrl: 'http://localhost:5173/fiber-project-binder/',
    specPattern: 'cypress/e2e/**/*.cy.ts',
    setupNodeEvents,
  },
})
