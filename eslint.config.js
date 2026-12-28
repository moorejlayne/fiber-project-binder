import javascript from '@eslint/js'
import prettier from 'eslint-config-prettier'
import cypress from 'eslint-plugin-cypress'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'
import globals from 'globals'
import typescriptEslint from 'typescript-eslint'

export default defineConfig([
  globalIgnores(['dist', 'coverage', '.nyc_output', '**/*.types.ts']),
  javascript.configs.recommended,
  typescriptEslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended, reactRefresh.configs.vite],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['cypress/**/*.ts', '**/*.cy.{ts,tsx}'],
    extends: [cypress.configs.recommended],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  {
    rules: {
      'prefer-arrow-callback': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector: 'FunctionDeclaration, :not(MethodDefinition) > FunctionExpression',
          message: 'Use an arrow function.',
        },
      ],
    },
  },
  { rules: { 'id-length': ['error', { min: 2, properties: 'never' }] } },
  prettier,
])
