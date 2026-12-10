'use client'

import { FieldLabel } from '@puckeditor/core'
import { useEffect, useState } from 'react'
import type { KeyboardEvent } from 'react'

// Field editors for the visual builder's side panel (lib/builder/config.tsx). They run in the builder page, which
// is same-origin with Payload, so the signed-in editor's session cookie authorises the media library request.

export type MediaValue = { id: number; url: string; alt?: string; width?: number; height?: number } | null

type MediaDoc = { id: number; url?: string; alt?: string; width?: number; height?: number; mimeType?: string; sizes?: { card?: { url?: string } } }

const box = { border: '1px solid var(--puck-color-grey-09, #ddd)', borderRadius: 6, background: '#fff' } as const

// Puck labels its built-in fields but not custom ones, so each field below draws its own label.
export function MediaField({ label, value, onChange, readOnly }: { label: string; value: MediaValue; onChange: (value: MediaValue) => void; readOnly?: boolean }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [docs, setDocs] = useState<MediaDoc[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    const params = new URLSearchParams({ limit: '30', sort: '-createdAt', depth: '0', 'where[mimeType][like]': 'image' })
    if (query.trim()) params.set('where[alt][like]', query.trim())
    const timer = setTimeout(() => {
      fetch(`/api/media?${params}`, { credentials: 'include', signal: controller.signal })
        .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
        .then((json: { docs?: MediaDoc[] }) => { setDocs(json.docs ?? []); setError('') })
        .catch((reason: Error) => { if (reason.name !== 'AbortError') setError('The media library could not be loaded.') })
    }, 250) // wait for typing to pause before searching
    return () => { clearTimeout(timer); controller.abort() }
  }, [open, query])

  return (
    <FieldLabel label={label} el="div" readOnly={readOnly}>
    <div style={{ display: 'grid', gap: 8 }}>
      {value?.url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value.url} alt={value.alt || ''} style={{ ...box, width: '100%', maxHeight: 160, objectFit: 'contain' }} />
      ) : (
        <div style={{ ...box, padding: 16, textAlign: 'center', color: '#777', fontSize: 13 }}>No image chosen</div>
      )}
      {!readOnly && (
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" onClick={() => setOpen(!open)} style={{ ...box, flex: 1, padding: '6px 10px', cursor: 'pointer' }}>
            {open ? 'Close library' : value ? 'Change image' : 'Choose from media library'}
          </button>
          {value && <button type="button" onClick={() => onChange(null)} style={{ ...box, padding: '6px 10px', cursor: 'pointer' }}>Remove</button>}
        </div>
      )}
      {open && (
        <div style={{ ...box, padding: 8, display: 'grid', gap: 8 }}>
          <input type="search" placeholder="Search by alt text" value={query} onChange={(event) => setQuery(event.target.value)} style={{ ...box, padding: '6px 8px' }} />
          {error && <p style={{ color: '#b00020', fontSize: 13, margin: 0 }}>{error}</p>}
          {!docs && !error && <p style={{ fontSize: 13, margin: 0 }}>Loading…</p>}
          {docs && docs.length === 0 && <p style={{ fontSize: 13, margin: 0 }}>No images found. Upload them under Content › Media.</p>}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, maxHeight: 260, overflowY: 'auto' }}>
            {docs?.filter((doc) => doc.url).map((doc) => (
              <button
                key={doc.id}
                type="button"
                title={doc.alt}
                onClick={() => { onChange({ id: doc.id, url: doc.url!, alt: doc.alt, width: doc.width, height: doc.height }); setOpen(false) }}
                style={{ ...box, padding: 0, aspectRatio: '1', overflow: 'hidden', cursor: 'pointer', outline: value?.id === doc.id ? '2px solid #2563eb' : undefined }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={doc.sizes?.card?.url || doc.url} alt={doc.alt || ''} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
    </FieldLabel>
  )
}

export function CodeField({ label, value, onChange, readOnly }: { label: string; value: string; onChange: (value: string) => void; readOnly?: boolean }) {
  // Tab indents instead of leaving the box, as in a code editor.
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Tab' || event.shiftKey) return
    event.preventDefault()
    const target = event.currentTarget
    const { selectionStart: start, selectionEnd: end } = target
    const next = `${target.value.slice(0, start)}  ${target.value.slice(end)}`
    onChange(next)
    requestAnimationFrame(() => target.setSelectionRange(start + 2, start + 2))
  }
  return (
    <FieldLabel label={label} el="div" readOnly={readOnly}>
    <textarea
      value={value ?? ''}
      readOnly={readOnly}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={onKeyDown}
      spellCheck={false}
      autoCapitalize="off"
      autoCorrect="off"
      rows={16}
      placeholder={'<div class="my-widget">…</div>'}
      style={{ ...box, width: '100%', padding: 10, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 12.5, lineHeight: 1.5, background: '#0f172a', color: '#e2e8f0', resize: 'vertical' }}
    />
    </FieldLabel>
  )
}
