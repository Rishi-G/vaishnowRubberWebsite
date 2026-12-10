import { convertLexicalToHTML } from '@payloadcms/richtext-lexical/html'
import { htmlConverters } from './builder/html-source'

// The response for a blank-canvas page (see lib/blank-route.ts): the entry's HTML as the whole document.

// Empty paragraphs the rich text editor keeps around a block (`<p></p>`, `<p><br></p>`, with or without attributes).
const EMPTY_PARAGRAPHS_START = /^(?:\s|<p\b[^>]*>(?:\s|&nbsp;|<br\s*\/?>)*<\/p>)+/i
const EMPTY_PARAGRAPHS_END = /(?:\s|<p\b[^>]*>(?:\s|&nbsp;|<br\s*\/?>)*<\/p>)+$/i
const FULL_DOCUMENT = /^(?:<!--[\s\S]*?-->\s*)*(?:<!doctype\b|<html\b)/i

const escapeText = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/**
 * The document to send. HTML that is already a complete document (it starts with <!doctype> or <html>) is sent
 * exactly as written. Anything else is put in a minimal page (character set, mobile viewport and title) with no
 * styles, so it shows with the browser's defaults.
 */
export function asDocument(html: string, title: string): string {
  // Nothing may come before a <!doctype>: even an empty paragraph would put the browser into quirks mode.
  const body = html.replace(EMPTY_PARAGRAPHS_START, '').replace(EMPTY_PARAGRAPHS_END, '')
  if (FULL_DOCUMENT.test(body)) return body
  return `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${escapeText(title)}</title>\n</head>\n<body>\n${body}\n</body>\n</html>\n`
}

/** The classic editor's content as HTML: Custom HTML exactly as written, images from the (populated) media library. */
export function blankPageHtml(content: unknown): string {
  const state = content as { root?: { children?: unknown[] } } | null
  if (!state?.root?.children) return ''
  return convertLexicalToHTML({ data: state as never, converters: htmlConverters(false), disableContainer: true })
}
