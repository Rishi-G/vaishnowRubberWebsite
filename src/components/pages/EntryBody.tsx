import { RichText } from '@payloadcms/richtext-lexical/react'
import type { JSXConvertersFunction } from '@payloadcms/richtext-lexical/react'
import { RawHtml } from '@/components/raw-html'
import { CUSTOM_HTML_BLOCK } from '@/lib/builder/raw-html'

// The classic editor's body. Its Custom HTML blocks print their HTML as written (administrators and editors only,
// enforced when the entry is saved); everything else is Payload's own safe rich text rendering.
const converters: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  blocks: {
    [CUSTOM_HTML_BLOCK]: ({ node }: { node: { fields?: { html?: unknown } } }) =>
      typeof node.fields?.html === 'string' && node.fields.html.trim() ? <RawHtml html={node.fields.html} /> : null,
  },
})

export function ClassicBody({ content }: { content: unknown }) {
  if (!content || typeof content !== 'object') return null
  return <RichText data={content as Parameters<typeof RichText>[0]['data']} converters={converters} />
}

/** Which editor an entry was written with. Entries saved before the switch existed are classic. */
export const usesBuilder = (entry: { editorMode?: unknown } | null | undefined): boolean => entry?.editorMode === 'builder'
