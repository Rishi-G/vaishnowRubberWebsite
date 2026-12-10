import { APIError, addDataAndFileToRequest } from 'payload'
import type { CollectionBeforeChangeHook, Endpoint, Field } from 'payload'
import { contentEditor } from '../lib/builder/content-editor'
import { lexicalToSource, sourceAsHtmlBlock, sourceToLexical } from '../lib/builder/html-source'
import { addsOrChangesHtml, canWriteRawHtml, entryHtml } from '../lib/builder/raw-html'
import { LayoutError, normalizeLayout } from '../lib/builder/layout-schema'

// How a post or page is written, as with WPBakery's "Classic mode / Backend editor" switch: the classic rich text
// (with a Visual / Code toggle and Custom HTML blocks), or the visual drag-and-drop builder. Used by Pages.

type EditorData = { editorMode?: unknown } | null | undefined
type RichNode = { type?: string; children?: unknown[] } | null | undefined

const isBuilder = (data: EditorData) => data?.editorMode === 'builder'
const isClassic = (data: EditorData) => !isBuilder(data)

const isEmptyRichText = (value: unknown): boolean => {
  const children = (value as { root?: { children?: unknown } } | null)?.root?.children
  if (!Array.isArray(children) || children.length === 0) return true
  return children.every((node: RichNode) => node?.type === 'paragraph' && (!node.children || node.children.length === 0))
}

export const editorFields: Field[] = [
  {
    name: 'editorMode',
    label: 'Editor',
    type: 'select',
    defaultValue: 'classic',
    options: [
      { label: 'Classic editor', value: 'classic' },
      { label: 'Visual builder (drag and drop)', value: 'builder' },
    ],
    admin: {
      position: 'sidebar',
      description: 'Switching keeps what was written in the other editor; the site shows only the one chosen here.',
    },
  },
  {
    name: 'contentSource',
    type: 'ui',
    admin: { condition: isClassic, components: { Field: '/components/admin/content-source#ContentSource' } },
  },
  {
    name: 'content',
    type: 'richText',
    editor: contentEditor,
    // Required for the classic editor only: a visual-builder entry has its layout instead.
    validate: (value: unknown, { siblingData }: { siblingData?: EditorData }) => (isClassic(siblingData) && isEmptyRichText(value) ? 'Content is required.' : true),
    admin: { condition: isClassic },
  },
  {
    name: 'layout',
    label: 'Visual builder',
    type: 'json',
    admin: { condition: isBuilder, components: { Field: '/components/admin/visual-builder-field#VisualBuilderField' } },
  },
]

const badRequest = (message: string) => new APIError(message, 400, null, true)

/**
 * Every save of a post or page, whoever makes it:
 * 1. `content` must be a rich text document and `layout` a builder layout (or empty). A JSON string is refused: the
 *    database would read it back as an object, past the checks below.
 * 2. The layout is rebuilt from known components and its Text sanitized (lib/builder/layout-schema.ts).
 * 3. Raw HTML runs on the public site, so only administrators and editors may add or change it (WordPress's
 *    unfiltered_html). An author's save that adds or edits a Custom HTML snippet is refused; one that leaves the
 *    existing snippets alone, or removes them, goes through. Saves with no user (server scripts) skip this step only.
 */
export const guardEditorContent: CollectionBeforeChangeHook = ({ data, originalDoc, req }) => {
  if (!data) return data
  if (data.content !== undefined && data.content !== null && (typeof data.content !== 'object' || Array.isArray(data.content))) {
    throw badRequest('The content is not a rich text document.')
  }
  if (data.layout !== undefined) {
    try {
      data.layout = normalizeLayout(data.layout)
    } catch (error) {
      if (error instanceof LayoutError) throw badRequest(error.message)
      throw error
    }
  }

  if (!req.user || canWriteRawHtml(req.user)) return data
  let changed: boolean
  try {
    const next = entryHtml({ content: data.content ?? originalDoc?.content, layout: data.layout ?? originalDoc?.layout })
    changed = addsOrChangesHtml(entryHtml(originalDoc), next)
  } catch {
    changed = true // content too deep to inspect: refuse rather than guess
  }
  if (changed) {
    throw new APIError('Only administrators and editors can add or change Custom HTML. Undo the Custom HTML you added or changed, or ask an editor to make that change.', 403, null, true)
  }
  return data
}

/** Custom HTML markers allowed in one conversion; each becomes a block. */
const MAX_MARKERS = 500

const MAX_SOURCE = 2_000_000 // characters; a real page is a small fraction of this

/** POST /api/pages/html-source: the Code tab's conversions. Signed-in staff only; it reads and writes nothing. */
export const htmlSourceEndpoint: Endpoint = {
  path: '/html-source',
  method: 'post',
  handler: async (req) => {
    if (!req.user || (req.user as { active?: unknown }).active === false) return Response.json({ error: 'Sign in to use the code editor.' }, { status: 401 })
    await addDataAndFileToRequest(req)
    const body = (req.data ?? {}) as { direction?: string; content?: unknown; html?: unknown; keepExact?: unknown }
    try {
      if (body.direction === 'toHtml') {
        if (JSON.stringify(body.content ?? null).length > MAX_SOURCE) return Response.json({ error: 'This content is too large to convert.' }, { status: 413 })
        return Response.json({ html: await lexicalToSource(req.payload, body.content) })
      }
      if (body.direction === 'toLexical' && typeof body.html === 'string') {
        if (body.html.length > MAX_SOURCE) return Response.json({ error: 'This HTML is too large to convert.' }, { status: 413 })
        if (body.html.split('<!--pe:html-->').length - 1 > MAX_MARKERS) return Response.json({ error: `At most ${MAX_MARKERS} Custom HTML blocks can be converted at once.` }, { status: 413 })
        if (body.keepExact === true) {
          if (!canWriteRawHtml(req.user)) return Response.json({ error: 'Only administrators and editors can keep HTML exactly as written.' }, { status: 403 })
          return Response.json({ content: sourceAsHtmlBlock(body.html), lossless: true })
        }
        return Response.json(await sourceToLexical(req.payload, body.html))
      }
      return Response.json({ error: 'Unknown conversion.' }, { status: 400 })
    } catch (error) {
      req.payload.logger.error({ err: error, msg: 'html-source conversion failed' })
      return Response.json({ error: 'The HTML could not be converted.' }, { status: 500 })
    }
  },
}
