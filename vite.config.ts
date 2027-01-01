import { copyFileSync } from 'node:fs'
import { join } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import istanbul from 'vite-plugin-istanbul'
import { progressiveWebApp } from './config/pwa/progressiveWebApp.ts'

/**
 * GitHub Pages serves 404.html for any path without a file, so a copy of the
 * app there lets page links and refreshes reach the client-side router.
 */
const pagesFallback = (): Plugin => {
  let outputDirectory = ''
  return {
    name: 'pages-fallback',
    apply: 'build',
    configResolved: (config) => {
      outputDirectory = join(config.root, config.build.outDir)
    },
    closeBundle: () => {
      copyFileSync(join(outputDirectory, 'index.html'), join(outputDirectory, '404.html'))
    },
  }
}

export default defineConfig(({ mode }) => {
  const coverage = mode === 'coverage' || process.env.VITE_COVERAGE === 'true'
  return {
    server: {
      // Reports are written while tests run; watching them would reload the page mid-test.
      watch: { ignored: ['**/coverage/**', '**/.nyc_output/**'] },
      // Hot reload adds its own code to each component, which would count as uncovered.
      ...(coverage && { hmr: false }),
    },
    // These load only when needed, so the dev server would find them late and reload the page.
    optimizeDeps: {
      include: ['libheif-js/libheif-wasm/libheif-bundle.mjs', 'pdfkit', 'pdfkit/output'],
    },
    plugins: [
      react(),
      pagesFallback(),
      progressiveWebApp(),
      ...(coverage ? [istanbul({ include: 'src/**/*', exclude: ['**/*.cy.*'] })] : []),
    ],
  }
})
