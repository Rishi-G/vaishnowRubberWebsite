import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Products } from './collections/Products'
import { Enquiries } from './collections/Enquiries'
import { ProductCategories } from './collections/ProductCategories'
import { Jobs } from './collections/Jobs'
import { Applications } from './collections/Applications'
import { Storage } from './collections/Storage'
import { Pages } from './collections/Pages'
import { CompanyInfo } from './globals/CompanyInfo'
import { SiteSettings } from './globals/SiteSettings'
import { Navigation } from './globals/Navigation'
import { Theme } from './globals/Theme'
import { PageGlobals } from './globals/pages'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  // No serverURL on purpose: with one set, every upload URL (site and admin) gets that host and port prefixed,
  // so images break whenever the site runs on another port or domain. Same-origin paths work everywhere.
  admin: {
    user: Users.slug,
    // Browser extensions (LanguageTool, Grammarly, password managers) add attributes to <html> before React loads,
    // which made the admin show a hydration-mismatch error. This ignores differences on the <html> tag only.
    suppressHydrationWarning: true,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    meta: {
      titleSuffix: '— VEXTRA CMS',
      icons: [{ rel: 'icon', type: 'image/svg+xml', url: '/assets/cms-icon.svg' }],
    },
    // the site's logo and brand colours in the admin (login screen and top bar); see components/admin/Brand.tsx
    components: {
      graphics: {
        Logo: '/components/admin/Brand#AdminLogo',
        Icon: '/components/admin/Brand#AdminIcon',
      },
    },
  },
  collections: [Pages, Products, ProductCategories, Jobs, Applications, Enquiries, Media, Storage, Users],
  globals: [CompanyInfo, SiteSettings, Navigation, Theme, ...PageGlobals],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: sqliteAdapter({
    client: {
      url: process.env.DATABASE_URL || 'file:./vaishno.db',
    },
  }),
  sharp,
  plugins: [],
})
