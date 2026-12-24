import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'

import { hanya, roleOf, tidakBoleh } from '@/access'
import { pastikanBulanTerbuka } from '@/lib/periode'
import { bulatkan } from '@/lib/stok'

const idDari = (x: any) => (typeof x === 'object' && x ? x.id : x)
const lihatUpah = hanya('pemilik', 'admin')

// Satu catatan = jumlah yang diselesaikan seorang Pengrajin pada satu Tahap. Tidak bisa diedit.
// Koreksi dilakukan dengan catatan berjumlah negatif oleh Admin atau Pemilik.
export const HasilKerja: CollectionConfig = {
  slug: 'hasil-kerja',
  labels: { singular: 'Hasil Kerja', plural: 'Hasil Kerja' },
  admin: { group: 'Produksi', defaultColumns: ['tanggal', 'wo', 'tahap', 'pengrajin', 'jumlah'] },
  access: {
    read: hanya('pemilik', 'admin', 'pengawas'),
    create: hanya('pemilik', 'admin', 'pengawas'),
    update: tidakBoleh,
    delete: tidakBoleh,
  },
  hooks: {
    beforeChange: [
      async ({ data, req }) => {
        const { payload } = req
        await pastikanBulanTerbuka(payload, req, data.tanggal)
        if (data.jumlah === 0) throw new APIError('Jumlah tidak boleh nol.', 400)
        if (data.jumlah < 0 && !['pemilik', 'admin'].includes(roleOf(req.user) as string)) {
          throw new APIError('Hanya Admin atau Pemilik yang boleh mengoreksi dengan jumlah negatif.', 403)
        }
        const wo = await payload.findByID({ collection: 'wo', id: data.wo, req, depth: 0 })
        if (wo.status === 'menunggu-bahan') throw new APIError('WO masih menunggu bahan.', 400)
        if (wo.status === 'selesai') throw new APIError('WO sudah selesai.', 400)

        const sku = await payload.findByID({ collection: 'sku', id: idDari(wo.sku), req, depth: 0 })
        const jenis = await payload.findByID({ collection: 'jenis-batik', id: idDari(sku.jenisBatik), req, depth: 0 })
        if (!(jenis.rute ?? []).some((r: any) => idDari(r.tahap) === data.tahap)) {
          throw new APIError('Tahap tidak ada dalam rute Jenis Batik WO ini.', 400)
        }

        const tarifs = await payload.find({
          collection: 'tarif-upah',
          where: { tahap: { equals: data.tahap }, arsip: { not_equals: true } },
          pagination: false,
          depth: 0,
          req,
        })
        const cocok =
          tarifs.docs.find((x) => idDari(x.jenisBatik) === jenis.id) ?? tarifs.docs.find((x) => !x.jenisBatik)
        if (!cocok) throw new APIError('Tarif Upah untuk tahap ini belum diatur.', 400)

        data.tarif = cocok.tarif
        data.upah = bulatkan(data.jumlah * cocok.tarif, 2)
        return data
      },
    ],
    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation !== 'create') return
        const wo = await req.payload.findByID({ collection: 'wo', id: idDari(doc.wo), req, depth: 0 })
        if (wo.status === 'siap') {
          await req.payload.update({ collection: 'wo', id: wo.id, data: { status: 'berjalan' }, req })
        }
      },
    ],
  },
  fields: [
    { name: 'wo', label: 'WO', type: 'relationship', relationTo: 'wo', required: true },
    { name: 'tahap', label: 'Tahap', type: 'relationship', relationTo: 'tahap', required: true },
    { name: 'pengrajin', label: 'Pengrajin', type: 'relationship', relationTo: 'pengrajin', required: true },
    { name: 'jumlah', label: 'Jumlah selesai', type: 'number', required: true },
    { name: 'tanggal', label: 'Tanggal', type: 'date', required: true, defaultValue: () => new Date().toISOString() },
    { name: 'catatan', label: 'Catatan', type: 'text' },
    {
      name: 'tarif',
      label: 'Tarif saat dicatat (Rp)',
      type: 'number',
      admin: { readOnly: true },
      access: { read: lihatUpah, create: tidakBoleh, update: tidakBoleh },
    },
    {
      name: 'upah',
      label: 'Upah (Rp)',
      type: 'number',
      admin: { readOnly: true },
      access: { read: lihatUpah, create: tidakBoleh, update: tidakBoleh },
    },
  ],
}
