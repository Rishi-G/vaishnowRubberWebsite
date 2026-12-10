'use client'

import React from 'react'
import { Check, ExternalLink, FileCheck2 } from 'lucide-react'
import { useSiteData } from '@/lib/site-context'
import { CertBadge, certKind } from '@/components/site/CertBadge'
import { Photo } from '@/components/site/graphics'
import { PhotoGallery } from '@/components/site/CompanyMedia'
import { StrengthsSection } from '@/components/site/Strengths'
import { fill } from '@/lib/content'
import type { PageContent } from '@/seed/pages'

/**
 * The company profile as part of Home, anchor #company: profile beside a photo, strengths,
 * plant and capabilities, photo gallery, certification. Text comes from the Company page global
 * (Pages → Company page in the admin).
 */
export function CompanyProfile({ c }: { c: PageContent<'company'> }) {
  const { company } = useSiteData()
  const vars = { incorporated: company.incorporated, founders: company.founders.join(' and '), profile: company.profile, landArea: company.landArea.toLowerCase() }
  return (
    <>
      <section id="company" aria-label="Company" className="scroll-mt-28 border-t border-slate-200 bg-paper">
        <div className="container grid items-center gap-12 py-16 lg:grid-cols-12 lg:py-24">
          <div className="lg:col-span-6">
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-brand-blue">{c.hero.title}</span>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl">{c.profile.heading}</h2>
            <p className="mt-5 max-w-xl text-base leading-[1.75] text-slate-700">{fill(c.profile.paragraph1, vars)}</p>
            <p className="mt-4 max-w-xl text-base leading-[1.75] text-slate-700">{fill(c.profile.paragraph2, vars)}</p>
          </div>
          {c.profile.photo.src && <Photo src={c.profile.photo.src} alt={c.profile.photo.alt} caption={c.profile.photo.caption} className="lg:col-span-6" />}
        </div>
      </section>

      <StrengthsSection heading={c.strengthsHeading} items={company.strengths} />

      {/* plant, on ink */}
      <section className="bg-ink py-16 text-white lg:py-24">
        <div className="container grid items-start gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">{c.plant.heading}</h2>
            <p className="mt-4 max-w-md text-white/70">{c.plant.text}</p>
            {c.plant.photo.src && <Photo src={c.plant.photo.src} alt={c.plant.photo.alt} caption={c.plant.photo.caption} className="mt-8 [&_figcaption]:text-white/60" />}
          </div>
          <ul className="grid gap-x-10 gap-y-1 sm:grid-cols-2 lg:col-span-7">
            {company.capabilities.map((cap) => (
              <li key={cap} className="flex gap-3 border-t border-white/15 py-3.5 text-[15px] leading-snug text-white/85">
                <Check size={16} className="mt-0.5 shrink-0 text-brand-accent" />
                {cap}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <PhotoGallery heading={c.gallery.heading} text={c.gallery.text} items={c.gallery.items} />

      {/* certification */}
      <section id="certification" aria-label="Certification" className="container scroll-mt-28 py-16 lg:py-24">
        <h2 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">{c.certificationsHeading}</h2>
        <ul className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {company.certifications.map((cert) => {
            const kind = certKind(cert.name)
            return (
              <li key={cert.name} className="cert-card relative flex flex-col overflow-hidden border border-slate-300 bg-white p-6">
                <div className="flex items-center gap-5">
                  {kind && <CertBadge kind={kind} className="h-24 w-24 shrink-0" />}
                  <div>
                    <h3 className="font-display text-2xl font-bold text-ink">{cert.name}</h3>
                    <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-500">
                      <FileCheck2 size={16} className={cert.status === 'verified' ? 'text-emerald-600' : 'text-slate-300'} />
                      {cert.status === 'verified' ? 'Certificate on file' : 'Stated by the company'}
                    </p>
                  </div>
                </div>
                <p className="mt-4 flex-1 text-[15px] leading-relaxed text-slate-600">{cert.detail}</p>
                {cert.documentUrl && (
                  <a href={cert.documentUrl} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-brand-blue hover:text-brand-hover">
                    View certificate (PDF) <ExternalLink size={13} />
                  </a>
                )}
                <span className={`absolute inset-x-0 bottom-0 h-1 ${cert.status === 'verified' ? 'bg-emerald-600' : 'bg-slate-200'}`} />
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}
