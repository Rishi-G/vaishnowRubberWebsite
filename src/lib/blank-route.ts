import { RESERVED_SLUGS } from './page-paths'

// Blank-canvas pages (template "blank", classic editor) are served as the editor's own HTML document, with none of the
// site's layout, CSS, fonts or scripts, like a WordPress page made of one Custom HTML block on a blank template.
// A Next.js page always renders inside the site layout (which loads the site CSS, header and footer), so such URLs are
// rewritten by the proxy (src/proxy.ts) to a route handler (app/blank-page) that returns the document itself.
// Nothing here imports Payload: the proxy bundles this file.

/** The internal path the proxy rewrites blank-canvas URLs to. Not a public URL: it answers only rewritten requests. */
export const BLANK_ROUTE = '/blank-page'
/** Set by the proxy on the rewritten request. */
export const BLANK_HEADER = 'x-vx-blank-page'

/**
 * The page a URL may show: `/<slug>` or `/<parent>/<slug>`. Null for anything else, including the site's own
 * routes. Slugs are decoded; a malformed encoding is not a page.
 */
export function entryFromPath(pathname: string): { slug: string; parent?: string } | null {
  const match = /^\/([^/.]+)(?:\/([^/.]+))?\/?$/.exec(pathname)
  if (!match || RESERVED_SLUGS.has(match[1])) return null
  try {
    const first = decodeURIComponent(match[1])
    return match[2] === undefined ? { slug: first } : { slug: decodeURIComponent(match[2]), parent: first }
  } catch {
    return null
  }
}
