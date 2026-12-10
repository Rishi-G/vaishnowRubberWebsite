'use client'

import { useEffect, useRef } from 'react'
import { DEFERRED_ATTR, TYPE_ATTR, deferScripts } from '@/lib/builder/defer-scripts'

// A Custom HTML block on the public site: the HTML exactly as the editor wrote it. Its scripts arrive inert (see
// lib/builder/defer-scripts.ts) and are started here, once, in document order. `runScripts` is off in the visual
// builder's canvas, so <script> tags an editor is still writing are not started inside the admin.
export function RawHtml({ html, runScripts = true, className }: { html: string; runScripts?: boolean; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = ref.current
    if (!root || !runScripts) return
    let cancelled = false
    // One at a time, as the HTML parser would: an embed such as `<script src=library.js></script><script>library.create()</script>`
    // needs the library loaded before the inline part runs. Each external script is awaited (loaded or failed) first.
    const start = async () => {
      for (const inert of Array.from(root.querySelectorAll<HTMLScriptElement>(`script[${DEFERRED_ATTR}]`))) {
        if (cancelled) return
        const live = document.createElement('script')
        for (const { name, value } of Array.from(inert.attributes)) {
          if (name === DEFERRED_ATTR || name === 'type' || name === TYPE_ATTR) continue
          live.setAttribute(name, value)
        }
        const type = inert.getAttribute(TYPE_ATTR)
        if (type) live.setAttribute('type', type)
        live.text = inert.text
        const waitFor = live.src && !live.hasAttribute('async') && !live.hasAttribute('defer')
          ? new Promise<void>((resolve) => { live.onload = live.onerror = () => resolve() })
          : null
        inert.replaceWith(live)
        if (waitFor) await waitFor
      }
    }
    void start()
    return () => { cancelled = true }
  }, [html, runScripts])

  return <div ref={ref} className={className} dangerouslySetInnerHTML={{ __html: deferScripts(html) }} suppressHydrationWarning />
}
