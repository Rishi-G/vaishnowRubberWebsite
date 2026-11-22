import React from 'react'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'


/**
 * Page header: a wide photo as the backdrop, with the heading in its empty dark area on the left.
 * The photo is anchored to the right so the products stay in view on narrow screens.
 */
export function HeroBanner({ crumbs, title, lede, image }: { crumbs: { label: string; href?: string }[]; title: string; lede: string; image: { src: string; alt: string } }) {
  return (
    <header className="relative isolate overflow-hidden bg-ink text-white">
      {image.src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image.src} alt={image.alt} loading="eager" className="absolute inset-0 -z-20 h-full w-full object-cover object-[78%_center]" />
      )}
      {/* keeps the text readable where the photo is lighter, and blends the edges into the page */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/85 via-ink/45 to-transparent lg:from-ink/70 lg:via-ink/20" aria-hidden="true" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-24 bg-gradient-to-t from-ink/70 to-transparent" aria-hidden="true" />
      <div className="container relative flex min-h-[32rem] items-center pb-16 pt-36 lg:min-h-[41rem] lg:pb-24 lg:pt-44">
        <div className="max-w-lg">
          <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-white/60">
            {crumbs.map((c, i) => (
              <React.Fragment key={c.label}>
                {i > 0 && <ChevronRight size={12} className="text-white/30" />}
                {c.href ? <Link href={c.href} className="hover:text-white">{c.label}</Link> : <span className="text-white/90">{c.label}</span>}
              </React.Fragment>
            ))}
          </nav>
          <h1 className="text-balance text-4xl font-extrabold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-6xl">{title}</h1>
          <span className="mt-6 block h-1 w-16 bg-brand-accent" />
          <p className="mt-5 text-base leading-relaxed text-white/80 lg:text-lg">{lede}</p>
        </div>
      </div>
      <div className="laminate-rule" />
    </header>
  )
}
