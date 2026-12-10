// Custom HTML may carry <script> tags (a form, an embed). Two ways a browser receives that HTML behave differently:
// in the server-rendered page the parser runs a script as soon as it reads it, and after a client-side navigation
// React sets the HTML through innerHTML, where scripts never run. To get exactly one run in both cases, the server
// output turns every script inert (type="text/plain", the real type kept in data-pe-type) and components/raw-html.tsx
// starts them once in the browser.

export const DEFERRED_ATTR = 'data-pe-script'
export const TYPE_ATTR = 'data-pe-type'

// The opening tag of a script element. Attribute values may hold ">" only inside quotes, which the pattern allows.
const OPENING_SCRIPT = /<script\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi
const TYPE = /(^|\s)type\s*=\s*("[^"]*"|'[^']*'|[^\s"'>]+)/i

export function deferScripts(html: string): string {
  return html.replace(OPENING_SCRIPT, (_tag, raw: string) => {
    // `<script/type=module>` is valid HTML: a slash right after the name separates like a space.
    const attributes = raw.replace(/^\/+/, ' ')
    const type = attributes.match(TYPE)
    const rest = type ? attributes.replace(TYPE, '$1').trim() : attributes.trim()
    const original = type ? ` ${TYPE_ATTR}=${type[2].startsWith('"') || type[2].startsWith("'") ? type[2] : `"${type[2]}"`}` : ''
    return `<script type="text/plain" ${DEFERRED_ATTR}${original}${rest ? ` ${rest}` : ''}>`
  })
}
