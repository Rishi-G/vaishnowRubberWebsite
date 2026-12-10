'use client'

import { Button, FieldDescription, FieldLabel, useDocumentInfo, useField, useForm } from '@payloadcms/ui'
import type { JSONFieldClientComponent } from 'payload'
import { useCallback, useEffect, useRef, useState } from 'react'
import { BUILDER_MESSAGES, type BuilderMessage } from '@/lib/builder/messages'

// The "Visual builder" field of a post or page (Editor: Visual builder). Instead of raw JSON it shows what the
// layout holds and opens the drag-and-drop builder full-screen (app/(frontend)/visual-editor). "Apply changes"
// there puts the new layout into this form; the editor then saves with Payload's own Save / Publish buttons.

type Node = { type?: string; props?: Record<string, unknown> }

function countBlocks(value: unknown): number {
  let count = 0
  const visit = (item: unknown) => {
    if (Array.isArray(item)) return item.forEach(visit)
    if (!item || typeof item !== 'object') return
    const node = item as Node
    if (typeof node.type === 'string' && node.props) count++
    if (node.props) Object.values(node.props).forEach((prop) => Array.isArray(prop) && prop.forEach(visit))
  }
  visit((value as { content?: unknown } | null)?.content)
  return count
}

export const VisualBuilderField: JSONFieldClientComponent = ({ field, path }) => {
  const { value, setValue } = useField<unknown>({ path })
  const { setModified } = useForm()
  const { title } = useDocumentInfo()
  const [open, setOpen] = useState(false)
  const frame = useRef<HTMLIFrameElement>(null)
  const blocks = countBlocks(value)

  const close = useCallback(() => setOpen(false), [])

  useEffect(() => {
    if (!open) return
    const onMessage = (event: MessageEvent<BuilderMessage>) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return
      const message = event.data
      if (message?.type === BUILDER_MESSAGES.ready) {
        frame.current?.contentWindow?.postMessage({ type: BUILDER_MESSAGES.init, data: value ?? null, title: title || 'Untitled' } satisfies BuilderMessage, window.location.origin)
      } else if (message?.type === BUILDER_MESSAGES.apply) {
        setValue(message.data)
        setModified(true)
        close()
      } else if (message?.type === BUILDER_MESSAGES.cancel) {
        close()
      }
    }
    window.addEventListener('message', onMessage)
    // The admin page behind the builder must not scroll while it is open.
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('message', onMessage)
      document.body.style.overflow = overflow
    }
  }, [open, value, title, setValue, setModified, close])

  return (
    <div className="field-type json" style={{ marginBottom: 'var(--base)' }}>
      <FieldLabel label={field.label} path={path} />
      <div style={{ border: '1px solid var(--theme-elevation-150)', borderRadius: 'var(--style-radius-m)', padding: 'calc(var(--base) * 1.25)', display: 'flex', alignItems: 'center', gap: 'var(--base)', flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 240px' }}>
          <strong>{blocks ? `${blocks} element${blocks === 1 ? '' : 's'} on this page` : 'This page has no elements yet'}</strong>
          <div style={{ color: 'var(--theme-elevation-500)', marginTop: 4 }}>
            Drag sections, columns, text, images, buttons, video and HTML onto the page and see it as visitors will.
          </div>
        </div>
        <Button buttonStyle="primary" size="medium" margin={false} onClick={() => setOpen(true)}>Open visual builder</Button>
      </div>
      <FieldDescription description={field.admin?.description ?? 'After "Apply changes" in the builder, save or publish this page as usual.'} path={path} />
      {open && (
        <div role="dialog" aria-modal="true" aria-label="Visual builder" style={{ position: 'fixed', inset: 0, zIndex: 10000, background: '#fff' }}>
          <iframe ref={frame} src="/visual-editor" title="Visual builder" style={{ border: 0, width: '100%', height: '100%' }} />
        </div>
      )}
    </div>
  )
}
