import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { describe, it, beforeAll, afterAll, expect } from 'vitest'

import { ROLES } from '@/access'

let payload: Payload
const made: (number | string)[] = []
const tag = `t${Date.now()}`

const buat = async (role: string, who?: any) => {
  const doc = await payload.create({
    collection: 'users',
    data: { email: `${role}.${tag}@test.id`, password: 'rahasia123', role } as any,
    user: who,
    overrideAccess: !who,
  })
  made.push(doc.id)
  return doc
}

describe('Pengguna dan peran', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })

  afterAll(async () => {
    for (const id of made) await payload.delete({ collection: 'users', id })
  })

  it('punya lima peran sesuai glosarium', () => {
    expect([...ROLES]).toEqual(['pemilik', 'admin', 'pengawas', 'gudang', 'qc'])
  })

  it('Pemilik boleh membuat pengguna baru', async () => {
    const pemilik = await buat('pemilik')
    const baru = await payload.create({
      collection: 'users',
      data: { email: `baru.${tag}@test.id`, password: 'rahasia123', role: 'gudang' } as any,
      user: { ...pemilik, collection: 'users' },
      overrideAccess: false,
    })
    made.push(baru.id)
    expect((baru as any).role).toBe('gudang')
  })

  it('Pengawas tidak boleh membuat pengguna', async () => {
    const pengawas = await buat('pengawas')
    await expect(
      payload.create({
        collection: 'users',
        data: { email: `x.${tag}@test.id`, password: 'rahasia123', role: 'admin' } as any,
        user: { ...pengawas, collection: 'users' },
        overrideAccess: false,
      }),
    ).rejects.toThrow()
  })

  it('Pengawas hanya melihat dirinya sendiri, Pemilik melihat semua', async () => {
    const pengawas = await buat('qc')
    const lihatQc = await payload.find({
      collection: 'users',
      user: { ...pengawas, collection: 'users' },
      overrideAccess: false,
    })
    expect(lihatQc.docs.map((d) => d.id)).toEqual([pengawas.id])

    const pemilik = (await payload.find({ collection: 'users', where: { email: { equals: `pemilik.${tag}@test.id` } } })).docs[0]
    const lihatPemilik = await payload.find({
      collection: 'users',
      user: { ...pemilik, collection: 'users' },
      overrideAccess: false,
    })
    expect(lihatPemilik.totalDocs).toBeGreaterThan(1)
  })
})
