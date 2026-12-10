'use client'

import { CodeEditor, CodeField, useField } from '@payloadcms/ui'
import type { CodeFieldClientComponent } from 'payload'
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { createPortal } from 'react-dom'

// The Custom HTML block's code field: Payload's own field (height-capped, see below), plus a "Full screen" button
// that opens Monaco, VS Code's open-source editor, over the whole window. Save (⌘S / Ctrl+S) puts the code into the
// field; the page itself is still saved with Save Draft / Publish, as for any other change.
//
// Speed: the full-screen editor is uncontrolled. Monaco owns the text and React is told nothing per keystroke; the
// code is read once, on Save. "Unsaved" is tracked with Monaco's version id (a number), and the status bar is
// written straight to the DOM. This keeps a large page (thousands of lines) as fast as in VS Code.

type MountArgs = Parameters<NonNullable<Parameters<typeof CodeEditor>[0]['onMount']>>
type Editor = MountArgs[0]
type Monaco = MountArgs[1]

const FONT = 'Menlo, Monaco, "SF Mono", Consolas, "Liberation Mono", monospace'
const colors = { bg: '#1e1e1e', bar: '#181818', border: '#2b2b2b', text: '#cccccc', muted: '#8b8b8b', accent: '#0078d4' }

/** The inline editor's height limit. Without one it grows to fit every line and then has to draw every line. */
const INLINE_MAX_HEIGHT = 480

const button = (primary = false): CSSProperties => ({
  background: primary ? colors.accent : 'transparent',
  color: primary ? '#fff' : colors.text,
  border: `1px solid ${primary ? colors.accent : '#3c3c3c'}`,
  borderRadius: 4,
  padding: '4px 12px',
  fontSize: 12.5,
  lineHeight: '20px',
  cursor: 'pointer',
  fontFamily: 'inherit',
})

const isMac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

function FullScreenEditor({ initial, readOnly, onSave, onClose }: { initial: string; readOnly: boolean; onSave: (value: string) => void; onClose: () => void }) {
  const [dirty, setDirty] = useState(false) // changes only when the "unsaved" state flips, not per keystroke
  const [wrap, setWrap] = useState(false)
  const editorRef = useRef<Editor | null>(null)
  const savedVersion = useRef(0)
  const statusRef = useRef<HTMLSpanElement>(null)
  const actions = useRef({ save: () => {}, close: () => {} })

  // The latest handlers, for the shortcuts registered once when the editor mounts.
  useEffect(() => {
    actions.current = {
      save: () => {
        const editor = editorRef.current
        if (readOnly || !editor) return
        onSave(editor.getValue())
        savedVersion.current = editor.getModel()?.getAlternativeVersionId() ?? 0
        setDirty(false)
      },
      close: () => {
        if (dirty && !window.confirm('Close without saving? Your changes in this editor will be lost.')) return
        onClose()
      },
    }
  })

  // No page scrolling behind the editor; ⌘S anywhere in it saves instead of the browser's "Save page".
  useEffect(() => {
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        actions.current.save()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = overflow
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  // Warn before leaving the page with unsaved editor changes.
  useEffect(() => {
    if (!dirty) return
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', onUnload)
    return () => window.removeEventListener('beforeunload', onUnload)
  }, [dirty])

  useEffect(() => { editorRef.current?.updateOptions({ wordWrap: wrap ? 'on' : 'off' }) }, [wrap])

  const onMount = (editor: Editor, monaco: Monaco) => {
    editorRef.current = editor
    const model = editor.getModel()
    savedVersion.current = model?.getAlternativeVersionId() ?? 0
    editor.focus()
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => actions.current.save())
    // Esc closes autocomplete and the find bar first, as in VS Code; otherwise it closes the editor.
    editor.addCommand(monaco.KeyCode.Escape, () => actions.current.close(), '!suggestWidgetVisible && !findWidgetVisible && !parameterHintsVisible')

    const writeStatus = () => {
      const position = editor.getPosition()
      if (statusRef.current && position) statusRef.current.textContent = `Ln ${position.lineNumber}, Col ${position.column} · ${(model?.getLineCount() ?? 0).toLocaleString()} lines`
    }
    writeStatus()
    editor.onDidChangeCursorPosition(writeStatus)
    editor.onDidChangeModelContent(() => {
      // Undoing back to the saved text counts as saved again, as in VS Code.
      const next = model?.getAlternativeVersionId() !== savedVersion.current
      setDirty((current) => (current === next ? current : next))
    })
  }

  const mod = isMac() ? '⌘' : 'Ctrl+'

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Custom HTML editor"
      style={{ position: 'fixed', inset: 0, zIndex: 10000, display: 'flex', flexDirection: 'column', background: colors.bg, color: colors.text, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, height: 44, padding: '0 12px', background: colors.bar, borderBottom: `1px solid ${colors.border}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 12px', height: '100%', borderTop: `2px solid ${colors.accent}`, background: colors.bg, fontSize: 13 }}>
          <span style={{ color: '#e37933', fontFamily: FONT, fontSize: 12 }}>&lt;/&gt;</span>
          <span>custom.html</span>
          <span title={dirty ? 'Unsaved changes' : 'Saved'} style={{ width: 8, height: 8, borderRadius: '50%', background: dirty ? colors.text : 'transparent' }} />
        </div>
        <div style={{ flex: 1 }} />
        {!readOnly && <button type="button" style={button()} onClick={() => editorRef.current?.getAction('editor.action.formatDocument')?.run()} title="Format document (Shift+Alt+F)">Format</button>}
        <button type="button" style={button()} onClick={() => setWrap(!wrap)} aria-pressed={wrap} title="Wrap long lines">Wrap: {wrap ? 'on' : 'off'}</button>
        <span style={{ width: 1, height: 20, background: '#3c3c3c', margin: '0 4px' }} />
        <button type="button" style={button()} onClick={() => actions.current.close()} title="Close (Esc)">Close</button>
        {!readOnly && (
          <button type="button" style={{ ...button(true), opacity: dirty ? 1 : 0.6 }} onClick={() => actions.current.save()} title={`Save into the page (${mod}S)`}>
            Save <span style={{ opacity: 0.75, marginLeft: 4 }}>{mod}S</span>
          </button>
        )}
      </div>

      <div style={{ flex: 1, minHeight: 0 }}>
        {/* Uncontrolled: defaultValue only, no value/onChange, so typing never re-renders React. */}
        <CodeEditor
          defaultValue={initial}
          defaultLanguage="html"
          theme="vs-dark"
          height="100%"
          readOnly={readOnly}
          onMount={onMount}
          options={{
            fontFamily: FONT,
            fontSize: 14,
            lineHeight: 22,
            tabSize: 2,
            insertSpaces: true,
            minimap: { enabled: true, renderCharacters: false },
            automaticLayout: true,
            scrollBeyondLastLine: false,
            padding: { top: 12, bottom: 12 },
            renderLineHighlight: 'line',
            scrollbar: { verticalScrollbarSize: 12, horizontalScrollbarSize: 12 },
          }}
        />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 16, height: 24, padding: '0 12px', background: colors.bar, borderTop: `1px solid ${colors.border}`, fontSize: 12, color: colors.muted }}>
        <span>
          {readOnly
            ? 'Read only: only administrators and editors can change Custom HTML.'
            : dirty
              ? `Unsaved: ${mod}S puts your changes into the page.`
              : 'Saved into the page. Use Save Draft or Publish to store the page.'}
        </span>
        <span style={{ flex: 1 }} />
        <span ref={statusRef} />
        <span>Spaces: 2</span>
        <span>HTML</span>
      </div>
    </div>
  )
}

export const HtmlCodeField: CodeFieldClientComponent = (props) => {
  const { path, readOnly, field } = props
  const { value, setValue } = useField<string>({ path })
  const [open, setOpen] = useState(false)
  // Payload's field with a height limit, so Monaco only draws the lines in view (see INLINE_MAX_HEIGHT).
  const capped = { ...field, admin: { ...field.admin, editorProps: { ...(field.admin?.editorProps as object | undefined), maxHeight: INLINE_MAX_HEIGHT } } } as typeof field

  return (
    <div style={{ position: 'relative' }}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Edit in a full-screen code editor"
        style={{ position: 'absolute', right: 0, top: 0, zIndex: 1, display: 'inline-flex', alignItems: 'center', gap: 6, padding: '2px 10px', fontSize: 12.5, lineHeight: '20px', borderRadius: 4, cursor: 'pointer', border: '1px solid var(--theme-elevation-150)', background: 'var(--theme-elevation-0)', color: 'var(--theme-elevation-800)' }}
      >
        <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <path d="M10 2h4v4M6 14H2v-4M14 2 9.5 6.5M2 14l4.5-4.5" />
        </svg>
        Full screen
      </button>
      <CodeField {...props} field={capped} />
      {open && createPortal(
        <FullScreenEditor initial={value ?? ''} readOnly={Boolean(readOnly)} onSave={(next) => setValue(next)} onClose={() => setOpen(false)} />,
        document.body,
      )}
    </div>
  )
}
