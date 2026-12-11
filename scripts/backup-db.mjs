// Saves a copy of the local SQLite database to db-backup/vaishno-YYYY-MM-DD_HH-MM-SS[-label].db
//   npm run db:backup                 plain backup
//   npm run db:backup -- before-seed  adds a label to the file name
// Uses SQLite's VACUUM INTO, which writes a consistent copy even while the dev server has the file open
// (a plain file copy can catch a half-written state). Restore: stop the server, copy a backup over vaishno.db.
import { createClient } from '@libsql/client'
import fs from 'node:fs'
import path from 'node:path'

const dbUrl = process.env.DATABASE_URL || 'file:./vaishno.db'
const source = dbUrl.replace(/^file:/, '')
if (!fs.existsSync(source)) {
  console.error(`No database at ${source}`)
  process.exit(1)
}

const label = (process.argv[2] || '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '')
const now = new Date()
const two = (n) => String(n).padStart(2, '0')
// Local time, so the name matches the clock of whoever ran it.
const stamp = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}_${two(now.getHours())}-${two(now.getMinutes())}-${two(now.getSeconds())}`
const dir = path.resolve('db-backup')
fs.mkdirSync(dir, { recursive: true })
const target = path.join(dir, `vaishno-${stamp}${label ? `-${label}` : ''}.db`)

const client = createClient({ url: `file:${source}` })
try {
  await client.execute({ sql: 'VACUUM INTO ?', args: [target] })
} finally {
  client.close()
}
const mb = (fs.statSync(target).size / 1024 / 1024).toFixed(1)
console.log(`Backed up ${source} → ${path.relative(process.cwd(), target)} (${mb} MB)`)
