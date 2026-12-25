import path from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import type { Plugin } from 'vite'
import electron from 'vite-plugin-electron/simple'
import { defineConfig } from 'vitest/config'

// Built pages only. The development server needs inline scripts.
const contentSecurityPolicy = (): Plugin => ({
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: {
        'http-equiv': 'Content-Security-Policy',
        content: "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'",
      },
      injectTo: 'head-prepend',
    },
  ],
})

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    tailwindcss(),
    contentSecurityPolicy(),
    // The tests run in plain Node.js, so they don't need the Electron build.
    mode !== 'test' &&
      electron({
        main: { entry: 'electron/main.ts' },
        preload: { input: path.join(import.meta.dirname, 'electron/preload.ts') },
      }),
  ],
  test: { include: ['tests/**/*.test.ts'] },
}))
