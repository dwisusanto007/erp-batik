import { describe, it, beforeAll, expect } from 'vitest'

import { ROLES } from '@/access'
import { bangun } from './helper'

let t: Awaited<ReturnType<typeof bangun>>

describe('Pengguna dan peran', () => {
  beforeAll(async () => {
    t = await bangun()
    await t.pengguna('pemilik')
  })

  it('punya lima peran sesuai glosarium', () => {
    expect([...ROLES]).toEqual(['pemilik', 'admin', 'pengawas', 'gudang', 'qc'])
  })

  it('Pemilik boleh membuat pengguna baru', async () => {
    const pemilik = await t.pengguna('pemilik')
    const baru = await t.buat('users', { email: `baru.${Date.now()}@test.id`, password: 'rahasia123', role: 'gudang' }, pemilik)
    expect(baru.role).toBe('gudang')
  })

  it('Pengawas tidak boleh membuat pengguna', async () => {
    const pengawas = await t.pengguna('pengawas')
    await expect(
      t.buat('users', { email: `x.${Date.now()}@test.id`, password: 'rahasia123', role: 'admin' }, pengawas),
    ).rejects.toThrow()
  })

  it('Peran selain Pemilik hanya melihat dirinya sendiri', async () => {
    const qc = await t.pengguna('qc')
    const lihat = await t.payload.find({ collection: 'users', user: { ...qc, collection: 'users' }, overrideAccess: false })
    expect(lihat.docs.map((d) => d.id)).toEqual([qc.id])
  })
})
