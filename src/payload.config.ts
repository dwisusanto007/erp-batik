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
import { HasilKerja } from './collections/HasilKerja'
import { Qc } from './collections/Qc'
import { Overhead, TutupBulan } from './collections/Biaya'
import { rekapUpah } from './lib/upah'
import { roleOf } from './access'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Users, Tahap, JenisBatik, Motif, BahanBaku, Pengrajin, TarifUpah, Sku, Lot, PergerakanStok, Wo, PemakaianBahan, HasilKerja, Qc, Overhead, TutupBulan],
  endpoints: [
    {
      // GET /api/rekap-upah?dari=YYYY-MM-DD&sampai=YYYY-MM-DD
      path: '/rekap-upah',
      method: 'get',
      handler: async (req) => {
        if (!['pemilik', 'admin'].includes(roleOf(req.user) as string)) return Response.json({ error: 'Tidak diizinkan' }, { status: 403 })
        const q = req.query as Record<string, string>
        if (!q.dari || !q.sampai) return Response.json({ error: 'Isi dari dan sampai (YYYY-MM-DD)' }, { status: 400 })
        return Response.json(await rekapUpah(req.payload, q.dari, q.sampai))
      },
    },
  ],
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
