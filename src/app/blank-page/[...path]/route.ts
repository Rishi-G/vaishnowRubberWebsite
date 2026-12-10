import { asDocument, blankPageHtml } from '@/lib/blank-page'
import { BLANK_HEADER } from '@/lib/blank-route'
import { getCmsPage } from '@/lib/cms'
import { entryPath, parentSlugOf } from '@/lib/page-paths'

// A blank-canvas page, served as the editor's own HTML document (see lib/blank-route.ts). Reached only through the
// proxy's rewrite of /<slug> or /<parent>/<slug>; it repeats the page route's checks, so it never shows anything the
// normal page route would not.

export const dynamic = 'force-dynamic'

const notFound = () => new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  if (request.headers.get(BLANK_HEADER) !== '1') return notFound()
  const { path } = await params
  if (path.length < 1 || path.length > 2) return notFound()
  const [slug, parent] = path.length === 2 ? [path[1], path[0]] : [path[0], undefined]

  const page = await getCmsPage(slug)
  if (!page || page.template !== 'blank' || page.editorMode === 'builder') return notFound()

  // As on the normal page: a nested page has one URL, under its parent.
  const actualParent = parentSlugOf(page)
  if (actualParent !== parent) {
    if (!parent && actualParent) return new Response(null, { status: 308, headers: { Location: entryPath(slug, actualParent) } })
    return notFound()
  }

  const headers: Record<string, string> = {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'private, no-cache, no-store, max-age=0, must-revalidate',
  }
  if (page.seo?.noIndex) headers['X-Robots-Tag'] = 'noindex'
  return new Response(asDocument(blankPageHtml(page.content), page.seo?.title || page.title || ''), { headers })
}
