import { describe, it, beforeAll, expect } from 'vitest'

import { bangun } from './helper'

let t: Awaited<ReturnType<typeof bangun>>
let pemilik: any, admin: any, pengawas: any
let canting: any, warna: any, tulis: any, motif: any, kain: any

const cekDigitEan13 = (b: string) => {
  const s = [...b].slice(0, 12).reduce((a, c, i) => a + Number(c) * (i % 2 ? 3 : 1), 0)
  return (10 - (s % 10)) % 10 === Number(b[12])
}

describe('Master Data', () => {
  beforeAll(async () => {
    t = await bangun()
    pemilik = await t.pengguna('pemilik')
    admin = await t.pengguna('admin')
    pengawas = await t.pengguna('pengawas')
    canting = await t.buat('tahap', { nama: 'Canting' })
    warna = await t.buat('tahap', { nama: 'Pewarnaan' })
    tulis = await t.buat('jenis-batik', { nama: 'Tulis', rute: [{ tahap: canting.id }, { tahap: warna.id }] })
    motif = await t.buat('motif', { nama: 'Parang' })
    kain = await t.buat('bahan-baku', { nama: 'Kain Primisima', satuanPakai: 'm', satuanBeli: 'rol', faktorKonversi: 50 })
  })

  it('Admin boleh membuat data master, Pengawas hanya boleh melihat', async () => {
    await expect(t.buat('motif', { nama: 'Kawung' }, admin)).resolves.toBeDefined()
    await expect(t.buat('motif', { nama: 'Mega Mendung' }, pengawas)).rejects.toThrow()
    const lihat = await t.payload.find({ collection: 'motif', user: { ...pengawas, collection: 'users' }, overrideAccess: false })
    expect(lihat.totalDocs).toBeGreaterThan(0)
  })

  it('data master tidak bisa dihapus, hanya diarsipkan', async () => {
    const m = await t.buat('motif', { nama: 'Truntum' }, pemilik)
    await expect(
      t.payload.delete({ collection: 'motif', id: m.id, user: { ...pemilik, collection: 'users' }, overrideAccess: false }),
    ).rejects.toThrow()
    const arsip = await t.payload.update({ collection: 'motif', id: m.id, data: { arsip: true }, user: { ...pemilik, collection: 'users' }, overrideAccess: false })
    expect(arsip.arsip).toBe(true)
  })

  it('SKU memberi kode otomatis dan barcode EAN-13 yang valid', async () => {
    const sku = await t.buat('sku', {
      motif: motif.id,
      jenisBatik: tulis.id,
      ukuran: '2x1',
      resep: [{ bahan: kain.id, jumlah: 2.5 }],
    })
    expect(sku.kode).toBe('PARANG-TULIS-2X1')
    const baca = await t.payload.findByID({ collection: 'sku', id: sku.id })
    expect(baca.barcode).toMatch(/^\d{13}$/)
    expect(cekDigitEan13(baca.barcode!)).toBe(true)
  })

  it('warna ikut membentuk kode SKU', async () => {
    const sku = await t.buat('sku', { motif: motif.id, jenisBatik: tulis.id, ukuran: '2x1', warna: 'Soga' })
    expect(sku.kode).toBe('PARANG-TULIS-2X1-SOGA')
  })

  it('Tarif Upah tidak terlihat oleh Pengawas', async () => {
    await t.buat('tarif-upah', { tahap: canting.id, tarif: 15000 }, admin)
    await expect(
      t.payload.find({ collection: 'tarif-upah', user: { ...pengawas, collection: 'users' }, overrideAccess: false }),
    ).rejects.toThrow()
  })
})
