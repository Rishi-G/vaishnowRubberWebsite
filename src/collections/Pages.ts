import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, CollectionConfig, Field, Where } from 'payload'
import { revalidatePath } from 'next/cache'
import { PAGE_TEMPLATES } from '../lib/page-templates'
import { RESERVED_SLUGS, SLUG_PATTERN, entryPath } from '../lib/page-paths'
import { editorFields, guardEditorContent, htmlSourceEndpoint } from './editor-fields'

// Pages that editors create themselves, as in the News CMS (and WordPress): a title and slug, a template, the classic
// editor (rich text with a Visual / Code switch and Custom HTML blocks) or the visual drag-and-drop builder, SEO, and
// drafts. A page is served at /<slug>, or at /<parent>/<slug> when it is nested under another page
// (app/(frontend)/[...slug]). The fixed pages (Home, Products, Company, ...) stay under "Pages" in Globals.

const signedIn = ({ req: { user } }: { req: { user?: unknown } }) => Boolean(user)

const slugField: Field = {
  name: 'slug',
  type: 'text',
  required: true,
  unique: true,
  index: true,
  admin: { position: 'sidebar', description: 'The page address: lower-case letters, digits and hyphens, e.g. "quality-policy".' },
  validate: (value: unknown) => {
    if (typeof value !== 'string' || !value) return 'A slug is required.'
    if (!SLUG_PATTERN.test(value)) return 'Use lower-case letters, digits and single hyphens only (e.g. "quality-policy").'
    if (RESERVED_SLUGS.has(value)) return `"${value}" is already used by the site itself. Choose another slug.`
    return true
  },
}

// The address the page is served at, worked out live from the slug and parent (components/admin/entry-url.tsx).
const entryUrl: Field = { name: 'entryUrl', type: 'ui', admin: { position: 'sidebar', components: { Field: '/components/admin/entry-url#EntryUrl' } } }

const template: Field = {
  name: 'template',
  type: 'select',
  defaultValue: 'default',
  options: PAGE_TEMPLATES.map(({ value, label }) => ({ value, label })),
  admin: {
    position: 'sidebar',
    description: '"Blank canvas" shows only your content, with no header, footer or site styles: paste a complete HTML page (with its own CSS and JavaScript) into a Custom HTML block and it is shown exactly as written. A visual-builder page keeps the site header and footer.',
  },
}

// One level of nesting: the picker offers only top-level pages, and never the page itself.
const parent: Field = {
  name: 'parent',
  type: 'relationship',
  relationTo: 'pages',
  admin: { position: 'sidebar', description: 'Nest this page: it is then served at /<parent>/<slug>.', components: { Cell: '/components/admin/parent-cell#ParentCell' } },
  filterOptions: ({ id }): Where => ({ and: [{ parent: { exists: false } }, ...(id ? [{ id: { not_equals: id } }] : [])] as Where[] }),
}

const seo: Field = {
  name: 'seo',
  type: 'group',
  label: 'SEO',
  fields: [
    { name: 'title', type: 'text', admin: { description: 'Shown in the browser tab and search results. Empty: the page title.' } },
    { name: 'description', type: 'textarea', admin: { description: 'Empty: the excerpt.' } },
    { name: 'canonicalURL', type: 'text', label: 'Canonical URL' },
    { name: 'noIndex', type: 'checkbox', label: 'Hide from search engines (noindex)' },
    { name: 'ogImage', type: 'upload', relationTo: 'media', label: 'Share image' },
  ],
}

// The page, its old address after a slug change, and its children (their address includes this slug).
const revalidate: CollectionAfterChangeHook = ({ doc, previousDoc }) => {
  try {
    revalidatePath('/[...slug]', 'page')
    for (const d of [doc, previousDoc]) if (d?.slug) revalidatePath(entryPath(d.slug))
  } catch {
    // outside a Next.js request (e.g. a seed script)
  }
  return doc
}
const revalidateDeleted: CollectionAfterDeleteHook = ({ doc }) => {
  try {
    revalidatePath('/[...slug]', 'page')
  } catch {
    // outside a Next.js request
  }
  return doc
}

export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'Page', plural: 'Pages' },
  versions: { drafts: true },
  admin: {
    group: 'Content',
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'parent', 'template', 'excerpt'],
    description: 'Pages you create yourself. Each is served at its own address (see "Page URL" in the sidebar) once it is published.',
  },
  access: {
    // Visitors see published pages only; signed-in staff see drafts too.
    read: ({ req: { user } }) => (user ? true : { _status: { equals: 'published' } }),
    create: signedIn,
    update: signedIn,
    delete: signedIn,
  },
  hooks: { beforeChange: [guardEditorContent], afterChange: [revalidate], afterDelete: [revalidateDeleted] },
  endpoints: [htmlSourceEndpoint],
  fields: [
    { name: 'title', type: 'text', required: true },
    slugField,
    entryUrl,
    template,
    { name: 'excerpt', type: 'textarea', admin: { description: 'A sentence or two under the title in the page header, and the default search description.' } },
    ...editorFields,
    { name: 'featuredImage', type: 'upload', relationTo: 'media' },
    { name: 'author', type: 'relationship', relationTo: 'users', defaultValue: ({ user }: { user?: { id?: unknown } }) => user?.id },
    { name: 'publishedAt', type: 'date', index: true },
    seo,
    parent,
  ],
}
