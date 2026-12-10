import { sanitizeRichText } from './sanitize'
import { safeMediaUrl } from './urls'

// The shape a saved visual-builder layout may have, enforced on every save (REST, GraphQL, admin, versions restore).
// The `layout` field is plain JSON, so without this anything could be stored: a string that the database reads back
// as an object, nesting too deep to inspect, unknown component types, or Text HTML that Puck's editor briefly inserts
// unescaped while it loads. A layout is rebuilt here from known components and props only, and Text is sanitized,
// so what is stored is safe both on the public page and inside the builder.

/** The builder's components and which of their props are slots (nested components). Kept in step with config.tsx (tested). */
export const LAYOUT_COMPONENTS: Record<string, readonly string[]> = {
  Section: ['content'],
  Columns: ['column1', 'column2', 'column3', 'column4'],
  Heading: [],
  Text: [],
  Image: [],
  Button: [],
  Video: [],
  Spacer: [],
  Divider: [],
  CustomHtml: [],
}

/** How deeply components may nest (a section in a column in a section is depth 3). Real layouts stay well below this. */
export const MAX_LAYOUT_DEPTH = 12
/** How many components a layout may hold in all. */
export const MAX_LAYOUT_ITEMS = 2000

export class LayoutError extends Error {}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const cleanMedia = (value: unknown) => {
  if (!isPlainObject(value)) return null
  const url = safeMediaUrl(value.url)
  if (!url) return null
  const number = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) ? n : undefined)
  return { id: value.id, url, alt: typeof value.alt === 'string' ? value.alt : undefined, width: number(value.width), height: number(value.height) }
}

/** Plain values only: strings, finite numbers and booleans. Anything else (objects, arrays) is dropped. */
const scalar = (value: unknown) =>
  typeof value === 'string' || typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value)) ? value : undefined

/**
 * A layout rebuilt from known components only, with Text sanitized. `null`/`undefined` mean "no layout".
 * Throws LayoutError for anything that is not a layout (a string, unknown types, too deep or too large).
 */
export function normalizeLayout(layout: unknown): Record<string, unknown> | null {
  if (layout === null || layout === undefined) return null
  if (!isPlainObject(layout) || !Array.isArray(layout.content)) throw new LayoutError('The visual builder layout is not valid.')
  let count = 0

  const items = (list: unknown, depth: number): Record<string, unknown>[] => {
    if (list === undefined || list === null) return []
    if (!Array.isArray(list)) throw new LayoutError('The visual builder layout is not valid.')
    if (depth > MAX_LAYOUT_DEPTH) throw new LayoutError(`The visual builder layout nests more than ${MAX_LAYOUT_DEPTH} levels deep.`)
    return list.map((item) => {
      if (++count > MAX_LAYOUT_ITEMS) throw new LayoutError(`The visual builder layout has more than ${MAX_LAYOUT_ITEMS} elements.`)
      if (!isPlainObject(item) || typeof item.type !== 'string' || !Object.hasOwn(LAYOUT_COMPONENTS, item.type) || !isPlainObject(item.props)) {
        throw new LayoutError('The visual builder layout contains an unknown element.')
      }
      const slots = LAYOUT_COMPONENTS[item.type]
      const props: Record<string, unknown> = {}
      for (const [name, value] of Object.entries(item.props)) {
        if (slots.includes(name)) props[name] = items(value, depth + 1)
        else if (name === 'image') props[name] = cleanMedia(value)
        else if (item.type === 'Text' && name === 'text') props[name] = sanitizeRichText(value)
        else if (scalar(value) !== undefined) props[name] = value
      }
      props.id = typeof item.props.id === 'string' ? item.props.id : `${item.type}-${count}`
      return { type: item.type, props }
    })
  }

  const content = items(layout.content, 1)
  const rootProps = isPlainObject(layout.root) && isPlainObject(layout.root.props) ? layout.root.props : {}
  return { root: { props: Object.fromEntries(Object.entries(rootProps).filter(([, v]) => scalar(v) !== undefined)) }, content }
}
