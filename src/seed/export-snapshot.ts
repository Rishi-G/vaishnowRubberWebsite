/**
 * Writes what the CMS holds right now to src/seed/snapshot.json, using the same readers the live
 * site uses. The GitHub Pages build (cms.static.ts) reads this file, so run it before pushing
 * whenever content was edited in the admin:
 *
 *   npm run snapshot
 *
 * Needs the local database (vaishno.db). Files uploaded through the admin are served by the CMS at
 * /api/media/file/<name>, which does not exist on GitHub Pages. Every upload the snapshot refers to is
 * copied to public/assets/uploads/ and its URL rewritten to /assets/uploads/<name>, a static path the
 * Pages build serves (and prefixes with its base path, see scripts/static-export.mjs).
 */
import fs from 'node:fs'
import path from 'node:path'
import { PAGES } from './pages'

// lib/cms.ts imports 'server-only', a Next.js-only package that does not exist under `payload run`.
// Resolve it to an empty module for this script.
const { registerHooks } = await import('node:module')
registerHooks({
  resolve(specifier, context, nextResolve) {
    return specifier === 'server-only' ? { url: 'data:text/javascript,', shortCircuit: true } : nextResolve(specifier, context)
  },
})

const cms = await import('@/lib/cms')

const pages: Record<string, unknown> = {}
for (const slug of Object.keys(PAGES)) pages[slug] = await cms.getPage(slug as keyof typeof PAGES)

const products = await cms.getProducts()
const snapshot = {
  products,
  categories: await cms.getCategories(),
  company: await cms.getCompany(),
  settings: await cms.getSettings(),
  navigation: await cms.getNavigation(),
  theme: await cms.getTheme(),
  pages,
}

// Uploads → static copies. Payload's upload folder is media/ (collections/Media.ts: upload: true).
const UPLOAD_URL = /\/api\/media\/file\/([^"?#\\]+)/g
const outDir = 'public/assets/uploads'
const copied = new Set<string>()
const missing = new Set<string>()
const json = JSON.stringify(snapshot, null, 2).replace(UPLOAD_URL, (url, encoded: string) => {
  const name = path.basename(decodeURIComponent(encoded))
  const source = path.join('media', name)
  if (!fs.existsSync(source)) {
    missing.add(name)
    return url
  }
  fs.mkdirSync(outDir, { recursive: true })
  fs.copyFileSync(source, path.join(outDir, name))
  copied.add(name)
  return `/assets/uploads/${encodeURIComponent(name)}`
})

fs.writeFileSync('src/seed/snapshot.json', json + '\n')
console.log(`snapshot written: ${products.length} products, ${snapshot.categories.length} categories, ${Object.keys(pages).length} pages`)
console.log(`uploads copied to ${outDir}: ${copied.size}${copied.size ? ` (${[...copied].join(', ')})` : ''}`)
if (missing.size) console.warn(`uploads not found in media/ (left as CMS links, will not show on GitHub Pages): ${[...missing].join(', ')}`)
process.exit(0)
