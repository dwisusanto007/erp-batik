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
import { ProdukJadi } from './collections/ProdukJadi'
import { buatBarcodePng } from './lib/barcode'
import { stokProdukJadi } from './lib/produkJadi'
import { rekapUpah } from './lib/upah'
import { roleOf } from './access'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    components: { beforeDashboard: ['/components/Dashboard#Dashboard'] },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Users, Tahap, JenisBatik, Motif, BahanBaku, Pengrajin, TarifUpah, Sku, Lot, PergerakanStok, Wo, PemakaianBahan, HasilKerja, Qc, Overhead, TutupBulan, ProdukJadi],
  endpoints: [
    {
      // GET /api/stok-produk-jadi : saldo per SKU dan grade
      path: '/stok-produk-jadi',
      method: 'get',
      handler: async (req) => {
        if (!['pemilik', 'admin', 'gudang', 'qc'].includes(roleOf(req.user) as string)) return Response.json({ error: 'Tidak diizinkan' }, { status: 403 })
        return Response.json(await stokProdukJadi(req.payload))
      },
    },
    {
      // GET /api/barcode/:id : gambar barcode EAN-13 untuk SKU
      path: '/barcode/:id',
      method: 'get',
      handler: async (req) => {
        if (!req.user) return Response.json({ error: 'Harus login' }, { status: 401 })
        const sku = await req.payload.findByID({ collection: 'sku', id: req.routeParams?.id as string, depth: 0 }).catch(() => null)
        if (!sku?.barcode) return Response.json({ error: 'SKU tidak ditemukan' }, { status: 404 })
        return new Response(new Uint8Array(await buatBarcodePng(sku.barcode)), { headers: { 'content-type': 'image/png' } })
      },
    },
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
