import { VitePWA } from 'vite-plugin-pwa'

const paper = '#f6f4ef'

/**
 * Makes the app installable, and makes the service worker that keeps the app itself on the device. What is
 * loaded from the database is kept by src/app/offline/. A new version waits until someone asks for it, or
 * until every window of the app is closed.
 */
export const progressiveWebApp = () =>
  VitePWA({
    registerType: 'prompt',
    // src/services/updates/ does that.
    injectRegister: false,
    manifest: {
      id: '/',
      name: 'Fiber Project Binder',
      short_name: 'Fiber Binder',
      description: 'A project tracker for weaving, spinning and dyeing.',
      theme_color: paper,
      background_color: paper,
      display: 'standalone',
      icons: [
        { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
        // Android cuts this one to its own shape.
        {
          src: '/icons/icon-maskable-512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable',
        },
      ],
    },
    workbox: {
      globPatterns: ['**/*.{js,css,html,woff2,svg}'],
      // Converting iPhone photos is only for adding them, which needs a connection anyway.
      globIgnores: ['**/*heic*', '**/*heif*', '404.html'],
      runtimeCaching: [
        {
          // Photo files never change. This code is copied into the service worker, so it must not use
          // anything from outside. The name is also in src/services/offline/savedPhotos.ts.
          urlPattern: ({ url }) => url.pathname.startsWith('/storage/v1/object/sign/photos/'),
          handler: 'CacheFirst',
          options: {
            cacheName: 'photos',
            plugins: [
              // Without the token, which is another one each time.
              { cacheKeyWillBeUsed: async ({ request }) => request.url.split('?')[0]! },
            ],
          },
        },
      ],
    },
  })
