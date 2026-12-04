'use client'

import React, { useEffect } from 'react'
import { HeroStory } from '@/components/home/HeroStory'
import { FactStrip, RailwayShowcase, HoseFamilies, PressureFinder, Customers, QuoteBand } from '@/components/home/HomeSections'
import { Catalogue } from '@/components/home/Catalogue'
import { CompanyProfile } from '@/components/home/CompanySections'
import type { PageContent } from '@/seed/pages'

/**
 * Opening Home at /#products or /#company: the pinned hero changes the page height after first paint, so the browser's
 * own jump lands in the wrong place. Re-aim a few times while the layout settles, and stop at the first user input.
 */
function useHashScroll() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (!id) return
    const go = () => document.getElementById(id)?.scrollIntoView()
    const timers = [150, 600, 1500].map((ms) => window.setTimeout(go, ms))
    const stop = () => timers.forEach(window.clearTimeout)
    const events = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const
    events.forEach((e) => window.addEventListener(e, stop, { once: true, passive: true }))
    return () => {
      stop()
      events.forEach((e) => window.removeEventListener(e, stop))
    }
  }, [])
}

/**
 * Home — the whole site's story on one page, each section with a single job:
 * hero story → facts → railway parts in action → hose range → hose finder → full product list (#products)
 * → company profile, strengths, plant, gallery, certification (#company) → customers → quote.
 * Text comes from the Home, Products and Company page globals (Pages in the admin).
 */
export const HomePage: React.FC<{ content: PageContent<'home'>; products: PageContent<'products'>; company: PageContent<'company'> }> = ({ content: c, products, company }) => {
  useHashScroll()
  return (
    <div className="w-full">
      <HeroStory hero={c.hero} />
      <FactStrip c={c.facts} />
      <RailwayShowcase c={c.railway} />
      <HoseFamilies c={c.hoses} />
      <PressureFinder c={c.finder} />
      <Catalogue c={products} />
      <CompanyProfile c={company} />
      <Customers c={c.customers} />
      <QuoteBand c={c.quote} />
    </div>
  )
}
