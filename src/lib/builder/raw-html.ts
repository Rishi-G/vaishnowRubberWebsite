// Raw HTML ("Custom HTML" blocks) runs on the public site exactly as written, scripts included. In the News CMS only
// administrators and editors may add or change it. This site's accounts have no roles (every account is a site
// administrator), so any active signed-in account may; add a role check here if author accounts are ever introduced.
// This file finds every Custom HTML snippet in an entry, in the classic rich text and in the visual builder layout, so a
// save hook can refuse an author's save that adds or changes one. Authors may still edit the rest of such an entry.

export const CUSTOM_HTML_BLOCK = 'customHtml' // the Lexical block slug (classic editor)
export const CUSTOM_HTML_COMPONENT = 'CustomHtml' // the Puck component name (visual builder)

type User = { role?: unknown; active?: unknown } | null | undefined

export const canWriteRawHtml = (user: unknown): boolean =>
  Boolean(user) && (user as NonNullable<User>).active !== false

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

/** Every Custom HTML block in a Lexical document, in order. */
export function richTextHtml(content: unknown): string[] {
  const out: string[] = []
  const visit = (node: unknown) => {
    if (!isObject(node)) return
    const fields = node.fields
    if (node.type === 'block' && isObject(fields) && fields.blockType === CUSTOM_HTML_BLOCK) out.push(typeof fields.html === 'string' ? fields.html : '')
    if (Array.isArray(node.children)) node.children.forEach(visit)
  }
  if (isObject(content)) visit(content.root)
  return out
}

/** Every Custom HTML component in a visual builder layout, in order, however deeply nested in sections and columns. */
export function layoutHtml(layout: unknown): string[] {
  const out: string[] = []
  const visit = (value: unknown, depth: number) => {
    // Saved layouts are limited far below this (layout-schema.ts). Deeper data cannot be inspected, so it is an error
    // (the save hook then refuses the save) rather than silently treated as having no HTML.
    if (depth > 200) throw new RangeError('Too deeply nested to inspect for Custom HTML.')
    if (Array.isArray(value)) return value.forEach((item) => visit(item, depth + 1))
    if (!isObject(value)) return
    if (value.type === CUSTOM_HTML_COMPONENT && isObject(value.props)) out.push(typeof value.props.html === 'string' ? value.props.html : '')
    for (const child of Object.values(value)) if (typeof child === 'object') visit(child, depth + 1)
  }
  visit(layout, 0)
  return out
}

/** The snippets in an entry, from both editors. */
export const entryHtml = (doc: { content?: unknown; layout?: unknown } | null | undefined): string[] =>
  doc ? [...richTextHtml(doc.content), ...layoutHtml(doc.layout)] : []

/**
 * True when `next` has a snippet that `previous` does not: one was added or edited. Removing a snippet, moving it or
 * leaving it untouched is not a change, so an author can still edit the text around HTML that an editor placed.
 */
export function addsOrChangesHtml(previous: string[], next: string[]): boolean {
  const left = new Map<string, number>()
  for (const html of previous) left.set(html, (left.get(html) ?? 0) + 1)
  for (const html of next) {
    const count = left.get(html) ?? 0
    if (count === 0) return true
    left.set(html, count - 1)
  }
  return false
}
