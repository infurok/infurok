import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

declare const process: {
  env: Record<string, string | undefined>
}

function pagesBase(): string {
  const value = process.env.PAGES_BASE ?? '/'
  if (!value.startsWith('/') || !value.endsWith('/')) {
    throw new Error('PAGES_BASE должен начинаться и заканчиваться на /')
  }
  return value
}

const base = pagesBase()

// Workbox копирует исходный текст функции, поэтому префикс должен быть
// строковым литералом, а не переменной из этого файла.
function materialMatcher(prefix: string): (context: { url: { pathname: string } }) => boolean {
  return new Function(
    '{ url }',
    `return url.pathname.startsWith(${JSON.stringify(prefix)})`,
  ) as (context: { url: { pathname: string } }) => boolean
}

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon-192.png', 'icons/icon-512.png'],
      manifest: {
        name: 'Методичка',
        short_name: 'Методичка',
        description: 'Библиотека методических разработок',
        lang: 'ru',
        dir: 'ltr',
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#f6f1e8',
        theme_color: '#1e1a16',
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,json,webmanifest}'],
        globIgnores: ['**/materials/**'],
        // Документы из materials открываются во фрейме. Запасная страница
        // оболочки не должна подменять эти запросы.
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [new RegExp(`^${base}materials/`)],
        runtimeCaching: [
          {
            urlPattern: materialMatcher(`${base}materials/`),
            handler: 'NetworkFirst',
            options: {
              // То же имя, что CACHE_NAME в src/libraryCache.ts.
              // Срок не ставим: файлы, которые пользователь сохранил,
              // не должны исчезать сами через несколько месяцев.
              cacheName: 'materials',
              networkTimeoutSeconds: 4,
              expiration: {
                maxEntries: 800,
              },
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
      },
    }),
  ],
})
