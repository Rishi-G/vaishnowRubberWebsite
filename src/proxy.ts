import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { createClient, type Client } from '@libsql/client'
import { BLANK_HEADER, BLANK_ROUTE, entryFromPath } from '@/lib/blank-route'

// Next 16 renamed the `middleware` convention to `proxy`; it runs on the Node.js runtime.
// One job: a blank-canvas page (Pages collection, template "Blank canvas", classic editor) is the editor's own HTML
// document, so it is served by a route handler outside the site layout and its CSS (app/blank-page). The visitor's
// URL stays the same. The page's template is read straight from SQLite: calling the app's own API from here would
// hold one request slot while waiting on another.

let db: Client | null = null
const database = () => (db ??= createClient({ url: process.env.DATABASE_URL || 'file:./vaishno.db' }))

// Each answer is kept for a few seconds, so a busy page costs one query per few seconds and a change shows almost at once.
const TTL = 5_000
const seen = new Map<string, { at: number; blank: boolean }>()

async function isBlankCanvas(slug: string): Promise<boolean> {
  const hit = seen.get(slug)
  if (hit && Date.now() - hit.at < TTL) return hit.blank
  let blank = false
  try {
    const { rows } = await database().execute({
      sql: "select template, editor_mode from pages where slug = ? and _status = 'published' limit 1",
      args: [slug],
    })
    blank = rows[0]?.template === 'blank' && rows[0]?.editor_mode !== 'builder'
  } catch {
    // If this cannot be read (say the table does not exist yet), show the normal page.
  }
  if (seen.size >= 1000) seen.clear()
  seen.set(slug, { at: Date.now(), blank })
  return blank
}

export async function proxy(request: NextRequest) {
  const { pathname, search, origin } = request.nextUrl
  const entry = entryFromPath(pathname)
  if (entry && (await isBlankCanvas(entry.slug))) {
    const segments = [entry.parent, entry.slug].filter((s): s is string => s !== undefined).map(encodeURIComponent)
    const headers = new Headers(request.headers)
    headers.set(BLANK_HEADER, '1')
    return NextResponse.rewrite(new URL(`${BLANK_ROUTE}/${segments.join('/')}${search}`, origin), { request: { headers } })
  }
  return NextResponse.next()
}

export const config = {
  // Only one- or two-segment paths can be pages; skip Next internals, the admin, the API, uploads and static files.
  matcher: ['/((?!_next/|api/|admin|assets/|documents/|media/|visual-editor|blank-page|.*\\.[a-z0-9]+$).*)'],
}
