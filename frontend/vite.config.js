import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { headMarkup, pageFor } from '../shared/seo.mjs'
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'mixtape-development-head',
      apply: 'serve',
      transformIndexHtml(html, ctx) {
        const { pathname } = new URL(
          ctx.originalUrl || ctx.path,
          'http://localhost',
        )
        return html.replace(
          '<!--mixtape-head-->',
          headMarkup(pageFor(pathname)),
        )
      },
    },
  ],
  server: { port: 5173, proxy: { '/api': 'http://127.0.0.1:4000' } },
})
