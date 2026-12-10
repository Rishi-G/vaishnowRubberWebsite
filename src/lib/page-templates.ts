// Page templates, as in WordPress's "Template" picker: the editor chooses one per page in the admin sidebar, and the
// site renders the page with that layout. The list feeds both the admin dropdown (collections/Pages.ts) and the
// renderer (views/CmsPage.tsx), so they cannot drift apart.

export const PAGE_TEMPLATES = [
  { value: 'default', label: 'Default (page header with title)' },
  { value: 'no-hero', label: 'Default without page header' },
  { value: 'narrow', label: 'Narrow reading column' },
  { value: 'full-width', label: 'Full width (content edge to edge)' },
  { value: 'blank', label: 'Blank canvas (your own HTML, no site styles)' },
] as const

export type PageTemplate = (typeof PAGE_TEMPLATES)[number]['value']

export type TemplateLayout = {
  chrome: boolean // the site's own header, footer and styles (only Blank canvas turns them off)
  hero: boolean // the page header with breadcrumbs, title and excerpt
  width: 'default' | 'narrow' | 'full' // how wide the content column is
}

const LAYOUTS: Record<PageTemplate, TemplateLayout> = {
  default: { chrome: true, hero: true, width: 'default' },
  'no-hero': { chrome: true, hero: false, width: 'default' },
  narrow: { chrome: true, hero: true, width: 'narrow' },
  'full-width': { chrome: true, hero: false, width: 'full' },
  blank: { chrome: false, hero: false, width: 'full' },
}

const isTemplate = (value: unknown): value is PageTemplate => typeof value === 'string' && Object.hasOwn(LAYOUTS, value)

// A page saved before the field existed has no template, and a value from an older release may no longer exist: both
// render as Default rather than failing.
export function templateLayout(template: unknown): TemplateLayout {
  return LAYOUTS[isTemplate(template) ? template : 'default']
}
