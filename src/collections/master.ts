import type { Access, CollectionConfig, Field } from 'payload'

import { hanya, login } from '@/access'

// Pola Data Master: semua peran login boleh melihat, Pemilik dan Admin boleh mengubah,
// tidak ada penghapusan permanen (hanya arsip).
export const master = (
  slug: string,
  singular: string,
  fields: Field[],
  opsi: { useAsTitle?: string; read?: Access; extra?: Partial<CollectionConfig> } = {},
): CollectionConfig => ({
  slug,
  labels: { singular, plural: singular },
  admin: { useAsTitle: opsi.useAsTitle ?? 'nama', group: 'Master Data' },
  access: {
    read: opsi.read ?? login,
    create: hanya('pemilik', 'admin'),
    update: hanya('pemilik', 'admin'),
    delete: () => false,
  },
  fields: [
    ...fields,
    { name: 'arsip', label: 'Diarsipkan', type: 'checkbox', defaultValue: false, admin: { position: 'sidebar' } },
  ],
  ...opsi.extra,
})
