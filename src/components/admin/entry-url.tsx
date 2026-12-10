'use client'

import { useDocumentInfo, useFormFields } from '@payloadcms/ui'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { entryPath } from '@/lib/page-paths'

// The "Page URL" panel in a post's or page's sidebar: the address this entry is served at, worked out from the slug and
// (for pages) the parent as they are typed, so the editor sees the URL before saving. Styled like the kiosk
// "Generated Page URLs" panel (components/admin/kiosk.tsx).

const subscribeNever = () => () => {}
// The configured site address; without one, the address the admin is open on. Read in the browser only, so the
// panel hydrates without a mismatch.
const useOrigin = () =>
  useSyncExternalStore(subscribeNever, () => process.env.NEXT_PUBLIC_SERVER_URL || window.location.origin, () => '')

const box = {
  background: 'var(--theme-elevation-50)',
  border: '1px solid var(--theme-elevation-100)',
  borderRadius: '3px',
  padding: 'calc(var(--base) / 3)',
  wordBreak: 'break-all' as const,
}
const muted = { color: 'var(--theme-elevation-500)', margin: 'calc(var(--base) / 4) 0 0' }

/** The parent page's slug; the form holds only its id. */
function useParentSlug(parent: unknown): { slug: string | null; loading: boolean } {
  const id = parent && typeof parent === 'object' ? (parent as { id?: unknown }).id : parent
  const key = typeof id === 'number' || (typeof id === 'string' && id !== '') ? String(id) : null
  const [found, setFound] = useState<{ key: string; slug: string | null } | null>(null)

  useEffect(() => {
    if (!key) return
    const controller = new AbortController()
    fetch(`/api/pages/${encodeURIComponent(key)}?depth=0&select[slug]=true`, { credentials: 'include', signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((doc: { slug?: string } | null) => setFound({ key, slug: doc?.slug || null }))
      .catch(() => {})
    return () => controller.abort()
  }, [key])

  if (!key) return { slug: null, loading: false }
  return found?.key === key ? { slug: found.slug, loading: false } : { slug: null, loading: true }
}

export function EntryUrl() {
  const { hasPublishedDoc } = useDocumentInfo()
  const { slug, parent } = useFormFields(([fields]) => ({ slug: fields.slug?.value, parent: fields.parent?.value }))
  const origin = useOrigin()
  const parentSlug = useParentSlug(parent)

  const cleanSlug = typeof slug === 'string' ? slug.trim() : ''
  const path = cleanSlug ? entryPath(cleanSlug, parentSlug.slug) : null
  const href = path ? `${origin}${path}` : null

  return (
    <div className="field-type" style={{ marginBottom: 'var(--base)' }}>
      <h3 style={{ marginBottom: 'calc(var(--base) / 4)' }}>Page URL</h3>
      <div style={box}>
        {!href ? (
          <span style={{ color: 'var(--theme-elevation-500)' }}>Enter a slug to see the address.</span>
        ) : parentSlug.loading ? (
          <span style={{ color: 'var(--theme-elevation-500)' }}>Working out the address…</span>
        ) : hasPublishedDoc ? (
          <a href={href} target="_blank" rel="noopener noreferrer">{href}</a>
        ) : (
          <span>{href}</span>
        )}
      </div>
      {href && !parentSlug.loading && (
        <>
          {!hasPublishedDoc && <p style={muted}>The page is live at this address once it is published.</p>}
          {parentSlug.slug && <p style={muted}>{origin}{entryPath(cleanSlug)} redirects here.</p>}
        </>
      )}
    </div>
  )
}
