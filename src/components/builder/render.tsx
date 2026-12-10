import { Render } from '@puckeditor/core/rsc'
import { builderConfig, type BuilderData } from '@/lib/builder/config'
import { sanitizeRichText } from '@/lib/builder/sanitize'

// A visual-builder layout on the public site, rendered on the server. Text blocks store HTML; they are printed through
// the sanitiser instead of Puck's own renderer, whose loading fallback prints the stored string unchecked.
const fieldTransforms = {
  richtext: ({ value }: { value: unknown }) => <div className="rich-text" dangerouslySetInnerHTML={{ __html: sanitizeRichText(value) }} />,
}

export const hasLayout = (layout: unknown): layout is BuilderData =>
  typeof layout === 'object' && layout !== null && Array.isArray((layout as BuilderData).content) && (layout as BuilderData).content.length > 0

export function BuilderContent({ layout }: { layout: unknown }) {
  if (!hasLayout(layout)) return null
  return <Render config={builderConfig} data={layout} fieldTransforms={fieldTransforms} />
}
