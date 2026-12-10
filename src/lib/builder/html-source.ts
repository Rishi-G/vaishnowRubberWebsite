import { randomBytes } from 'node:crypto'
import { JSDOM } from 'jsdom'
import { convertHTMLToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import { convertLexicalToHTML } from '@payloadcms/richtext-lexical/html'
import type { HTMLConvertersFunction } from '@payloadcms/richtext-lexical/html'
import type { Payload } from 'payload'
import { contentFeatures } from './content-editor'
import { CUSTOM_HTML_BLOCK } from './raw-html'

// The classic editor's "Code" tab, as in WordPress's Visual/Text tabs: the rich text shown as HTML, and HTML turned
// back into rich text. Rich text cannot hold every kind of markup (forms, inline styles, scripts), so the way back
// reports whether anything was lost; the admin then offers to keep the HTML exactly, as one Custom HTML block.
// Custom HTML blocks survive the round trip: they are written between marker comments and read back verbatim.

const OPEN = '<!--pe:html-->'
const CLOSE = '<!--/pe:html-->'
const MARKED = /<!--pe:html-->([\s\S]*?)<!--\/pe:html-->/g

type Node = { type?: string; children?: Node[]; [key: string]: unknown }
type EditorState = { root: Node & { children: Node[] } }

const escapeAttr = (value: unknown) => String(value ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/** Rich text to HTML. `marked` wraps Custom HTML in marker comments, so the Code tab can read it back verbatim. */
export const htmlConverters = (marked: boolean): HTMLConvertersFunction => ({ defaultConverters }) => ({
  ...defaultConverters,
  // In the admin an image is stored as a bare media id until populated; the route populates it before converting.
  upload: ({ node }: { node: { value?: unknown; fields?: { alt?: string } } }) => {
    const doc = node.value as { url?: string; alt?: string; width?: number; height?: number } | null
    if (!doc || typeof doc !== 'object' || !doc.url) return ''
    return `<img src="${escapeAttr(doc.url)}" alt="${escapeAttr(node.fields?.alt || doc.alt)}"${doc.width ? ` width="${doc.width}"` : ''}${doc.height ? ` height="${doc.height}"` : ''} />`
  },
  blocks: {
    [CUSTOM_HTML_BLOCK]: ({ node }: { node: { fields?: { html?: unknown } } }) => {
      const html = typeof node.fields?.html === 'string' ? node.fields.html : ''
      return marked ? `${OPEN}${html}${CLOSE}` : html
    },
  },
})

/** Fill in each image's media record (the admin sends ids), so it can be written as an <img>. */
async function populateUploads(payload: Payload, nodes: Node[]): Promise<Node[]> {
  return Promise.all(nodes.map(async (node) => {
    if (node.type === 'upload' && (typeof node.value === 'number' || typeof node.value === 'string')) {
      const doc = await payload.findByID({ collection: 'media', id: node.value as number, depth: 0, disableErrors: true })
      return { ...node, value: doc ?? null }
    }
    return Array.isArray(node.children) ? { ...node, children: await populateUploads(payload, node.children) } : node
  }))
}

/**
 * Payload's converters write editor bookkeeping into the HTML (empty class and style attributes, value="1" on list
 * items, list-bullet / list-number classes). Remove it so the Code tab shows clean HTML that reads back the same.
 * Only the generated parts are tidied: Custom HTML between the markers is the editor's own and is left untouched.
 */
export function tidyGenerated(html: string): string {
  const tidy = (fragment: string) => {
    if (!fragment.trim()) return fragment
    const { document } = new JSDOM(`<!doctype html><body>${fragment}</body>`).window
    for (const element of Array.from(document.body.querySelectorAll('*'))) {
      for (const name of ['class', 'style']) if (element.getAttribute(name)?.trim() === '') element.removeAttribute(name)
      if (element.tagName === 'LI') element.removeAttribute('value')
      if ((element.tagName === 'UL' && element.className === 'list-bullet') || (element.tagName === 'OL' && element.className === 'list-number')) element.removeAttribute('class')
    }
    return document.body.innerHTML
  }
  let out = ''
  let last = 0
  for (const match of html.matchAll(MARKED)) {
    out += tidy(html.slice(last, match.index)) + match[0]
    last = match.index! + match[0].length
  }
  return out + tidy(html.slice(last))
}

export async function lexicalToSource(payload: Payload, content: unknown): Promise<string> {
  const state = content as EditorState | null
  if (!state?.root?.children) return ''
  const data = { ...state, root: { ...state.root, children: await populateUploads(payload, state.root.children) } }
  return tidyGenerated(convertLexicalToHTML({ data: data as never, converters: htmlConverters(true), disableContainer: true }))
}

const newBlockId = () => randomBytes(12).toString('hex')
const htmlBlock = (html: string): Node => ({ type: 'block', version: 2, format: '', fields: { id: newBlockId(), blockName: '', blockType: CUSTOM_HTML_BLOCK, html } })

/** Images come back as `{ pending: { src } }`; match each to its media record by file name, or drop it. */
async function resolveUploads(payload: Payload, nodes: Node[], lost: { count: number }): Promise<Node[]> {
  const out: Node[] = []
  for (const node of nodes) {
    if (node.type === 'upload' && !node.value) {
      const src = (node.pending as { src?: string } | undefined)?.src ?? ''
      const filename = decodeURIComponent(src.split(/[?#]/)[0].split('/').pop() ?? '')
      const found = filename ? await payload.find({ collection: 'media', where: { filename: { equals: filename } }, limit: 1, depth: 0 }) : null
      const doc = found?.docs[0]
      if (doc) out.push({ type: 'upload', version: 3, format: '', relationTo: 'media', value: doc.id, fields: null })
      else lost.count++
      continue
    }
    out.push(Array.isArray(node.children) ? { ...node, children: await resolveUploads(payload, node.children, lost) } : node)
  }
  return out
}

/**
 * Are two HTML strings the same markup? Whitespace, attribute quoting and blank-line spacing aside: the editor
 * writes an empty line as <p><br></p>, drops trailing <br>s and trims spaces at the ends of a block, none of which
 * changes what a reader sees.
 */
export function sameMarkup(a: string, b: string): boolean {
  const normal = (html: string) =>
    new JSDOM(`<!doctype html><body>${html}</body>`).window.document.body.innerHTML
      .replace(/>\s+</g, '><')
      .replace(/\s+/g, ' ')
      .replace(/(?:<br>)+<\/p>/g, '</p>')
      // Spaces at the start or end of a paragraph, heading or list item are not displayed.
      .replace(/(<(?:p|h[1-6]|li)>) /g, '$1')
      .replace(/ (<\/(?:p|h[1-6]|li)>)/g, '$1')
      .trim()
  return normal(a) === normal(b)
}

export async function sourceToLexical(payload: Payload, html: string): Promise<{ content: EditorState; lossless: boolean }> {
  const editorConfig = await editorConfigFactory.fromFeatures({ config: payload.config, features: contentFeatures as never })
  const children: Node[] = []
  const lost = { count: 0 }
  let last = 0
  const convert = async (fragment: string) => {
    if (!fragment.trim()) return
    const state = convertHTMLToLexical({ editorConfig, html: fragment, JSDOM }) as unknown as EditorState
    children.push(...(await resolveUploads(payload, state.root.children ?? [], lost)))
  }
  for (const match of html.matchAll(MARKED)) {
    await convert(html.slice(last, match.index))
    children.push(htmlBlock(match[1]))
    last = match.index! + match[0].length
  }
  await convert(html.slice(last))
  // An empty document still needs one paragraph for the editor to put the cursor in.
  if (!children.length) children.push({ type: 'paragraph', version: 1, format: '', indent: 0, direction: null, textFormat: 0, textStyle: '', children: [] })

  const content: EditorState = { root: { type: 'root', format: '', indent: 0, version: 1, direction: null, children } }
  const lossless = lost.count === 0 && sameMarkup(html, await lexicalToSource(payload, content))
  return { content, lossless }
}

/** The whole HTML kept exactly as written: one Custom HTML block. */
export const sourceAsHtmlBlock = (html: string): EditorState => ({ root: { type: 'root', format: '', indent: 0, version: 1, direction: null, children: [htmlBlock(html)] } })
