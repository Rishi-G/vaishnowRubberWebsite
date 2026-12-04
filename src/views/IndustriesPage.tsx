'use client'

import React from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import type { PageRoute } from '@/types'
import { useSiteData } from '@/lib/site-context'
import { Photo } from '@/components/site/graphics'
import { HeroBanner } from '@/components/site/HeroBanner'
import type { PageContent } from '@/seed/pages'

interface Props {
  content: PageContent<'industries'>
  onNavigate?: (route: PageRoute) => void
  onOpenEnquiry: (productId?: string) => void
}

export const IndustriesPage: React.FC<Props> = ({ content: c }) => {
  const { products } = useSiteData()
  return (
    <div className="bg-paper">
      <HeroBanner
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Industries' }]}
        title={c.hero.title}
        lede={c.hero.lede}
        image={c.hero.image}
      />

      {c.sectors.map((s, i) => {
        const items = products.filter((p) => p.category === s.category).slice(0, 8)
        const flip = i % 2 === 1
        return (
          <section key={s.title} className={i % 2 === 0 ? 'bg-white' : 'bg-paper'}>
            <div className="container grid items-center gap-10 py-14 lg:grid-cols-12 lg:gap-14 lg:py-20">
              <div className={`lg:col-span-7 ${flip ? 'lg:order-2' : ''}`}>
                {s.photo.src ? (
                  <Photo src={s.photo.src} alt={s.photo.alt} caption={s.photo.caption} className="[&_img]:aspect-[16/10]" />
                ) : (
                  <div className="grid aspect-[16/10] place-items-center bg-ink p-6 font-display text-2xl font-bold text-white/80">{s.title}</div>
                )}
              </div>
              <div className={`lg:col-span-5 ${flip ? 'lg:order-1' : ''}`}>
                <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl">{s.title}</h2>
                <p className="mt-3 text-lg font-semibold leading-snug text-slate-800">{s.lead}</p>
                <p className="mt-3 text-[15px] leading-relaxed text-slate-600">{s.body}</p>
                <ul className="mt-6 flex flex-wrap gap-2">
                  {items.map((p) => (
                    <li key={p.id}>
                      <Link href={`/products/${p.id}`} className="inline-block border border-slate-300 bg-white px-3 py-1.5 text-[13px] font-semibold text-slate-800 transition-colors hover:border-brand-blue hover:text-brand-blue">
                        {p.name.split(' — ')[0]}
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link href={`/?category=${s.category}#products`} className="mt-6 inline-flex items-center gap-1.5 font-bold text-brand-blue hover:text-brand-hover">
                  See all {s.title.toLowerCase()} products <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          </section>
        )
      })}

      <section className="bg-ink py-14 text-white">
        <div className="container flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-xl text-lg leading-snug text-white/85">{c.cta.text}</p>
          <Link href={c.cta.buttonHref} className="btn btn-accent btn-lg">{c.cta.buttonLabel}</Link>
        </div>
      </section>
    </div>
  )
}
