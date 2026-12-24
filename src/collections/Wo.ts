import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'

import { hanya, login, roleOf, tidakBoleh } from '@/access'
import { ambilFifo, bulatkan } from '@/lib/stok'
import { bulanDari } from '@/lib/waktu'
import { hitungHpp } from '@/lib/hpp'
import { hitungKekurangan } from '@/lib/wo'

const idDari = (x: any) => (typeof x === 'object' && x ? x.id : x)

export const Wo: CollectionConfig = {
  slug: 'wo',
  labels: { singular: 'Work Order', plural: 'Work Order' },
  admin: { useAsTitle: 'nomor', group: 'Produksi', defaultColumns: ['nomor', 'sku', 'jumlah', 'status'] },
  access: { read: login, create: hanya('pemilik', 'admin'), update: hanya('pemilik', 'admin'), delete: tidakBoleh },
  hooks: {
    beforeChange: [
      async ({ data, originalDoc, operation, req }) => {
        if (operation === 'create') {
          const bulan = bulanDari().replace('-', '')
          const { totalDocs } = await req.payload.count({ collection: 'wo', where: { nomor: { like: `WO-${bulan}-` } }, req })
          data.nomor = `WO-${bulan}-${String(totalDocs + 1).padStart(4, '0')}`
        }
        // Selama belum berjalan, status mengikuti ketersediaan bahan.
        const status = data.status ?? originalDoc?.status
        if (!status || status === 'siap' || status === 'menunggu-bahan') {
          const kurang = await hitungKekurangan(
            req.payload,
            req,
            data.sku ?? idDari(originalDoc?.sku),
            data.jumlah ?? originalDoc?.jumlah,
          )
          data.kekuranganBahan = kurang
          data.status = kurang.length ? 'menunggu-bahan' : 'siap'
        }
        return data
      },
    ],
    afterRead: [
      async ({ doc, req }) => {
        if (!doc?.id || !doc.sku) return doc
        const sku = await req.payload.findByID({ collection: 'sku', id: idDari(doc.sku), depth: 1, req })
        const pakai = await req.payload.find({
          collection: 'pergerakan-stok',
          where: { wo: { equals: doc.id }, jenis: { equals: 'pemakaian' } },
          pagination: false,
          depth: 0,
          req,
        })
        const aktual = new Map<any, number>()
        for (const g of pakai.docs) aktual.set(idDari(g.bahan), (aktual.get(idDari(g.bahan)) ?? 0) - g.jumlah)
        doc.bomVsAktual = (sku.resep ?? []).map((r: any) => {
          const standar = bulatkan(r.jumlah * doc.jumlah)
          const a = bulatkan(aktual.get(idDari(r.bahan)) ?? 0)
          return { bahan: idDari(r.bahan), nama: r.bahan?.nama, standar, aktual: a, selisih: bulatkan(a - standar) }
        })
        if (!req.user || ['pemilik', 'admin'].includes(roleOf(req.user) as string)) {
          doc.hpp = await hitungHpp(req.payload, doc, req)
        }
        return doc
      },
    ],
  },
  fields: [
    { name: 'nomor', label: 'Nomor', type: 'text', unique: true, admin: { readOnly: true } },
    { name: 'sku', label: 'SKU', type: 'relationship', relationTo: 'sku', required: true },
    { name: 'jumlah', label: 'Jumlah unit', type: 'number', required: true, min: 1 },
    {
      name: 'status',
      label: 'Status',
      type: 'select',
      defaultValue: 'siap',
      access: { update: tidakBoleh },
      admin: { readOnly: true },
      options: [
        { label: 'Menunggu bahan', value: 'menunggu-bahan' },
        { label: 'Siap', value: 'siap' },
        { label: 'Berjalan', value: 'berjalan' },
        { label: 'Selesai', value: 'selesai' },
      ],
    },
    {
      name: 'kekuranganBahan',
      label: 'Kekurangan bahan',
      type: 'array',
      admin: { readOnly: true },
      fields: [
        { name: 'bahan', type: 'relationship', relationTo: 'bahan-baku' },
        { name: 'kurang', type: 'number' },
      ],
    },
    { name: 'lulus', label: 'Lulus QC', type: 'number', defaultValue: 0, admin: { readOnly: true }, access: { create: tidakBoleh, update: tidakBoleh } },
    { name: 'rework', label: 'Dikirim rework', type: 'number', defaultValue: 0, admin: { readOnly: true }, access: { create: tidakBoleh, update: tidakBoleh } },
    { name: 'afkir', label: 'Afkir', type: 'number', defaultValue: 0, admin: { readOnly: true }, access: { create: tidakBoleh, update: tidakBoleh } },
    { name: 'gradeB', label: 'Grade B', type: 'number', defaultValue: 0, admin: { readOnly: true }, access: { create: tidakBoleh, update: tidakBoleh } },
    { name: 'tanggalSelesai', label: 'Tanggal selesai', type: 'date', admin: { readOnly: true }, access: { create: tidakBoleh, update: tidakBoleh } },
    { name: 'bulanSelesai', label: 'Bulan selesai (YYYY-MM)', type: 'text', index: true, admin: { readOnly: true }, access: { create: tidakBoleh, update: tidakBoleh } },
    { name: 'overheadAlokasi', label: 'Overhead dialokasikan (Rp)', type: 'number', admin: { readOnly: true }, access: { read: hanya('pemilik', 'admin'), create: tidakBoleh, update: tidakBoleh } },
    { name: 'hppFinal', label: 'HPP final per unit (Rp)', type: 'number', admin: { readOnly: true }, access: { read: hanya('pemilik', 'admin'), create: tidakBoleh, update: tidakBoleh } },
    { name: 'hpp', label: 'HPP', type: 'json', virtual: true, admin: { readOnly: true }, access: { read: hanya('pemilik', 'admin') } },
    { name: 'bomVsAktual', label: 'Resep standar vs aktual', type: 'json', virtual: true, admin: { readOnly: true } },
  ],
}

// Mencatat satu baris pemakaian = mengambil bahan dari stok (FIFO) untuk sebuah WO.
export const PemakaianBahan: CollectionConfig = {
  slug: 'pemakaian-bahan',
  labels: { singular: 'Pemakaian Bahan', plural: 'Pemakaian Bahan' },
  admin: { group: 'Produksi', defaultColumns: ['wo', 'bahan', 'jumlah', 'createdAt'] },
  access: {
    read: hanya('pemilik', 'admin', 'pengawas', 'gudang'),
    create: hanya('pemilik', 'admin', 'gudang'),
    update: tidakBoleh,
    delete: tidakBoleh,
  },
  hooks: {
    beforeChange: [
      async ({ data, req }) => {
        const wo = await req.payload.findByID({ collection: 'wo', id: data.wo, req, depth: 0 })
        if (wo.status === 'selesai') throw new APIError('WO sudah selesai.', 400)
        const { biaya } = await ambilFifo({
          payload: req.payload,
          req,
          bahan: data.bahan,
          jumlah: data.jumlah,
          wo: data.wo,
          lotId: data.lot,
        })
        data.biaya = biaya
        return data
      },
    ],
  },
  fields: [
    { name: 'wo', label: 'WO', type: 'relationship', relationTo: 'wo', required: true },
    { name: 'bahan', label: 'Bahan Baku', type: 'relationship', relationTo: 'bahan-baku', required: true },
    { name: 'jumlah', label: 'Jumlah (satuan pakai)', type: 'number', required: true, min: 0.001 },
    { name: 'lot', label: 'Lot (kosong = FIFO otomatis)', type: 'relationship', relationTo: 'lot' },
    {
      name: 'biaya',
      label: 'Biaya (Rp)',
      type: 'number',
      admin: { readOnly: true },
      access: { read: hanya('pemilik', 'admin'), create: tidakBoleh, update: tidakBoleh },
    },
  ],
}
