import React from 'react'
import { Award, Clock, Factory, FlaskConical, Gauge, Globe, Handshake, Layers, ShieldCheck, TrainFront, Truck, Wrench, type LucideIcon } from 'lucide-react'
import type { StrengthIcon } from '@/lib/strength-icons'

const ICONS: Record<StrengthIcon, LucideIcon> = {
  layers: Layers,
  train: TrainFront,
  flask: FlaskConical,
  factory: Factory,
  truck: Truck,
  shield: ShieldCheck,
  gauge: Gauge,
  wrench: Wrench,
  award: Award,
  globe: Globe,
  clock: Clock,
  handshake: Handshake,
}

/** Words in a strength's title that suggest an icon, used when the editor has not picked one. */
const GUESS: [RegExp, StrengthIcon][] = [
  [/rail|train|rdso/i, 'train'],
  [/test|lab|quality|research/i, 'flask'],
  [/production|assembly|manufactur|plant|works/i, 'factory'],
  [/suppl|deliver|dispatch|logistic/i, 'truck'],
  [/certif|iso|standard|safe/i, 'shield'],
  [/pressure|perform/i, 'gauge'],
  [/export|global|international/i, 'globe'],
  [/partner|trust|customer/i, 'handshake'],
]

const pick = (icon: string, title: string): LucideIcon =>
  ICONS[icon as StrengthIcon] ?? ICONS[GUESS.find(([re]) => re.test(title))?.[1] ?? 'layers']

/** Concentric rings and a crosshair, like the end of a hose seen on a drawing. Decoration only. */
export function RingGraphic({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 320" className={className} fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1.2">
        <circle cx="160" cy="160" r="150" />
        <circle cx="160" cy="160" r="118" strokeDasharray="3 7" />
        <circle cx="160" cy="160" r="86" />
        <circle cx="160" cy="160" r="54" strokeDasharray="3 7" />
        <circle cx="160" cy="160" r="22" />
        <path d="M160 0v320M0 160h320" strokeWidth="0.8" />
      </g>
    </svg>
  )
}

/** "Why buyers choose VEXTRA": one card per strength, with an icon, a running number and a hover accent. */
export function StrengthsSection({ heading, items }: { heading: string; items: { title: string; detail: string; icon?: string }[] }) {
  const five = items.length === 5 // 2 wide cards over 3 narrower ones
  return (
    <section className="relative isolate overflow-hidden bg-white py-16 lg:py-24">
      <RingGraphic className="pointer-events-none absolute -right-24 -top-24 -z-10 h-[26rem] w-[26rem] text-slate-300/60 lg:-right-10 lg:-top-32 lg:h-[34rem] lg:w-[34rem]" />
      <div
        className="pointer-events-none absolute inset-0 -z-10 opacity-60"
        style={{ backgroundImage: 'radial-gradient(circle, rgb(148 163 184 / 0.35) 1px, transparent 1px)', backgroundSize: '22px 22px', maskImage: 'linear-gradient(to bottom, black, transparent 70%)', WebkitMaskImage: 'linear-gradient(to bottom, black, transparent 70%)' }}
        aria-hidden="true"
      />
      <div className="container">
        <span className="block h-1 w-14 bg-brand-accent" />
        <h2 className="mt-5 max-w-2xl font-display text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl">{heading}</h2>

        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-6">
          {items.map((s, i) => {
            const Icon = pick(s.icon ?? '', s.title)
            const span = five ? (i < 2 ? 'lg:col-span-3' : 'lg:col-span-2') : 'lg:col-span-2'
            return (
              <li key={s.title} className={`group relative overflow-hidden border border-slate-200 bg-paper p-7 transition duration-300 hover:-translate-y-1 hover:border-brand-accent/70 hover:shadow-xl hover:shadow-slate-900/10 ${span}`}>
                <Icon aria-hidden="true" strokeWidth={1.25} className="pointer-events-none absolute -bottom-8 -right-8 h-40 w-40 text-slate-900/[0.045] transition-colors duration-500 group-hover:text-brand-accent/15" />
                <div className="flex items-start justify-between">
                  <span className="grid h-14 w-14 place-items-center bg-ink text-brand-accent shadow-md dark:bg-slate-800 transition-colors duration-300 group-hover:bg-brand-accent group-hover:text-ink">
                    <Icon size={26} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <span className="font-mono text-sm font-bold tracking-widest text-slate-300 transition-colors group-hover:text-brand-accent">{String(i + 1).padStart(2, '0')}</span>
                </div>
                <h3 className="relative mt-6 font-display text-xl font-bold leading-snug text-ink">{s.title}</h3>
                <p className="relative mt-2 max-w-sm text-[15px] leading-relaxed text-slate-600">{s.detail}</p>
                <span className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-brand-accent transition-transform duration-500 group-hover:scale-x-100" />
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
