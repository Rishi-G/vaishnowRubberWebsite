import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import type { Page } from '@/payload-types'
import { getCmsPage } from '@/lib/cms'
import { entryPath, parentSlugOf, RESERVED_SLUGS } from '@/lib/page-paths'
import { templateLayout } from '@/lib/page-templates'
import { BuilderContent } from '@/components/builder/render'
import { ClassicBody, usesBuilder } from '@/components/pages/EntryBody'
import { PageHero } from '@/components/site/HeroBanner'
import type { Crumb } from '@/components/site/PageHead'

// An editor-made page (Pages collection) at /<slug> or /<parent>/<slug>. A page has exactly one address: a nested
// page lives under its parent, and its flat address redirects there. Blank-canvas pages never reach this view in
// normal use: the proxy (src/proxy.ts) serves them as their own HTML document.

const media = (value: unknown) => (value && typeof value === 'object' && 'url' in value ? (value as { url?: string | null; alt?: string | null }) : null)

/** The page for a URL's segments, or a 404 / redirect, exactly as the route resolves it. */
async function resolve(segments: string[]): Promise<Page> {
  if (segments.length < 1 || segments.length > 2 || RESERVED_SLUGS.has(segments[0])) notFound()
  const [slug, parentSlug] = segments.length === 2 ? [segments[1], segments[0]] : [segments[0], undefined]
  const page = await getCmsPage(slug)
  if (!page) notFound()
  const actualParent = parentSlugOf(page)
  if (actualParent !== parentSlug) {
    // The flat URL of a nested page is a duplicate, so send it to the real one; any other mismatch (wrong parent, or
    // a parent on a page that has none) is simply not a page.
    if (!parentSlug && actualParent) permanentRedirect(entryPath(slug, actualParent))
    notFound()
  }
  return page
}

export async function cmsPageMetadata(segments: string[]): Promise<Metadata> {
  const page = await resolve(segments).catch(() => null)
  if (!page) return {}
  const title = page.seo?.title || page.title
  const description = page.seo?.description || page.excerpt || undefined
  const og = media(page.seo?.ogImage) ?? media(page.featuredImage)
  return {
    title,
    description,
    alternates: { canonical: page.seo?.canonicalURL || entryPath(page.slug, parentSlugOf(page)) },
    robots: page.seo?.noIndex ? { index: false, follow: false } : undefined,
    openGraph: { title, description, images: og?.url ? [og.url] : undefined },
  }
}

const WIDTH = { default: 'container py-14', narrow: 'mx-auto max-w-[820px] px-6 py-14', full: '' } as const

export async function CmsPage({ segments }: { segments: string[] }) {
  const page = await resolve(segments)
  const layout = templateLayout(page.template)
  const builder = usesBuilder(page)

  const parent = page.parent && typeof page.parent === 'object' ? page.parent : null
  const crumbs: Crumb[] = [{ label: 'Home', href: '/' }, ...(parent ? [{ label: parent.title, href: entryPath(parent.slug) }] : []), { label: page.title }]
  const image = media(page.featuredImage)
  // The site header is fixed over the page; the page header clears it, and without one this spacer does.
  const header = !layout.hero ? <div aria-hidden className="h-[130px] md:h-[106px]" /> : (
    <PageHero
      crumbs={crumbs}
      hero={{ title: page.title, lede: page.excerpt || '', mode: image?.url ? 'image' : 'default', image: image?.url ? { src: image.url, alt: image.alt || page.title } : undefined }}
    />
  )

  // A visual-builder page is laid out by its own sections (each sets its width and background).
  if (builder) {
    return (
      <>
        {header}
        <BuilderContent layout={page.layout} />
      </>
    )
  }

  return (
    <>
      {header}
      <div className={WIDTH[layout.width]}>
        <div className="cms-prose">
          <ClassicBody content={page.content} />
        </div>
      </div>
    </>
  )
}
