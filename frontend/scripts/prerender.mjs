import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'
import { publicPages, pageFor, headMarkup } from '../../shared/seo.mjs'

const dist = new URL('../dist/', import.meta.url)
const template = await readFile(new URL('index.html', dist), 'utf8')
await mkdir(new URL('.pages/', dist), { recursive: true })
const vite = await createServer({
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, watch: null },
})
try {
  const { snapshot } = await vite.ssrLoadModule('/src/PublicSnapshot.jsx')
  for (const page of [
    ...publicPages,
    pageFor('/success'),
    pageFor('/missing'),
  ]) {
    const body = page.path ? snapshot(page.path) : ''
    const html = template
      .replace('<!--mixtape-head-->', () => headMarkup(page))
      .replace(
        '<div id="root"></div>',
        () => '<div id="root">' + body + '</div>',
      )
    const filename =
      page.path === '/' ? 'index.html' : '.pages/' + page.key + '.html'
    await writeFile(new URL(filename, dist), html)
  }
} finally {
  await vite.close()
}
