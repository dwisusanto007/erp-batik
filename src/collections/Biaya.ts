import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'

import { hanya, tidakBoleh } from '@/access'
import { hitungHpp } from '@/lib/hpp'
import { pastikanBulanTerbuka } from '@/lib/periode'
import { bulatkan } from '@/lib/stok'
import { unitPenanggung } from '@/lib/aturanReject'

const polaBulan = (v?: string | null) => (v && /^\d{4}-\d{2}$/.test(v) ? true : 'Format bulan YYYY-MM, contoh 2026-06')

// Biaya riil tidak langsung per bulan. Dibagi ke unit saat Tutup Bulan.
export const Overhead: CollectionConfig = {
  slug: 'overhead',
  labels: { singular: 'Overhead', plural: 'Overhead' },
  admin: { useAsTitle: 'jenis', group: 'Biaya', defaultColumns: ['bulan', 'jenis', 'jumlah'] },
  access: {
    read: hanya('pemilik', 'admin'),
    create: hanya('pemilik', 'admin'),
    update: hanya('pemilik', 'admin'),
    delete: tidakBoleh,
  },
  hooks: {
    beforeChange: [
      async ({ data, originalDoc, req }) => {
        await pastikanBulanTerbuka(req.payload, req, data.bulan ?? originalDoc?.bulan)
        return data
      },
    ],
  },
  fields: [
    { name: 'bulan', label: 'Bulan (YYYY-MM)', type: 'text', required: true, index: true, validate: polaBulan },
    { name: 'jenis', label: 'Jenis biaya', type: 'text', required: true },
    { name: 'jumlah', label: 'Jumlah (Rp)', type: 'number', required: true, min: 0 },
    { name: 'catatan', label: 'Catatan', type: 'text' },
  ],
}

// Membuat catatan = menutup bulan. Mengubah status ke "dibuka" (hanya Pemilik, wajib beralasan) = membuka kunci.
export const TutupBulan: CollectionConfig = {
  slug: 'tutup-bulan',
  labels: { singular: 'Tutup Bulan', plural: 'Tutup Bulan' },
  admin: { useAsTitle: 'bulan', group: 'Biaya', defaultColumns: ['bulan', 'status', 'ringkasan'] },
  access: {
    read: hanya('pemilik', 'admin'),
    create: hanya('pemilik'),
    update: hanya('pemilik'),
    delete: tidakBoleh,
  },
  hooks: {
    beforeChange: [
      async ({ data, originalDoc, operation, req }) => {
        const { payload } = req
        const bulan = data.bulan ?? originalDoc?.bulan
        const menutup = operation === 'create' || (originalDoc?.status === 'dibuka' && data.status === 'tutup')
        const membuka = originalDoc?.status === 'tutup' && data.status === 'dibuka'

        const daftarWo = async () =>
          (await payload.find({ collection: 'wo', where: { bulanSelesai: { equals: bulan } }, pagination: false, depth: 0, req })).docs

        if (membuka) {
          if (!data.alasanBuka) throw new APIError('Alasan membuka kunci wajib diisi.', 400)
          for (const wo of await daftarWo()) {
            await payload.update({ collection: 'wo', id: wo.id, data: { overheadAlokasi: null, hppFinal: null }, req })
          }
          data.ringkasan = null
        }

        if (menutup) {
          data.status = 'tutup'
          data.tanggalTutup = new Date().toISOString()
          const daftar = await daftarWo()
          const overhead = (await payload.find({ collection: 'overhead', where: { bulan: { equals: bulan } }, pagination: false, depth: 0, req })).docs
          const totalOverhead = bulatkan(overhead.reduce((a, o) => a + (o.jumlah ?? 0), 0), 2)
          const totalUnit = daftar.reduce((a, w) => a + unitPenanggung(w), 0)
          if (totalOverhead > 0 && totalUnit === 0) {
            throw new APIError('Ada overhead tetapi tidak ada unit yang jadi di bulan ini, overhead tidak bisa dialokasikan.', 400)
          }
          // Overhead dibagi rata per unit.
          const perUnit = totalUnit > 0 ? totalOverhead / totalUnit : 0
          for (const wo of daftar) {
            const hpp = await hitungHpp(payload, wo, req)
            if (hpp.unit === 0) continue
            const alokasi = bulatkan(perUnit * hpp.unit, 2)
            await payload.update({
              collection: 'wo',
              id: wo.id,
              data: { overheadAlokasi: alokasi, hppFinal: bulatkan((hpp.bahan + hpp.upah + alokasi) / hpp.unit, 2) },
              req,
            })
          }
          data.ringkasan = { totalOverhead, totalUnit, overheadPerUnit: bulatkan(perUnit, 2), jumlahWo: daftar.length }
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'bulan', label: 'Bulan (YYYY-MM)', type: 'text', required: true, unique: true, validate: polaBulan },
    {
      name: 'status',
      label: 'Status',
      type: 'select',
      defaultValue: 'tutup',
      options: [
        { label: 'Ditutup', value: 'tutup' },
        { label: 'Dibuka kembali', value: 'dibuka' },
      ],
    },
    { name: 'alasanBuka', label: 'Alasan membuka kunci', type: 'text' },
    { name: 'tanggalTutup', label: 'Tanggal tutup', type: 'date', admin: { readOnly: true } },
    { name: 'ringkasan', label: 'Ringkasan alokasi', type: 'json', admin: { readOnly: true } },
  ],
}
