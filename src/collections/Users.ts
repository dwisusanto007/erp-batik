import type { CollectionConfig } from 'payload'

import { hanya, ROLES, roleOf } from '@/access'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Pengguna', plural: 'Pengguna' },
  admin: { useAsTitle: 'email' },
  auth: true,
  access: {
    create: hanya('pemilik'),
    update: hanya('pemilik'),
    delete: hanya('pemilik'),
    read: ({ req }) => (roleOf(req.user) === 'pemilik' ? true : req.user ? { id: { equals: req.user.id } } : false),
  },
  hooks: {
    // Pengguna pertama otomatis Pemilik supaya sistem bisa dimulai.
    beforeChange: [
      async ({ data, operation, req }) => {
        if (operation === 'create' && (await req.payload.count({ collection: 'users' })).totalDocs === 0) {
          data.role = 'pemilik'
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'role',
      label: 'Peran',
      type: 'select',
      required: true,
      defaultValue: 'pengawas',
      options: ROLES.map((r) => ({ label: r[0].toUpperCase() + r.slice(1), value: r })),
    },
  ],
}
