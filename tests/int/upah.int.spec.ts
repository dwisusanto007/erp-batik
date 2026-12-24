import { describe, it, beforeAll, expect } from 'vitest'

import { rekapUpah } from '@/lib/upah'
import { bangun } from './helper'

let t: Awaited<ReturnType<typeof bangun>>
let admin: any, pengawas: any, qc: any
let canting: any, warna: any, tulis: any, cap: any, sku: any, ani: any, budi: any, bahan: any

const kerja = (data: any, user?: any) => t.buat('hasil-kerja', data, user)
const wo = async (jumlah = 10, s = sku) => t.buat('wo', { sku: s.id, jumlah })

describe('Hasil kerja dan upah', () => {
  beforeAll(async () => {
    t = await bangun()
    await t.pengguna('pemilik')
    admin = await t.pengguna('admin')
    pengawas = await t.pengguna('pengawas')
    qc = await t.pengguna('qc')
    canting = await t.buat('tahap', { nama: 'Canting' })
    warna = await t.buat('tahap', { nama: 'Pewarnaan' })
    const lorod = await t.buat('tahap', { nama: 'Pelorodan' })
    tulis = await t.buat('jenis-batik', { nama: 'Tulis', rute: [{ tahap: canting.id }, { tahap: warna.id }] })
    cap = await t.buat('jenis-batik', { nama: 'Cap', rute: [{ tahap: warna.id }] })
    const motif = await t.buat('motif', { nama: 'Kawung' })
    bahan = await t.buat('bahan-baku', { nama: 'Kain U', satuanPakai: 'm', satuanBeli: 'm', faktorKonversi: 1 })
    sku = await t.buat('sku', { motif: motif.id, jenisBatik: tulis.id, ukuran: '2x1', resep: [{ bahan: bahan.id, jumlah: 1 }] })
    await t.buat('lot', { bahan: bahan.id, jumlahBeli: 1000, hargaPerSatuanBeli: 1000, tanggal: '2026-01-01' })
    ani = await t.buat('pengrajin', { nama: 'Ani' })
    budi = await t.buat('pengrajin', { nama: 'Budi' })
    await t.buat('tarif-upah', { tahap: canting.id, tarif: 15000 })
    await t.buat('tarif-upah', { tahap: warna.id, tarif: 8000 })
    await t.buat('tarif-upah', { tahap: warna.id, jenisBatik: cap.id, tarif: 5000 })
    void lorod
  })

  it('upah = jumlah x tarif, dan WO menjadi berjalan', async () => {
    const w = await wo(10)
    const h = await kerja({ wo: w.id, tahap: canting.id, pengrajin: ani.id, jumlah: 4 }, admin)
    expect(h.tarif).toBe(15000)
    expect(h.upah).toBe(60000)
    expect((await t.payload.findByID({ collection: 'wo', id: w.id })).status).toBe('berjalan')
  })

  it('tarif khusus Jenis Batik didahulukan atas tarif umum', async () => {
    const motif2 = await t.buat('motif', { nama: 'Parang C' })
    const skuCap = await t.buat('sku', { motif: motif2.id, jenisBatik: cap.id, ukuran: '2x1', resep: [{ bahan: bahan.id, jumlah: 1 }] })
    const w = await wo(5, skuCap)
    const h = await kerja({ wo: w.id, tahap: warna.id, pengrajin: ani.id, jumlah: 2 }, admin)
    expect(h.tarif).toBe(5000)
  })

  it('tarif lama tidak berubah saat tarif diganti (snapshot)', async () => {
    const w = await wo(10)
    const h = await kerja({ wo: w.id, tahap: canting.id, pengrajin: budi.id, jumlah: 1 }, admin)
    const tarif = (await t.payload.find({ collection: 'tarif-upah', where: { tahap: { equals: canting.id } } })).docs[0]
    await t.payload.update({ collection: 'tarif-upah', id: tarif.id, data: { tarif: 99999 } })
    const lama: any = await t.payload.findByID({ collection: 'hasil-kerja', id: h.id })
    expect(lama.tarif).toBe(15000)
    await t.payload.update({ collection: 'tarif-upah', id: tarif.id, data: { tarif: 15000 } })
  })

  it('ditolak: WO menunggu bahan, tahap di luar rute, tarif belum ada', async () => {
    const k = await t.buat('bahan-baku', { nama: 'Kain kosong', satuanPakai: 'm', satuanBeli: 'm', faktorKonversi: 1 })
    const s2 = await t.buat('sku', { motif: sku.motif, jenisBatik: tulis.id, ukuran: '5x5', resep: [{ bahan: k.id, jumlah: 1 }] })
    const menunggu = await wo(3, s2)
    await expect(kerja({ wo: menunggu.id, tahap: canting.id, pengrajin: ani.id, jumlah: 1 }, admin)).rejects.toThrow(/bahan/i)
    const w = await wo(5)
    const lorod = (await t.payload.find({ collection: 'tahap', where: { nama: { equals: 'Pelorodan' } } })).docs[0]
    await expect(kerja({ wo: w.id, tahap: lorod.id, pengrajin: ani.id, jumlah: 1 }, admin)).rejects.toThrow(/rute/i)
    const tahapBaru = await t.buat('tahap', { nama: 'Tanpa tarif' })
    const jb = await t.buat('jenis-batik', { nama: 'Tes tarif', rute: [{ tahap: tahapBaru.id }] })
    const s3 = await t.buat('sku', { motif: sku.motif, jenisBatik: jb.id, ukuran: '1x1', resep: [{ bahan: bahan.id, jumlah: 1 }] })
    const w3 = await wo(2, s3)
    await expect(kerja({ wo: w3.id, tahap: tahapBaru.id, pengrajin: ani.id, jumlah: 1 }, admin)).rejects.toThrow(/tarif/i)
  })

  it('Pengawas input hasil kerja tanpa melihat tarif dan upah, QC tidak boleh input', async () => {
    const w = await wo(10)
    const h = await kerja({ wo: w.id, tahap: canting.id, pengrajin: ani.id, jumlah: 2 }, pengawas)
    expect(h.upah).toBeUndefined()
    expect(h.tarif).toBeUndefined()
    await expect(kerja({ wo: w.id, tahap: canting.id, pengrajin: ani.id, jumlah: 2 }, qc)).rejects.toThrow()
  })

  it('koreksi bernilai negatif hanya oleh Admin atau Pemilik', async () => {
    const w = await wo(10)
    await kerja({ wo: w.id, tahap: canting.id, pengrajin: ani.id, jumlah: 3 }, admin)
    await expect(kerja({ wo: w.id, tahap: canting.id, pengrajin: ani.id, jumlah: -1 }, pengawas)).rejects.toThrow()
    const k: any = await kerja({ wo: w.id, tahap: canting.id, pengrajin: ani.id, jumlah: -1 }, admin)
    expect(k.upah).toBe(-15000)
  })

  it('rekap upah per Pengrajin dalam rentang tanggal', async () => {
    const w = await wo(20)
    await kerja({ wo: w.id, tahap: canting.id, pengrajin: ani.id, jumlah: 2, tanggal: '2026-03-02T05:00:00Z' }, admin)
    await kerja({ wo: w.id, tahap: warna.id, pengrajin: ani.id, jumlah: 3, tanggal: '2026-03-03T05:00:00Z' }, admin)
    await kerja({ wo: w.id, tahap: canting.id, pengrajin: budi.id, jumlah: 1, tanggal: '2026-03-04T05:00:00Z' }, admin)
    await kerja({ wo: w.id, tahap: canting.id, pengrajin: budi.id, jumlah: 9, tanggal: '2026-04-20T05:00:00Z' }, admin)
    const r = await rekapUpah(t.payload, '2026-03-01', '2026-03-07')
    const per = Object.fromEntries(r.map((x) => [x.nama, x.total]))
    expect(per).toEqual({ Ani: 2 * 15000 + 3 * 8000, Budi: 15000 })
  })
})
