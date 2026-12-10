'use client'

import { Banner, Button, CodeEditor, useAuth, useDocumentInfo, useForm, useFormFields } from '@payloadcms/ui'
import { useState } from 'react'
import { canWriteRawHtml } from '@/lib/builder/raw-html'

// WordPress's "Visual / Text" tabs for the classic editor. "Code" shows the whole body as HTML in a code editor;
// "Visual" turns the edited HTML back into rich text. Rich text cannot hold every kind of markup, so when the way
// back would lose something the editor chooses: keep the HTML exactly (as one Custom HTML block, administrators and
// editors only), let it be simplified, or keep editing. Conversions run on the server (collections/editor-fields.ts).

type Lossy = { html: string; content: unknown }

const CONTENT = 'content'

export function ContentSource() {
  const { collectionSlug } = useDocumentInfo()
  const { user } = useAuth()
  const { setModified } = useForm()
  const { content, dispatch } = useFormFields(([fields, dispatchFields]) => ({ content: fields[CONTENT]?.value, dispatch: dispatchFields }))
  const [mode, setMode] = useState<'visual' | 'code'>('visual')
  const [html, setHtml] = useState('')
  const [original, setOriginal] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [lossy, setLossy] = useState<Lossy | null>(null)
  const allowExact = canWriteRawHtml(user as never)

  const call = async (body: Record<string, unknown>) => {
    const response = await fetch(`/api/${collectionSlug}/html-source`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const json = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(json.error || `The conversion failed (${response.status}).`)
    return json
  }

  const run = async (task: () => Promise<void>) => {
    setBusy(true)
    setError('')
    try {
      await task()
    } catch (reason) {
      setError((reason as Error).message)
    } finally {
      setBusy(false)
    }
  }

  // Changing initialValue as well makes the rich text editor re-mount with the new document.
  const apply = (value: unknown) => {
    dispatch({ type: 'UPDATE', path: CONTENT, value, initialValue: value })
    setModified(true)
    setLossy(null)
    setMode('visual')
  }

  const toCode = () => run(async () => {
    const { html: source } = await call({ direction: 'toHtml', content })
    setHtml(source ?? '')
    setOriginal(source ?? '')
    setMode('code')
  })

  const toVisual = () => run(async () => {
    // Looking at the code changes nothing: go back without converting (and without risking any loss).
    if (html === original) return setMode('visual')
    const result = await call({ direction: 'toLexical', html })
    if (result.lossless) apply(result.content)
    else setLossy({ html, content: result.content })
  })

  const keepExact = () => run(async () => {
    const result = await call({ direction: 'toLexical', html: lossy!.html, keepExact: true })
    apply(result.content)
  })

  const tab = (active: boolean) => ({ buttonStyle: active ? ('primary' as const) : ('secondary' as const), size: 'small' as const, margin: false })

  return (
    <div style={{ marginBottom: 'calc(var(--base) * 0.75)' }}>
      {/* While the code editor is open, the rich text editor below is hidden, so only one copy can be edited. */}
      {mode === 'code' && <style>{`[data-field-path="${CONTENT}"]{display:none}`}</style>}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
        <Button {...tab(mode === 'visual')} disabled={busy || mode === 'visual'} onClick={toVisual}>Visual</Button>
        <Button {...tab(mode === 'code')} disabled={busy || mode === 'code'} onClick={toCode}>Code (HTML)</Button>
        {busy && <span style={{ color: 'var(--theme-elevation-500)' }}>Converting…</span>}
      </div>
      {error && <Banner type="error">{error}</Banner>}
      {mode === 'code' && (
        <>
          <CodeEditor language="html" value={html} onChange={(next) => setHtml(next ?? '')} minHeight={320} maxHeight={900} />
          <p style={{ color: 'var(--theme-elevation-500)', marginTop: 6 }}>
            Switch back to <strong>Visual</strong> to apply your HTML before saving.
            {allowExact ? ' Custom HTML blocks appear between <!--pe:html--> markers and are kept exactly.' : ''}
          </p>
        </>
      )}
      {lossy && (
        <Banner type="info">
          <p style={{ margin: '0 0 8px' }}>
            Some of this HTML cannot be shown in the visual editor (for example forms, inline styles, scripts or images that are not in the media library). Switching would simplify it.
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {allowExact && <Button buttonStyle="primary" size="small" margin={false} disabled={busy} onClick={keepExact}>Keep the HTML exactly (Custom HTML block)</Button>}
            <Button buttonStyle="secondary" size="small" margin={false} disabled={busy} onClick={() => apply(lossy.content)}>Simplify and switch</Button>
            <Button buttonStyle="secondary" size="small" margin={false} disabled={busy} onClick={() => setLossy(null)}>Keep editing the code</Button>
          </div>
        </Banner>
      )}
    </div>
  )
}
