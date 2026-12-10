// Where an editor-made page (the Pages collection) is served. A top-level page lives at /<slug>; a page nested under a
// parent at /<parent>/<slug>. One level of nesting only, as in the News CMS this feature comes from.

/**
 * First path segments that belong to the site's own routes, the admin and the API. A page may not take one as its
 * slug (the fixed route would win and the page could never be reached), and the page route never answers for them.
 */
export const RESERVED_SLUGS = new Set([
  'admin', 'api', 'products', 'company', 'contact', 'industries', 'resources', 'career',
  'visual-editor', 'blank-page', 'assets', 'media', '_next', 'favicon.ico', 'robots.txt', 'sitemap.xml',
])

/** Lower-case letters, digits and single hyphens: a slug that needs no encoding in a URL. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function entryPath(slug: string, parentSlug?: string | null): string {
  return parentSlug ? `/${parentSlug}/${slug}` : `/${slug}`
}

// Payload returns `parent` as a populated document at depth >= 1 and as a bare id at depth 0. Only the populated
// form carries a slug, so anything else counts as "no parent".
export function parentSlugOf(doc: { parent?: unknown } | null | undefined): string | undefined {
  const parent = doc?.parent
  if (parent && typeof parent === 'object' && 'slug' in parent) {
    const slug = (parent as { slug?: unknown }).slug
    return typeof slug === 'string' && slug !== '' ? slug : undefined
  }
  return undefined
}
