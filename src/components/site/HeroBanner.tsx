'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { PageHead, type Crumb } from './PageHead'
import { SheetHero } from './graphics'
import { CollageBanner } from './CompanyMedia'

export interface HeroImage {
  src: string
  alt: string
}

/** A page header as it comes from a page global (Header style in the admin). */
export interface HeroContent {
  title: string
  lede: string
  eyebrow?: string
  mode?: 'default' | 'image' | 'collage' | 'slider'
  image?: HeroImage
  collage?: HeroImage[]
  slides?: HeroImage[]
  slideSeconds?: number
}

/**
 * The header of an inner page, by its Header style: one banner image, a photo collage, or an image slider.
 * 'default', or a chosen style with no photos, gives the page's own design: its drawing (art) on the dark
 * header, or the plain white header when the page has no drawing.
 */
export function PageHero({ crumbs, hero, art }: { crumbs: Crumb[]; hero: HeroContent; art?: React.ReactNode }) {
  const withSrc = (list?: HeroImage[]) => (list ?? []).filter((p) => p.src)
  const { title, lede } = hero
  if (hero.mode === 'slider' && withSrc(hero.slides).length > 0) {
    return <HeroBanner crumbs={crumbs} title={title} lede={lede} slides={withSrc(hero.slides)} seconds={hero.slideSeconds} />
  }
  if (hero.mode === 'collage' && withSrc(hero.collage).length > 0) {
    return <CollageBanner crumbs={crumbs} title={title} lede={lede} photos={withSrc(hero.collage)} />
  }
  if (hero.mode === 'image' && hero.image?.src) {
    return <HeroBanner crumbs={crumbs} title={title} lede={lede} slides={[hero.image]} />
  }
  if (art) return <SheetHero crumbs={crumbs} title={title} lede={lede} art={art} />
  return <PageHead crumbs={crumbs} eyebrow={hero.eyebrow} title={title} lede={lede} />
}

/**
 * Page header: a wide photo as the backdrop, with the heading in its empty dark area on the left.
 * The photo is anchored to the right so the products stay in view on narrow screens.
 * With more than one photo the photos cross-fade in turn (paused on hover, focus and reduced motion),
 * with arrows and dots to switch by hand.
 */
export function HeroBanner({ crumbs, title, lede, slides, seconds = 6 }: { crumbs: Crumb[]; title: string; lede: string; slides: HeroImage[]; seconds?: number }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const count = slides.length
  const go = (i: number) => setIndex(((i % count) + count) % count)

  useEffect(() => {
    if (count < 2 || paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = window.setTimeout(() => setIndex((i) => (i + 1) % count), Math.max(2, seconds) * 1000)
    return () => window.clearTimeout(t)
  }, [count, paused, seconds, index])

  return (
    <header
      className="relative isolate overflow-hidden bg-ink text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      aria-roledescription={count > 1 ? 'carousel' : undefined}
    >
      {slides.map((s, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={`${s.src}-${i}`}
          src={s.src}
          alt={i === index ? s.alt : ''}
          aria-hidden={i !== index}
          loading={i === 0 ? 'eager' : 'lazy'}
          className={`absolute inset-0 -z-20 h-full w-full object-cover object-[78%_center] transition-opacity duration-1000 ease-out ${i === index ? 'opacity-100' : 'opacity-0'}`}
        />
      ))}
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

        {count > 1 && (
          // small and dim, bottom right; brighter on hover or keyboard focus
          <div className="absolute bottom-5 right-5 flex items-center gap-2 opacity-60 transition-opacity duration-300 hover:opacity-100 focus-within:opacity-100 lg:bottom-8 lg:right-8">
            <button type="button" onClick={() => go(index - 1)} aria-label="Previous photo" className="grid h-6 w-6 place-items-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white">
              <ChevronLeft size={14} />
            </button>
            <div className="flex items-center gap-1">
              {slides.map((s, i) => (
                <button
                  key={`dot-${i}`}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Photo ${i + 1} of ${count}`}
                  aria-current={i === index}
                  className="grid h-5 place-items-center px-0.5"
                >
                  <span className={`block h-1 rounded-full transition-all duration-300 ${i === index ? 'w-4 bg-white' : 'w-1 bg-white/45 hover:bg-white/80'}`} />
                </button>
              ))}
            </div>
            <button type="button" onClick={() => go(index + 1)} aria-label="Next photo" className="grid h-6 w-6 place-items-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white">
              <ChevronRight size={14} />
            </button>
          </div>
        )}
      </div>
      <div className="laminate-rule" />
    </header>
  )
}
