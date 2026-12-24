import { describe, it, beforeAll, expect } from 'vitest'

import { ringkasanDashboard } from '@/lib/dashboard'
import { bangun } from './helper'

let t: Awaited<ReturnType<typeof bangun>>

describe('Dashboard', () => {
  beforeAll(async () => {
    t = await bangun()
    await t.pengguna('pemilik')
    const admin = await t.pengguna('admin')
    const petugasQc = await t.pengguna('qc')
    const canting = await t.buat('tahap', { nama: 'Canting' })
    const tulis = await t.buat('jenis-batik', { nama: 'Tulis', rute: [{ tahap: canting.id }] })
    const motif = await t.buat('motif', { nama: 'Lereng' })
    const kain = await t.buat('bahan-baku', { nama: 'Kain D', satuanPakai: 'm', satuanBeli: 'm', faktorKonversi: 1 })
    const sku = await t.buat('sku', { motif: motif.id, jenisBatik: tulis.id, ukuran: '2x1', resep: [{ bahan: kain.id, jumlah: 1 }] })
    await t.buat('lot', { bahan: kain.id, jumlahBeli: 20, hargaPerSatuanBeli: 1000, tanggal: '2026-01-01' })
    const ani = await t.buat('pengrajin', { nama: 'Ani' })
    await t.buat('tarif-upah', { tahap: canting.id, tarif: 1000 })
    const w = await t.buat('wo', { sku: sku.id, jumlah: 10 })
    await t.buat('hasil-kerja', { wo: w.id, tahap: canting.id, pengrajin: ani.id, jumlah: 10 }, admin)
    await t.buat('qc', { wo: w.id, lulus: 6, rework: 4, tahapRework: canting.id }, petugasQc)
    await t.buat('wo', { sku: sku.id, jumlah: 100 }) // menunggu bahan
  })

  it('Pemilik dan Admin melihat semua bagian', async () => {
    for (const r of ['pemilik', 'admin']) {
      expect(Object.keys(await ringkasanDashboard(t.payload, r)).sort()).toEqual(['produkJadi', 'produksi', 'qc', 'stokBahan'])
    }
  })

  it('setiap peran hanya melihat bagiannya', async () => {
    expect(Object.keys(await ringkasanDashboard(t.payload, 'pengawas'))).toEqual(['produksi'])
    expect(Object.keys(await ringkasanDashboard(t.payload, 'gudang')).sort()).toEqual(['produkJadi', 'stokBahan'])
    expect(Object.keys(await ringkasanDashboard(t.payload, 'qc')).sort()).toEqual(['produkJadi', 'qc'])
  })

  it('angkanya sesuai data', async () => {
    const d: any = await ringkasanDashboard(t.payload, 'pemilik')
    expect(d.produksi.status).toMatchObject({ berjalan: 1, 'menunggu-bahan': 1 })
    expect(d.produksi.menungguBahan).toHaveLength(1)
    expect(d.stokBahan).toEqual([{ nama: 'Kain D', satuan: 'm', saldo: 20 }])
    expect(d.qc).toMatchObject({ lulus: 6, rework: 4, afkir: 0 })
    expect(d.produkJadi[0]).toMatchObject({ gradeA: 6, gradeB: 0 })
  })
})
