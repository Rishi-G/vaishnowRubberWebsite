import type { Metadata } from 'next'
import { getCmsPagePaths } from '@/lib/cms'
import { CmsPage, cmsPageMetadata } from '@/views/CmsPage'

// Pages that editors create in the admin (Content › Pages), at /<slug> or /<parent>/<slug>. The site's own routes
// (/products, /company, ...) are more specific, so they always win over this one.

type Props = { params: Promise<{ slug: string[] }> }

export async function generateStaticParams() {
  const pages = await getCmsPagePaths()
  return pages.map(({ slug, parent }) => ({ slug: parent ? [parent, slug] : [slug] }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return cmsPageMetadata((await params).slug)
}

export default async function Page({ params }: Props) {
  return <CmsPage segments={(await params).slug} />
}
