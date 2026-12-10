import type { Config, Data, Slot } from '@puckeditor/core'
import type { ReactNode } from 'react'
import { CodeField, MediaField, type MediaValue } from '@/components/builder/fields'
import { RawHtml } from '@/components/raw-html'
import { CUSTOM_HTML_COMPONENT } from './raw-html'
import { safeMediaUrl } from './urls'
import { videoEmbedUrl } from './video'

// The visual builder's components (WPBakery-style "elements"). The same config renders the editor canvas
// (app/(frontend)/visual-editor) and the public page (components/builder/render.tsx), so what an editor
// arranges is exactly what visitors get. Every class below is a literal string so Tailwind finds it.

type Align = 'left' | 'center' | 'right'
type Props = {
  Section: { background: 'none' | 'light' | 'brand' | 'navy'; image: MediaValue; padding: 'none' | 'small' | 'medium' | 'large'; width: 'narrow' | 'default' | 'full'; content: Slot }
  Columns: { layout: '1-1' | '1-2' | '2-1' | '1-1-1' | '1-1-1-1'; gap: 'small' | 'medium' | 'large'; column1: Slot; column2: Slot; column3: Slot; column4: Slot }
  Heading: { text: string; level: 'h1' | 'h2' | 'h3' | 'h4'; align: Align }
  Text: { text: ReactNode }
  Image: { image: MediaValue; alt: string; caption: string; link: string; align: Align; maxWidth: number }
  Button: { label: string; href: string; style: 'solid' | 'outline' | 'navy'; align: Align; newTab: boolean }
  Video: { url: string }
  Spacer: { height: number }
  Divider: object
  CustomHtml: { html: string }
}

const align = { type: 'radio' as const, label: 'Alignment', options: [{ label: 'Left', value: 'left' }, { label: 'Centre', value: 'center' }, { label: 'Right', value: 'right' }] }
const textAlign: Record<Align, string> = { left: 'text-left', center: 'text-center', right: 'text-right' }
const flexAlign: Record<Align, string> = { left: 'justify-start', center: 'justify-center', right: 'justify-end' }

/** Links an editor types: web, mail, phone, same-site paths and anchors. Anything else (javascript:, data:) is dropped. */
export const safeHref = (href: unknown): string | undefined =>
  typeof href === 'string' && /^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i.test(href.trim()) ? href.trim() : undefined

const sectionBackground = { none: '', light: 'bg-[#f4f6f9]', brand: 'vx-on-dark bg-brand-blue text-white', navy: 'vx-on-dark bg-ink text-white' }
const sectionPadding = { none: 'py-0', small: 'py-6', medium: 'py-12', large: 'py-20' }
const sectionWidth = { narrow: 'max-w-[800px]', default: 'max-w-[1240px]', full: 'max-w-none' }
const columnTemplate = { '1-1': 'md:grid-cols-2', '1-2': 'md:grid-cols-[1fr_2fr]', '2-1': 'md:grid-cols-[2fr_1fr]', '1-1-1': 'md:grid-cols-3', '1-1-1-1': 'sm:grid-cols-2 lg:grid-cols-4' }
const columnCount = { '1-1': 2, '1-2': 2, '2-1': 2, '1-1-1': 3, '1-1-1-1': 4 }
const columnGap = { small: 'gap-4', medium: 'gap-8', large: 'gap-12' }
const buttonStyle = {
  solid: 'bg-brand-blue text-white hover:bg-brand-hover',
  outline: 'border-2 border-brand-blue text-brand-blue hover:bg-brand-blue hover:text-white',
  navy: 'bg-ink text-white hover:opacity-90',
}

/** A saved layout, as the builder writes it into the `layout` field. */
export type BuilderData = Data<Props>

export const builderConfig: Config<Props> = {
  categories: {
    layout: { title: 'Layout', components: ['Section', 'Columns', 'Spacer', 'Divider'] },
    content: { title: 'Content', components: ['Heading', 'Text', 'Button'] },
    media: { title: 'Media', components: ['Image', 'Video'] },
    advanced: { title: 'Advanced', components: [CUSTOM_HTML_COMPONENT as 'CustomHtml'] },
  },
  root: {
    // The page's title and settings live in the admin form, not in the builder.
    fields: {},
    render: ({ children }) => <div className="pe-builder">{children}</div>,
  },
  components: {
    Section: {
      label: 'Section',
      fields: {
        background: { type: 'select', label: 'Background', options: [{ label: 'None', value: 'none' }, { label: 'Light grey', value: 'light' }, { label: 'Brand colour', value: 'brand' }, { label: 'Dark ink', value: 'navy' }] },
        image: { type: 'custom', label: 'Background image', render: ({ field, value, onChange, readOnly }) => <MediaField label={field.label ?? 'Image'} value={value} onChange={onChange} readOnly={readOnly} /> },
        padding: { type: 'select', label: 'Padding', options: [{ label: 'None', value: 'none' }, { label: 'Small', value: 'small' }, { label: 'Medium', value: 'medium' }, { label: 'Large', value: 'large' }] },
        width: { type: 'select', label: 'Content width', options: [{ label: 'Narrow (800px)', value: 'narrow' }, { label: 'Standard (1240px)', value: 'default' }, { label: 'Full screen', value: 'full' }] },
        content: { type: 'slot', label: 'Content' },
      },
      defaultProps: { background: 'none', image: null, padding: 'medium', width: 'default', content: [] },
      render: ({ background, image, padding, width, content: Content }) => {
        // Checked again here (saves already check it): the URL is written into CSS, where a stray quote or line
        // break would end the url("…") and let the rest act as new style rules.
        const url = safeMediaUrl(image?.url)
        return (
          <section
            className={`relative bg-cover bg-center ${sectionBackground[background] ?? ''} ${sectionPadding[padding] ?? ''}`}
            style={url ? { backgroundImage: `url("${url}")` } : undefined}
          >
            <Content className={`relative mx-auto px-5 ${sectionWidth[width] ?? sectionWidth.default}`} />
          </section>
        )
      },
    },
    Columns: {
      label: 'Columns',
      fields: {
        layout: { type: 'select', label: 'Columns', options: [{ label: '½ + ½', value: '1-1' }, { label: '⅓ + ⅔', value: '1-2' }, { label: '⅔ + ⅓', value: '2-1' }, { label: '⅓ + ⅓ + ⅓', value: '1-1-1' }, { label: '¼ × 4', value: '1-1-1-1' }] },
        gap: { type: 'select', label: 'Gap', options: [{ label: 'Small', value: 'small' }, { label: 'Medium', value: 'medium' }, { label: 'Large', value: 'large' }] },
        column1: { type: 'slot', label: 'Column 1' },
        column2: { type: 'slot', label: 'Column 2' },
        column3: { type: 'slot', label: 'Column 3' },
        column4: { type: 'slot', label: 'Column 4' },
      },
      defaultProps: { layout: '1-1', gap: 'medium', column1: [], column2: [], column3: [], column4: [] },
      render: ({ layout, gap, column1, column2, column3, column4 }) => {
        const columns = [column1, column2, column3, column4].slice(0, columnCount[layout] ?? 2)
        return (
          <div className={`grid grid-cols-1 ${columnTemplate[layout] ?? columnTemplate['1-1']} ${columnGap[gap] ?? columnGap.medium}`}>
            {columns.map((Column, index) => <Column key={index} className="min-w-0" minEmptyHeight={80} />)}
          </div>
        )
      },
    },
    Heading: {
      fields: {
        text: { type: 'text', label: 'Text', contentEditable: true },
        level: { type: 'select', label: 'Level', options: [{ label: 'Heading 1', value: 'h1' }, { label: 'Heading 2', value: 'h2' }, { label: 'Heading 3', value: 'h3' }, { label: 'Heading 4', value: 'h4' }] },
        align,
      },
      defaultProps: { text: 'Heading', level: 'h2', align: 'left' },
      render: ({ text, level, align: a }) => {
        const Tag = (['h1', 'h2', 'h3', 'h4'].includes(level) ? level : 'h2') as 'h2'
        const size = { h1: 'text-4xl md:text-5xl font-extrabold', h2: 'text-[32px] md:text-[40px] font-medium', h3: 'text-[22px] md:text-[25px] font-medium', h4: 'text-[18px] font-medium' }[Tag]
        return <Tag className={`my-3 leading-tight ${size} ${textAlign[a] ?? ''}`}>{text}</Tag>
      },
    },
    Text: {
      fields: { text: { type: 'richtext', label: 'Text', contentEditable: true } },
      defaultProps: { text: '<p>Write something…</p>' },
      render: ({ text }) => <div className="cms-prose my-3">{text}</div>,
    },
    Image: {
      fields: {
        image: { type: 'custom', label: 'Image', render: ({ field, value, onChange, readOnly }) => <MediaField label={field.label ?? 'Image'} value={value} onChange={onChange} readOnly={readOnly} /> },
        alt: { type: 'text', label: 'Alt text (empty = the media library’s)' },
        caption: { type: 'text', label: 'Caption' },
        link: { type: 'text', label: 'Link (optional)' },
        align,
        maxWidth: { type: 'number', label: 'Max width (px, 0 = full)', min: 0 },
      },
      defaultProps: { image: null, alt: '', caption: '', link: '', align: 'center', maxWidth: 0 },
      render: ({ image, alt, caption, link, align: a, maxWidth, puck }) => {
        const src = safeMediaUrl(image?.url)
        if (!image || !src) return puck.isEditing ? <div className="my-3 border border-dashed p-8 text-center text-sm text-ink">Choose an image</div> : <></>
        // eslint-disable-next-line @next/next/no-img-element
        const img = <img src={src} alt={alt || image.alt || ''} width={image.width} height={image.height} loading="lazy" className="h-auto w-full" />
        const href = safeHref(link)
        return (
          <figure className={`my-3 flex flex-col ${a === 'left' ? 'items-start' : a === 'right' ? 'items-end' : 'items-center'}`}>
            <div style={maxWidth > 0 ? { maxWidth } : undefined} className="w-full">{href ? <a href={href}>{img}</a> : img}</div>
            {caption && <figcaption className="mt-2 text-sm text-ink">{caption}</figcaption>}
          </figure>
        )
      },
    },
    Button: {
      fields: {
        label: { type: 'text', label: 'Label', contentEditable: true },
        href: { type: 'text', label: 'Link' },
        style: { type: 'select', label: 'Style', options: [{ label: 'Solid', value: 'solid' }, { label: 'Outline', value: 'outline' }, { label: 'Dark ink', value: 'navy' }] },
        align,
        newTab: { type: 'radio', label: 'Open in a new tab', options: [{ label: 'No', value: false }, { label: 'Yes', value: true }] },
      },
      defaultProps: { label: 'Send an enquiry', href: '/', style: 'solid', align: 'left', newTab: false },
      render: ({ label, href, style, align: a, newTab, puck }) => (
        <div className={`my-3 flex ${flexAlign[a] ?? ''}`}>
          <a
            href={safeHref(href)}
            target={newTab ? '_blank' : undefined}
            rel={newTab ? 'noopener noreferrer' : undefined}
            // In the editor a click selects the button instead of leaving the builder.
            onClick={puck.isEditing ? (event) => event.preventDefault() : undefined}
            className={`inline-block rounded px-6 py-3 text-[15px] font-medium transition ${buttonStyle[style] ?? buttonStyle.solid}`}
          >
            {label}
          </a>
        </div>
      ),
    },
    Video: {
      fields: { url: { type: 'text', label: 'YouTube or Vimeo link' } },
      defaultProps: { url: '' },
      render: ({ url, puck }) => {
        const src = videoEmbedUrl(url)
        if (!src) return puck.isEditing ? <div className="my-3 border border-dashed p-8 text-center text-sm text-ink">Paste a YouTube or Vimeo link</div> : <></>
        return (
          <div className="relative my-3 aspect-video w-full">
            <iframe src={src} title="Video" className="absolute inset-0 h-full w-full" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen loading="lazy" />
          </div>
        )
      },
    },
    Spacer: {
      fields: { height: { type: 'number', label: 'Height (px)', min: 0, max: 400 } },
      defaultProps: { height: 40 },
      render: ({ height }) => <div aria-hidden style={{ height: Math.min(Math.max(Number(height) || 0, 0), 400) }} />,
    },
    Divider: {
      fields: {},
      render: () => <hr className="my-6 border-slate-200" />,
    },
    CustomHtml: {
      label: 'Custom HTML',
      fields: { html: { type: 'custom', label: 'HTML (runs on the site as written, scripts included)', render: ({ field, value, onChange, readOnly }) => <CodeField label={field.label ?? 'HTML'} value={value} onChange={onChange} readOnly={readOnly} /> } },
      defaultProps: { html: '' },
      render: ({ html, puck }) => {
        if (!html?.trim()) return puck.isEditing ? <div className="my-3 border border-dashed p-8 text-center font-mono text-sm text-ink">&lt;/&gt; Custom HTML</div> : <></>
        // <script> tags are not started inside the builder, only on the published page. Inline handlers (onload, onerror)
        // in the HTML do still run in the builder; that is acceptable only because just administrators and editors may
        // write Custom HTML.
        return <RawHtml html={html} runScripts={!puck.isEditing} />
      },
    },
  },
}

/** The builder as an author sees it: no Custom HTML, which only administrators and editors may write. */
export function editorConfigFor(allowRawHtml: boolean): Config<Props> {
  if (allowRawHtml) return builderConfig
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- removed on purpose
  const { CustomHtml: _omit, ...components } = builderConfig.components
  const categories = { ...builderConfig.categories, advanced: { ...builderConfig.categories!.advanced, components: [] } }
  return { ...builderConfig, categories, components: components as Config<Props>['components'] }
}
