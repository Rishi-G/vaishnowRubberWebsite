import { BlocksFeature, lexicalEditor } from '@payloadcms/richtext-lexical'
import type { Block } from 'payload'
import { CUSTOM_HTML_BLOCK } from './raw-html'

// The classic editor: Payload's rich text plus a "Custom HTML" block, WordPress's Custom HTML block, for markup the
// rich text cannot express (forms, embeds, hand-built layouts). It edits in a code editor with HTML highlighting.
// The field (collections/index.ts) and the Visual/Code conversion (html-source.ts) share this one feature list.

export const customHtmlBlock: Block = {
  slug: CUSTOM_HTML_BLOCK,
  labels: { singular: 'Custom HTML', plural: 'Custom HTML' },
  fields: [
    {
      name: 'html',
      type: 'code',
      label: 'HTML',
      admin: {
        language: 'html',
        // Payload's code field plus a "Full screen" button (a VS Code-style editor over the whole window).
        components: { Field: '/components/admin/html-code-field#HtmlCodeField' },
        description: 'Printed on the site exactly as written, scripts included.',
      },
    },
  ],
}

// The function form of lexicalEditor's `features` option (Payload types its arguments loosely).
type FeaturesFn = Extract<NonNullable<NonNullable<Parameters<typeof lexicalEditor>[0]>['features']>, (...args: never[]) => unknown>

export const contentFeatures: FeaturesFn = ({ defaultFeatures }) => [
  ...defaultFeatures,
  BlocksFeature({ blocks: [customHtmlBlock] }),
]

export const contentEditor = lexicalEditor({ features: contentFeatures })
