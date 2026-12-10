import React from 'react'
import { getSettings, getTheme } from '@/lib/cms'

/**
 * Admin branding: the site's own logo and brand colours, read from Site Settings (logo) and Theme
 * (colours), so the CMS follows whatever the site uses. Payload renders AdminLogo on the login and
 * first-user screens, and AdminIcon in the top bar of every other admin screen; each also emits
 * the colour variables read by src/app/(payload)/custom.scss.
 */

async function BrandStyle() {
  const { colors } = await getTheme()
  // values are validated #rrggbb strings (getTheme falls back to the defaults otherwise)
  const css = `:root{--vx-brand:${colors.brandBlue};--vx-brand-hover:${colors.brandHover};--vx-accent:${colors.accent};--vx-ink:${colors.ink}}`
  // hidden + a class rule in custom.scss: the top-bar slot styles its children, which would otherwise print this as text
  return <style hidden className="vx-brand-style" dangerouslySetInnerHTML={{ __html: css }} />
}

export async function AdminLogo() {
  const { logoUrl, logoLightUrl } = await getSettings()
  return (
    <>
      <BrandStyle />
      <span className="vx-admin-logo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoUrl} alt="VEXTRA — Vaishno Rubber Industries" className="vx-admin-logo__light" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {logoLightUrl && <img src={logoLightUrl} alt="VEXTRA — Vaishno Rubber Industries" className="vx-admin-logo__dark" />}
        <span className="vx-admin-logo__caption">Website CMS</span>
      </span>
    </>
  )
}

export async function AdminIcon() {
  const { logoUrl, logoLightUrl } = await getSettings()
  return (
    <>
      <BrandStyle />
      <span className={`vx-admin-icon${logoLightUrl ? ' vx-admin-icon--has-dark' : ''}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoUrl} alt="VEXTRA" className="vx-admin-logo__light" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {logoLightUrl && <img src={logoLightUrl} alt="VEXTRA" className="vx-admin-logo__dark" />}
      </span>
    </>
  )
}
