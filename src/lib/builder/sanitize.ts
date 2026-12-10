import createDOMPurify from 'dompurify'
import { JSDOM } from 'jsdom'

// Server only (it loads jsdom). The visual builder's Text block stores HTML. The editor only ever produces the
// tags below, but the stored value is plain JSON that anyone allowed to save the entry could replace, so the site
// never prints it unchecked: anything outside the editor's own vocabulary is dropped. Raw HTML has its own block
// (Custom HTML), limited to administrators and editors.

const ALLOWED_TAGS = ['p', 'br', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'strong', 'b', 'em', 'i', 'u', 's', 'code', 'pre', 'a', 'ul', 'ol', 'li', 'blockquote', 'hr']
const ALLOWED_ATTR = ['href', 'target', 'rel', 'style']
const ALIGN = /^\s*text-align\s*:\s*(left|right|center|justify)\s*;?\s*$/i

let purify: ReturnType<typeof createDOMPurify> | null = null

function instance() {
  if (purify) return purify
  purify = createDOMPurify(new JSDOM('').window as unknown as Window & typeof globalThis)
  purify.addHook('uponSanitizeAttribute', (_node, data) => {
    // The editor writes style only for text alignment; nothing else in a style attribute is kept.
    if (data.attrName === 'style' && !ALIGN.test(data.attrValue)) data.keepAttr = false
  })
  purify.addHook('afterSanitizeAttributes', (node) => {
    // A link that opens a new tab must not hand the new page a handle back to this one.
    if (node.tagName === 'A' && node.getAttribute('target') === '_blank') node.setAttribute('rel', 'noopener noreferrer')
  })
  return purify
}

export function sanitizeRichText(html: unknown): string {
  if (typeof html !== 'string' || !html) return ''
  return instance().sanitize(html, { ALLOWED_TAGS, ALLOWED_ATTR, ADD_URI_SAFE_ATTR: ['target'], ALLOWED_URI_REGEXP: /^(?:https?:|mailto:|tel:|\/|#)/i })
}
