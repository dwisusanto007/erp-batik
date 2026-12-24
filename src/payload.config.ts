import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { BahanBaku, JenisBatik, Motif, Pengrajin, TarifUpah, Tahap } from './collections/MasterData'
import { Sku } from './collections/Sku'
import { Lot, PergerakanStok } from './collections/Inventory'
import { PemakaianBahan, Wo } from './collections/Wo'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Users, Tahap, JenisBatik, Motif, BahanBaku, Pengrajin, TarifUpah, Sku, Lot, PergerakanStok, Wo, PemakaianBahan],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
  }),
  sharp,
  plugins: [],
})
