import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { VisualEditor } from '@/components/builder/visual-editor'
import { canWriteRawHtml } from '@/lib/builder/raw-html'
import { getPayloadClient } from '@/lib/cms'

// The visual builder's frame. The admin opens it full-screen over the page being edited (components/admin/
// visual-builder-field.tsx). Only signed-in staff get the editor; saves are checked again on the server.

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Visual builder', robots: { index: false, follow: false } }

export default async function VisualEditorPage() {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) {
    return (
      <p className="p-10 text-center">
        {/* The admin is Payload's own app, so this is a full page load on purpose, not a client-side route. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        Sign in to the admin at <a className="text-brand-blue underline" href="/admin">/admin</a> to use the visual builder.
      </p>
    )
  }
  return <VisualEditor allowRawHtml={canWriteRawHtml(user)} />
}
