import type { Field, GlobalConfig, GroupField } from 'payload'
import { revalidatePath } from 'next/cache'

/**
 * Field builders shared by the page globals. Every field is optional: an empty value
 * falls back to today's text in seed/pages.ts (see withFallback in lib/content.ts).
 */

/** Internal path (/company) or full URL (https://…); anything else would be a broken link. */
export const validHref = (v: string | null | undefined) =>
  !v || /^\/(?!\/)/.test(v) || /^https?:\/\//.test(v) ? true : 'Start with / for a page on this site, or https:// for another site'

export const text = (name: string, label?: string, maxLength = 200): Field => ({ name, label, type: 'text', maxLength })
export const textarea = (name: string, label?: string, maxLength = 1200): Field => ({ name, label, type: 'textarea', maxLength })
export const link = (name: string, label?: string): Field => ({ name, label, type: 'text', validate: validHref, admin: { description: 'e.g. /contact or https://…' } })

export const group = (name: string, label: string, fields: Field[], description?: string): Field => ({
  name,
  label,
  type: 'group',
  admin: description ? { description } : undefined,
  fields,
})

/** List of one-line texts, stored as [{ text }]. */
export const list = (name: string, label: string): Field => ({
  name,
  label,
  type: 'array',
  fields: [{ name: 'text', type: 'text', required: true }],
})

/** Image: an upload wins; otherwise the path (a file in /public) is used. */
export const photo = (name = 'photo', label = 'Photo'): Field =>
  group(name, label, [
    { name: 'file', label: 'Upload', type: 'upload', relationTo: 'media' },
    {
      type: 'row',
      fields: [
        { name: 'src', label: 'Or file path', type: 'text', admin: { description: 'e.g. /assets/photos/vestibule.jpg' } },
        { name: 'alt', label: 'Alt text (describe the image)', type: 'text', maxLength: 200 },
      ],
    },
    { name: 'caption', type: 'text', maxLength: 200 },
  ])

/** One image inside a header list: an upload wins, otherwise the path to a file in /public. */
const headerImage = (example: string): Field[] => [
  { name: 'file', label: 'Upload', type: 'upload', relationTo: 'media' },
  {
    type: 'row',
    fields: [
      { name: 'src', label: 'Or file path', type: 'text', admin: { description: `e.g. ${example}` } },
      { name: 'alt', label: 'Alt text (describe the image)', type: 'text', maxLength: 200 },
    ],
  },
]

/**
 * What sits behind an inner page's heading, chosen in "Header style":
 * the page's own design (drawing or plain header), one banner image, a photo collage, or an image slider.
 * Only the fields of the chosen style are shown. A style with no photos falls back to the page's own design.
 */
export const heroMedia = (defaultLabel: string | null): Field[] => {
  const isMode = (m: string) => (_data: unknown, sibling: { mode?: string } | undefined) => (sibling?.mode ?? (defaultLabel ? 'default' : 'image')) === m
  return [
    {
      name: 'mode',
      label: 'Header style',
      type: 'select',
      defaultValue: defaultLabel ? 'default' : 'image',
      options: [
        ...(defaultLabel ? [{ label: defaultLabel, value: 'default' }] : []),
        { label: 'One banner image', value: 'image' },
        { label: 'Photo collage (up to 6 photos blended behind the heading)', value: 'collage' },
        { label: 'Image slider (photos fade one after another)', value: 'slider' },
      ],
      admin: { description: 'Choose what sits behind the page heading. The matching photo fields appear below.' },
    },
    {
      ...(photo('image', 'Banner image') as GroupField),
      admin: { description: 'A wide photo with an empty dark area on the left for the heading.', condition: isMode('image') },
    },
    {
      name: 'collage',
      label: 'Header photo collage',
      type: 'array',
      maxRows: 6,
      labels: { singular: 'Photo', plural: 'Photos' },
      admin: { description: 'Up to 6 photos, blended side by side behind the heading.', condition: isMode('collage') },
      fields: headerImage('/assets/company/hose-detail.jpg'),
    },
    {
      name: 'slides',
      label: 'Header image slider',
      type: 'array',
      maxRows: 8,
      labels: { singular: 'Photo', plural: 'Photos' },
      admin: {
        description: 'Photos shown one after another behind the heading (drag to reorder). Use wide photos with a darker area on the left for the heading.',
        condition: isMode('slider'),
      },
      fields: headerImage('/assets/industries/hero-banner.webp'),
    },
    {
      name: 'slideSeconds',
      label: 'Seconds per photo',
      type: 'number',
      min: 2,
      max: 30,
      admin: { description: 'How long each photo stays before the next one fades in (default 6).', step: 1, condition: isMode('slider') },
    },
  ]
}

/** Page header of an inner page: heading, intro line and the header style. */
export const hero = (defaultLabel: string | null = 'Drawing (current design)', extra: Field[] = []): Field =>
  group('hero', 'Page header', [...extra, text('title', 'Heading', 120), textarea('lede', 'Intro line', 300), ...heroMedia(defaultLabel)])

/** A page global in the "Pages" group; saving it refreshes that page. */
export const pageGlobal = (slug: string, label: string, path: string, fields: Field[]): GlobalConfig => ({
  slug,
  label,
  admin: { group: 'Pages', description: 'Empty fields keep the current text of the page.' },
  access: { read: () => true },
  hooks: {
    afterChange: [
      ({ doc }) => {
        try {
          revalidatePath(path)
        } catch {
          /* outside request scope (seeding) */
        }
        return doc
      },
    ],
  },
  fields,
})
