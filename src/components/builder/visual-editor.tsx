'use client'

import '@puckeditor/core/no-external.css'
import { Puck, useGetPuck } from '@puckeditor/core'
import type { Data } from '@puckeditor/core'
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { editorConfigFor } from '@/lib/builder/config'
import { BUILDER_MESSAGES, type BuilderMessage } from '@/lib/builder/messages'

// The drag-and-drop editor. It runs inside a full-screen frame that the admin's "Visual builder" field opens
// (components/admin/visual-builder-field.tsx); the two talk only through same-origin postMessage. The admin sends
// the current layout in, and "Apply" sends the edited layout back into the admin form, where it is saved with
// Payload's own Save / Publish buttons, versions and drafts. This page stores nothing itself.

const EMPTY: Data = { root: { props: {} }, content: [] }

// Whether the page is framed never changes while it is open, so there is nothing to subscribe to.
const subscribeNever = () => () => {}

const send = (message: BuilderMessage) => window.parent.postMessage(message, window.location.origin)

// Real <button>s (Puck's own Button renders a div here, which keyboards and screen readers cannot use).
const action = (primary: boolean) => ({
  padding: '8px 16px',
  borderRadius: 6,
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
  border: `1px solid ${primary ? '#1d4ed8' : '#cbd5e1'}`,
  background: primary ? '#1d4ed8' : '#fff',
  color: primary ? '#fff' : '#0f172a',
})

function HeaderActions() {
  const getPuck = useGetPuck()
  return (
    <div style={{ display: 'flex', gap: 8 }}>
      <button type="button" style={action(false)} onClick={() => send({ type: BUILDER_MESSAGES.cancel })}>Cancel</button>
      <button type="button" style={action(true)} onClick={() => send({ type: BUILDER_MESSAGES.apply, data: getPuck().appState.data })}>Apply changes</button>
    </div>
  )
}

export function VisualEditor({ allowRawHtml }: { allowRawHtml: boolean }) {
  const [initial, setInitial] = useState<{ data: Data; title: string } | null>(null)
  const config = useMemo(() => editorConfigFor(allowRawHtml), [allowRawHtml])
  // Known only in the browser. The server snapshot (null) is used while hydrating, so both renders match.
  const framed = useSyncExternalStore(subscribeNever, () => window.parent !== window, () => null)

  useEffect(() => {
    const onMessage = (event: MessageEvent<BuilderMessage>) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return
      if (event.data?.type === BUILDER_MESSAGES.init) {
        const data = event.data.data
        setInitial({ data: data && typeof data === 'object' && Array.isArray((data as Data).content) ? (data as Data) : EMPTY, title: event.data.title || 'Untitled' })
      }
    }
    window.addEventListener('message', onMessage)
    if (window.parent !== window) send({ type: BUILDER_MESSAGES.ready })
    return () => window.removeEventListener('message', onMessage)
  }, [])

  if (framed === false) {
    return <p className="p-10 text-center">Open the visual builder from a page in the admin (Editor: Visual builder).</p>
  }
  if (!initial) return <p className="p-10 text-center text-ink">Loading the builder…</p>

  return (
    <Puck
      config={config}
      data={initial.data}
      headerTitle={initial.title}
      height="100vh"
      overrides={{ headerActions: () => <HeaderActions /> }}
    />
  )
}
