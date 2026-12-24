import { APIError } from 'payload'
import type { CollectionConfig } from 'payload'

import { hanya, tidakBoleh } from '@/access'
import { pastikanBulanTerbuka } from '@/lib/periode'
import { bulatkan } from '@/lib/stok'
import { segarkanMenungguBahan } from '@/lib/wo'

const lihatHarga = hanya('pemilik', 'admin')
const bolehInputStok = hanya('pemilik', 'admin', 'gudang')

// Satu penerimaan bahan = satu Lot dengan harga belinya sendiri.
export const Lot: CollectionConfig = {
  slug: 'lot',
  labels: { singular: 'Lot Bahan', plural: 'Lot Bahan' },
  admin: { useAsTitle: 'id', group: 'Persediaan', defaultColumns: ['bahan', 'tanggal', 'jumlah', 'sisa'] },
  access: {
    read: hanya('pemilik', 'admin', 'pengawas', 'gudang'),
    create: bolehInputStok,
    update: tidakBoleh,
    delete: tidakBoleh,
  },
  hooks: {
    beforeChange: [
      async ({ data, req, operation }) => {
        if (operation !== 'create') return data
        const bahan = await req.payload.findByID({ collection: 'bahan-baku', id: data.bahan, req, depth: 0 })
        data.jumlah = bulatkan(data.jumlahBeli * bahan.faktorKonversi)
        data.hargaPerSatuanPakai = data.hargaPerSatuanBeli / bahan.faktorKonversi
        data.sisa = 0
        return data
      },
    ],
    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation === 'create') {
          await req.payload.create({
            collection: 'pergerakan-stok',
            data: { lot: doc.id, jenis: 'penerimaan', jumlah: doc.jumlah, alasan: 'Penerimaan bahan' },
            req,
          })
          await segarkanMenungguBahan(req.payload, req)
        }
      },
    ],
  },
  fields: [
    { name: 'bahan', label: 'Bahan Baku', type: 'relationship', relationTo: 'bahan-baku', required: true },
    { name: 'tanggal', label: 'Tanggal terima', type: 'date', required: true, defaultValue: () => new Date().toISOString() },
    { name: 'jumlahBeli', label: 'Jumlah (satuan beli)', type: 'number', required: true, min: 0.001 },
    {
      name: 'hargaPerSatuanBeli',
      label: 'Harga per satuan beli (Rp)',
      type: 'number',
      required: true,
      min: 0,
      access: { read: lihatHarga, create: bolehInputStok, update: tidakBoleh },
    },
    { name: 'jumlah', label: 'Jumlah (satuan pakai)', type: 'number', admin: { readOnly: true } },
    {
      name: 'hargaPerSatuanPakai',
      label: 'Harga per satuan pakai (Rp)',
      type: 'number',
      admin: { readOnly: true },
      access: { read: lihatHarga, create: tidakBoleh, update: tidakBoleh },
    },
    { name: 'sisa', label: 'Sisa (satuan pakai)', type: 'number', admin: { readOnly: true }, access: { update: tidakBoleh } },
  ],
}

// Catatan permanen setiap perubahan stok. Saldo Lot = jumlah seluruh pergerakannya.
export const PergerakanStok: CollectionConfig = {
  slug: 'pergerakan-stok',
  labels: { singular: 'Pergerakan Stok', plural: 'Pergerakan Stok' },
  admin: { useAsTitle: 'id', group: 'Persediaan', defaultColumns: ['tanggal', 'lot', 'jenis', 'jumlah', 'alasan'] },
  access: {
    read: hanya('pemilik', 'admin', 'pengawas', 'gudang'),
    // Pengguna hanya boleh mencatat koreksi. Penerimaan dan pemakaian dibuat oleh sistem.
    create: ({ req, data }) => hanya('admin', 'gudang')({ req }) && data?.jenis === 'koreksi',
    update: tidakBoleh,
    delete: tidakBoleh,
  },
  hooks: {
    beforeChange: [
      async ({ data, req }) => {
        await pastikanBulanTerbuka(req.payload, req, data.tanggal)
        const lot = await req.payload.findByID({ collection: 'lot', id: data.lot, req, depth: 0 })
        if (bulatkan((lot.sisa ?? 0) + data.jumlah) < 0) {
          throw new APIError('Saldo Lot tidak boleh negatif.', 400)
        }
        data.bahan = typeof lot.bahan === 'object' ? (lot.bahan as any).id : lot.bahan
        data.harga = lot.hargaPerSatuanPakai
        data.nilai = data.jumlah * (lot.hargaPerSatuanPakai ?? 0)
        data.oleh = req.user?.id
        return data
      },
    ],
    afterChange: [
      async ({ doc, req }) => {
        const lotId = typeof doc.lot === 'object' ? doc.lot.id : doc.lot
        const lot = await req.payload.findByID({ collection: 'lot', id: lotId, req, depth: 0 })
        await req.payload.update({
          collection: 'lot',
          id: lotId,
          data: { sisa: bulatkan((lot.sisa ?? 0) + doc.jumlah) },
          req,
          overrideAccess: true,
        })
      },
    ],
  },
  fields: [
    { name: 'lot', label: 'Lot', type: 'relationship', relationTo: 'lot', required: true },
    { name: 'bahan', label: 'Bahan Baku', type: 'relationship', relationTo: 'bahan-baku', admin: { readOnly: true } },
    {
      name: 'jenis',
      label: 'Jenis',
      type: 'select',
      required: true,
      options: [
        { label: 'Penerimaan', value: 'penerimaan' },
        { label: 'Pemakaian', value: 'pemakaian' },
        { label: 'Koreksi', value: 'koreksi' },
      ],
    },
    { name: 'jumlah', label: 'Jumlah (+ masuk, - keluar)', type: 'number', required: true },
    { name: 'wo', label: 'WO', type: 'relationship', relationTo: 'wo' },
    { name: 'alasan', label: 'Alasan', type: 'text' },
    { name: 'tanggal', type: 'date', defaultValue: () => new Date().toISOString() },
    { name: 'oleh', label: 'Oleh', type: 'relationship', relationTo: 'users', admin: { readOnly: true } },
    { name: 'harga', type: 'number', admin: { hidden: true }, access: { read: lihatHarga } },
    { name: 'nilai', type: 'number', admin: { hidden: true }, access: { read: lihatHarga } },
  ],
}
