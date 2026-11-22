'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { GALLERY_CATEGORIES, type GalleryCategory } from '@/lib/gallery'

/* ───────────────────────── header collage ───────────────────────── */

/** Soft left and right edges, so neighbouring photos melt into one another. */
const EDGE_FADE = 'linear-gradient(to right, transparent, #000 22%, #000 78%, transparent)'

/**
 * Page header with up to six photos blended side by side as a faded backdrop and the heading centred over them.
 */
export function CollageBanner({ crumbs, title, lede, photos }: { crumbs: { label: string; href?: string }[]; title: string; lede: string; photos: { src: string; alt: string }[] }) {
  const shown = photos.filter((p) => p.src).slice(0, 6)
  return (
    <header className="relative isolate overflow-hidden text-white">
      <div className="absolute inset-0 -z-10 flex" aria-hidden="true">
        {shown.map((p, i) => (
          <div
            key={`${p.src}-${i}`}
            className={`collage-tile relative -mx-6 min-w-0 flex-1 sm:-mx-10 ${i >= 3 ? 'hidden md:block' : ''}`}
            style={{ animationDelay: `${i * 120}ms`, maskImage: EDGE_FADE, WebkitMaskImage: EDGE_FADE }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.src} alt="" loading="eager" className="h-full w-full object-cover" />
          </div>
        ))}
        <div className="absolute inset-0 bg-ink/60" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/60 via-transparent to-ink/80" />
      </div>
      <div className="container relative flex flex-col items-center pb-20 pt-36 text-center lg:pb-28 lg:pt-44">
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center justify-center gap-1.5 text-xs text-white/60">
          {crumbs.map((c, i) => (
            <React.Fragment key={c.label}>
              {i > 0 && <ChevronRight size={12} className="text-white/30" />}
              {c.href ? <Link href={c.href} className="hover:text-white">{c.label}</Link> : <span className="text-white/90">{c.label}</span>}
            </React.Fragment>
          ))}
        </nav>
        <h1 className="max-w-5xl text-balance text-4xl font-extrabold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-6xl">{title}</h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/80">{lede}</p>
      </div>
      <div className="laminate-rule" />
    </header>
  )
}

/* ───────────────────────── photo gallery ───────────────────────── */

export interface GalleryItem {
  category: GalleryCategory | string
  src: string
  alt: string
  caption?: string
}

/** Category tabs + masonry grid + full-screen viewer. Only categories that have photos get a tab. */
export function PhotoGallery({ heading, text, items }: { heading: string; text: string; items: GalleryItem[] }) {
  const all = items.filter((i) => i.src)
  const cats = GALLERY_CATEGORIES.filter((c) => all.some((i) => i.category === c.value))
  const [cat, setCat] = useState<string>('all')
  const [open, setOpen] = useState<number | null>(null)

  const active = cat === 'all' || cats.some((c) => c.value === cat) ? cat : 'all'
  const shown = active === 'all' ? all : all.filter((i) => i.category === active)

  const count = shown.length
  const step = (d: number) => setOpen((o) => (o === null ? o : (o + d + count) % count))

  useEffect(() => {
    if (open === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null)
      else if (e.key === 'ArrowRight') setOpen((o) => (o === null ? o : (o + 1) % count))
      else if (e.key === 'ArrowLeft') setOpen((o) => (o === null ? o : (o - 1 + count) % count))
    }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, count])

  if (all.length === 0) return null
  const current = open !== null ? shown[open] : null

  return (
    <section className="container py-16 lg:py-24" aria-labelledby="gallery-heading">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-12">
        {/* left: heading + category navigation */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 id="gallery-heading" className="font-display text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl">{heading}</h2>
          {text && <p className="mt-3 text-[15px] leading-relaxed text-slate-600">{text}</p>}
          <div className="mt-6 flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-brand-blue">
            <span className="h-px w-6 bg-brand-accent" />
            Browse by category
          </div>
          <div
            className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-2 lg:mx-0 lg:flex-col lg:gap-0 lg:overflow-visible lg:border-l lg:border-slate-300 lg:px-0 lg:pb-0"
            role="tablist"
            aria-label="Photo categories"
            aria-orientation="vertical"
          >
            {[{ value: 'all', label: 'All photos', n: all.length }, ...cats.map((c) => ({ ...c, n: all.filter((i) => i.category === c.value).length }))].map((c) => {
              const on = active === c.value
              return (
                <button
                  key={c.value}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setCat(c.value)}
                  className={`flex shrink-0 items-center justify-between gap-4 whitespace-nowrap border px-4 py-2.5 text-left text-sm transition-colors lg:-ml-px lg:border-0 lg:border-l-[3px] lg:bg-transparent lg:py-3 ${on ? 'border-brand-blue bg-brand-blue font-bold text-white lg:border-brand-accent lg:text-ink' : 'border-slate-300 bg-white font-medium text-slate-600 hover:text-brand-blue lg:border-transparent'}`}
                >
                  <span>{c.label}</span>
                  <span className={`font-mono text-xs ${on ? 'text-white/70 lg:text-brand-blue' : 'text-slate-400'}`}>{c.n}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* right: masonry, 2 columns on phones up to 5 on wide screens */}
        <ul key={active} className="columns-2 gap-3 md:columns-3 xl:columns-5">
          {shown.map((p, i) => (
            <li key={`${p.src}-${i}`} className="collage-tile mb-3 break-inside-avoid" style={{ animationDelay: `${Math.min(i, 12) * 45}ms` }}>
              <button type="button" onClick={() => setOpen(i)} className="group relative block w-full overflow-hidden bg-ink text-left shadow-sm ring-1 ring-slate-900/5" aria-label={`Open photo: ${p.alt || p.caption || 'gallery photo'}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.src} alt={p.alt} loading="lazy" className="block w-full transition-transform duration-700 ease-out group-hover:scale-[1.06]" />
                <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/0 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100" />
                {p.caption && (
                  <span className="absolute inset-x-0 bottom-0 translate-y-2 px-3 pb-2.5 text-xs leading-snug text-white opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
                    {p.caption}
                  </span>
                )}
                <span className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-brand-accent transition-transform duration-500 group-hover:scale-x-100" />
              </button>
            </li>
          ))}
        </ul>
      </div>

      {current && (
        <div role="dialog" aria-modal="true" aria-label="Photo viewer" className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4" onClick={() => setOpen(null)}>
          <button type="button" onClick={() => setOpen(null)} aria-label="Close" className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"><X size={22} /></button>
          {shown.length > 1 && (
            <>
              <button type="button" onClick={(e) => { e.stopPropagation(); step(-1) }} aria-label="Previous photo" className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"><ChevronLeft size={26} /></button>
              <button type="button" onClick={(e) => { e.stopPropagation(); step(1) }} aria-label="Next photo" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"><ChevronRight size={26} /></button>
            </>
          )}
          <figure className="max-h-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={current.src} alt={current.alt} className="max-h-[82vh] w-auto max-w-full object-contain" />
            <figcaption className="mt-3 flex justify-between gap-4 text-sm text-white/80">
              <span>{current.caption || current.alt}</span>
              <span className="shrink-0 text-white/50">{(open ?? 0) + 1} / {shown.length}</span>
            </figcaption>
          </figure>
        </div>
      )}
    </section>
  )
}
