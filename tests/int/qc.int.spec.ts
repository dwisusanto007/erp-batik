import { describe, it, beforeAll, expect } from 'vitest'

import { bangun } from './helper'

let t: Awaited<ReturnType<typeof bangun>>
let admin: any, pengawas: any, gudang: any, petugasQc: any
let canting: any, warna: any, lorod: any, sku: any, ani: any

const wo = async (jumlah = 10, mulai = true) => {
  const w = await t.buat('wo', { sku: sku.id, jumlah })
  if (mulai) await t.buat('hasil-kerja', { wo: w.id, tahap: canting.id, pengrajin: ani.id, jumlah }, admin)
  return w
}
const periksa = (data: any, user = petugasQc) => t.buat('qc', data, user)
const baca = (id: number) => t.payload.findByID({ collection: 'wo', id }) as Promise<any>

describe('Quality Control', () => {
  beforeAll(async () => {
    t = await bangun()
    await t.pengguna('pemilik')
    admin = await t.pengguna('admin')
    pengawas = await t.pengguna('pengawas')
    gudang = await t.pengguna('gudang')
    petugasQc = await t.pengguna('qc')
    canting = await t.buat('tahap', { nama: 'Canting' })
    warna = await t.buat('tahap', { nama: 'Pewarnaan' })
    lorod = await t.buat('tahap', { nama: 'Pelorodan' })
    const tulis = await t.buat('jenis-batik', { nama: 'Tulis', rute: [{ tahap: canting.id }, { tahap: warna.id }] })
    const motif = await t.buat('motif', { nama: 'Mega' })
    const kain = await t.buat('bahan-baku', { nama: 'Kain Q', satuanPakai: 'm', satuanBeli: 'm', faktorKonversi: 1 })
    sku = await t.buat('sku', { motif: motif.id, jenisBatik: tulis.id, ukuran: '2x1', resep: [{ bahan: kain.id, jumlah: 1 }] })
    await t.buat('lot', { bahan: kain.id, jumlahBeli: 1000, hargaPerSatuanBeli: 1000, tanggal: '2026-01-01' })
    ani = await t.buat('pengrajin', { nama: 'Ani' })
    await t.buat('tarif-upah', { tahap: canting.id, tarif: 1000 })
  })

  it('mencatat lulus, rework, dan afkir, lalu menjumlahkannya di WO', async () => {
    const w = await wo(10)
    await periksa({ wo: w.id, lulus: 6, rework: 2, tahapRework: warna.id, afkir: 1, gradeB: 1 })
    const b = await baca(w.id)
    expect(b).toMatchObject({ lulus: 6, rework: 2, afkir: 1, gradeB: 1, status: 'berjalan' })
  })

  it('WO selesai saat semua unit lulus atau afkir, dihitung di bulan QC terakhir', async () => {
    const w = await wo(10)
    await periksa({ wo: w.id, lulus: 6, rework: 3, tahapRework: warna.id, afkir: 1, tanggal: '2026-01-31T05:00:00Z' })
    expect((await baca(w.id)).status).toBe('berjalan')
    await periksa({ wo: w.id, lulus: 2, afkir: 1, tanggal: '2026-02-03T05:00:00Z' })
    const b = await baca(w.id)
    expect(b.status).toBe('selesai')
    expect(b.bulanSelesai).toBe('2026-02')
    expect(b.lulus).toBe(8)
  })

  it('ditolak: melebihi jumlah WO, rework tanpa tahap tujuan, tahap di luar rute, grade B melebihi afkir', async () => {
    const w = await wo(10)
    await expect(periksa({ wo: w.id, lulus: 11 })).rejects.toThrow(/jumlah/i)
    await expect(periksa({ wo: w.id, lulus: 5, rework: 1 })).rejects.toThrow(/tahap/i)
    await expect(periksa({ wo: w.id, lulus: 5, rework: 1, tahapRework: lorod.id })).rejects.toThrow(/rute/i)
    await expect(periksa({ wo: w.id, lulus: 5, afkir: 1, gradeB: 2 })).rejects.toThrow(/grade b/i)
  })

  it('WO yang belum berjalan tidak bisa di-QC', async () => {
    const w = await wo(10, false)
    await expect(periksa({ wo: w.id, lulus: 1 })).rejects.toThrow(/berjalan/i)
  })

  it('hanya petugas QC yang menginput, Gudang tidak melihat', async () => {
    const w = await wo(10)
    await expect(periksa({ wo: w.id, lulus: 1 }, pengawas)).rejects.toThrow()
    await expect(periksa({ wo: w.id, lulus: 1 }, admin)).rejects.toThrow()
    await expect(t.payload.find({ collection: 'qc', user: { ...pengawas, collection: 'users' }, overrideAccess: false })).resolves.toBeDefined()
    await expect(t.payload.find({ collection: 'qc', user: { ...gudang, collection: 'users' }, overrideAccess: false })).rejects.toThrow()
  })
})
