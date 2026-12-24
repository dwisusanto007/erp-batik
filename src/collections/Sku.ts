import type { CollectionConfig } from 'payload'

import { hanya, login } from '@/access'

const ean13 = (isi12: string) => {
  const jumlah = [...isi12].reduce((a, c, i) => a + Number(c) * (i % 2 ? 3 : 1), 0)
  return isi12 + ((10 - (jumlah % 10)) % 10)
}

export const Sku: CollectionConfig = {
  slug: 'sku',
  labels: { singular: 'SKU', plural: 'SKU' },
  admin: { useAsTitle: 'kode', group: 'Master Data' },
  access: { read: login, create: hanya('pemilik', 'admin'), update: hanya('pemilik', 'admin'), delete: () => false },
  hooks: {
    beforeChange: [
      async ({ data, req }) => {
        const [motif, jenis] = await Promise.all([
          req.payload.findByID({ collection: 'motif', id: data.motif, req }),
          req.payload.findByID({ collection: 'jenis-batik', id: data.jenisBatik, req }),
        ])
        data.kode = [motif.nama, jenis.nama, data.ukuran, data.warna]
          .filter(Boolean)
          .join('-')
          .replace(/\s+/g, '')
          .toUpperCase()
        return data
      },
    ],
    // Barcode (EAN-13, awalan 200 untuk pemakaian internal) dibuat dari id SKU.
    afterChange: [
      async ({ doc, operation, req, context }) => {
        if (operation === 'create' && !context.barcode) {
          await req.payload.update({
            collection: 'sku',
            id: doc.id,
            data: { barcode: ean13('200' + String(doc.id).padStart(9, '0')) },
            context: { barcode: true },
            req,
          })
        }
      },
    ],
  },
  fields: [
    { name: 'motif', label: 'Motif', type: 'relationship', relationTo: 'motif', required: true },
    { name: 'jenisBatik', label: 'Jenis Batik', type: 'relationship', relationTo: 'jenis-batik', required: true },
    { name: 'ukuran', label: 'Ukuran', type: 'text', required: true },
    { name: 'warna', label: 'Warna', type: 'text' },
    { name: 'kode', label: 'Kode SKU', type: 'text', unique: true, admin: { readOnly: true } },
    { name: 'barcode', label: 'Barcode', type: 'text', unique: true, admin: { readOnly: true } },
    {
      name: 'resep',
      label: 'Resep Bahan (per unit, satuan pakai)',
      type: 'array',
      fields: [
        { name: 'bahan', type: 'relationship', relationTo: 'bahan-baku', required: true },
        { name: 'jumlah', type: 'number', required: true, min: 0.001 },
      ],
    },
    { name: 'arsip', label: 'Diarsipkan', type: 'checkbox', defaultValue: false, admin: { position: 'sidebar' } },
  ],
}
