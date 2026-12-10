'use client'

import type { DefaultCellComponentProps } from 'payload'
import { useEffect, useState } from 'react'

// The Pages list's "Parent" column: the parent page's title, or "-" for a top-level page. The list sends the parent
// as an id (sometimes populated as { id, title }). Titles are looked up once per parent and shared by every row, so a
// page of children under the same parent costs one request.

const titles = new Map<string, Promise<string>>()

function parentTitle(id: string): Promise<string> {
  let title = titles.get(id)
  if (!title) {
    title = fetch(`/api/pages/${encodeURIComponent(id)}?depth=0&select[title]=true`, { credentials: 'include' })
      .then((response) => (response.ok ? response.json() : null))
      .then((doc: { title?: string } | null) => doc?.title || `#${id}`)
      .catch(() => {
        titles.delete(id) // try again next time rather than remembering a failure
        return `#${id}`
      })
    titles.set(id, title)
    // Forget after a minute, so a renamed parent shows its new title.
    setTimeout(() => titles.delete(id), 60_000)
  }
  return title
}

export function ParentCell({ cellData }: DefaultCellComponentProps) {
  const populated = cellData && typeof cellData === 'object' ? (cellData as { id?: unknown; title?: unknown }) : null
  const raw = populated ? populated.id : cellData
  const id = typeof raw === 'number' || (typeof raw === 'string' && raw !== '') ? String(raw) : null
  const known = typeof populated?.title === 'string' ? populated.title : null
  const [fetched, setFetched] = useState<{ id: string; title: string } | null>(null)

  useEffect(() => {
    if (known || !id) return
    let live = true
    parentTitle(id).then((title) => { if (live) setFetched({ id, title }) })
    return () => { live = false }
  }, [id, known])

  if (!id) return <span>-</span>
  if (known) return <span>{known}</span>
  return <span>{fetched && fetched.id === id ? fetched.title : '…'}</span>
}
