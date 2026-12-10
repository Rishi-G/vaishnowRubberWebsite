import React from 'react'
import { Plus_Jakarta_Sans, Space_Grotesk } from 'next/font/google'
import '@/styles/globals.css'
import { getTheme } from '@/lib/cms'

// The visual builder's own root layout: the site's CSS, fonts and brand colours, so the builder canvas looks like the
// published page, but none of the site's header, footer, preloader or enquiry modal around it.

const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta', display: 'swap' })
const grotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-grotesk', display: 'swap' })

export default async function BuilderLayout({ children }: { children: React.ReactNode }) {
  const { colors: c } = await getTheme()
  const vars = { '--color-brand-blue': c.brandBlue, '--color-brand-hover': c.brandHover, '--color-brand-accent': c.accent, '--color-ink': c.ink, '--color-paper': c.paper } as React.CSSProperties
  return (
    <html lang="en" className={`${jakarta.variable} ${grotesk.variable}`} style={vars}>
      <body className="bg-white font-sans text-slate-900 antialiased">{children}</body>
    </html>
  )
}
