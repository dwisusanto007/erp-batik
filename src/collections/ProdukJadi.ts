import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'

import { hanya, tidakBoleh } from '@/access'
import { hitungHpp } from '@/lib/hpp'

const idDari = (x: any) => (typeof x === 'object' && x ? x.id : x)

// Catatan permanen stok produk jadi. Unit lulus QC masuk otomatis. Gudang hanya boleh
// mencatat pengeluaran dan koreksi. Saldo per SKU dan grade tidak boleh negatif.
export const ProdukJadi: CollectionConfig = {
  slug: 'produk-jadi',
  labels: { singular: 'Pergerakan Produk Jadi', plural: 'Pergerakan Produk Jadi' },
  admin: { group: 'Persediaan', defaultColumns: ['tanggal', 'sku', 'grade', 'jenis', 'jumlah'] },
  access: {
    read: hanya('pemilik', 'admin', 'gudang', 'qc'),
    create: ({ req, data }) => hanya('admin', 'gudang')({ req }) && ['keluar', 'koreksi'].includes(data?.jenis),
    update: tidakBoleh,
    delete: tidakBoleh,
  },
  hooks: {
    beforeChange: [
      async ({ data, req }) => {
        const gerak = await req.payload.find({
          collection: 'produk-jadi',
          where: { sku: { equals: data.sku }, grade: { equals: data.grade } },
          pagination: false,
          depth: 0,
          req,
        })
        const saldo = gerak.docs.reduce((a, g) => a + g.jumlah, 0)
        if (saldo + data.jumlah < 0) throw new APIError(`Saldo produk jadi tidak cukup (tersedia ${saldo}).`, 400)
        data.oleh = req.user?.id
        if (data.jenis === 'hasil-qc' && data.wo) {
          const wo = await req.payload.findByID({ collection: 'wo', id: data.wo, req, depth: 0 })
          data.hppPerUnit = (await hitungHpp(req.payload, wo, req)).hppSementara
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'sku', label: 'SKU', type: 'relationship', relationTo: 'sku', required: true },
    {
      name: 'grade',
      label: 'Grade',
      type: 'select',
      required: true,
      options: [
        { label: 'A', value: 'A' },
        { label: 'B', value: 'B' },
      ],
    },
    {
      name: 'jenis',
      label: 'Jenis',
      type: 'select',
      required: true,
      options: [
        { label: 'Hasil QC', value: 'hasil-qc' },
        { label: 'Keluar (jual/kirim)', value: 'keluar' },
        { label: 'Koreksi', value: 'koreksi' },
      ],
    },
    { name: 'jumlah', label: 'Jumlah (+ masuk, - keluar)', type: 'number', required: true },
    { name: 'wo', label: 'WO', type: 'relationship', relationTo: 'wo' },
    { name: 'alasan', label: 'Alasan', type: 'text' },
    { name: 'tanggal', label: 'Tanggal', type: 'date', defaultValue: () => new Date().toISOString() },
    { name: 'oleh', label: 'Oleh', type: 'relationship', relationTo: 'users', admin: { readOnly: true } },
    {
      name: 'hppPerUnit',
      label: 'HPP sementara per unit saat masuk (Rp)',
      type: 'number',
      admin: { readOnly: true },
      access: { read: hanya('pemilik', 'admin'), create: tidakBoleh, update: tidakBoleh },
    },
  ],
}
