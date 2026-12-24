import { describe, it, beforeAll, expect } from 'vitest'

import { unitPenanggung } from '@/lib/aturanReject'
import { hitungHpp } from '@/lib/hpp'
import { bangun } from './helper'

let t: Awaited<ReturnType<typeof bangun>>
let pemilik: any, admin: any, pengawas: any, petugasQc: any
let canting: any, sku: any, kain: any, ani: any

const baca = (id: number) => t.payload.findByID({ collection: 'wo', id }) as Promise<any>

// Membuat WO yang selesai pada tanggal tertentu: kain 2 m per unit @1000, upah 1000 per unit.
async function woSelesai(jumlah: number, afkir: number, gradeB: number, tanggal: string) {
  const w = await t.buat('wo', { sku: sku.id, jumlah })
  await t.buat('pemakaian-bahan', { wo: w.id, bahan: kain.id, jumlah: jumlah * 2 }, admin)
  await t.buat('hasil-kerja', { wo: w.id, tahap: canting.id, pengrajin: ani.id, jumlah, tanggal }, admin)
  await t.buat('qc', { wo: w.id, lulus: jumlah - afkir, afkir, gradeB, tanggal }, petugasQc)
  return w
}

describe('HPP dan tutup bulan', () => {
  beforeAll(async () => {
    t = await bangun()
    pemilik = await t.pengguna('pemilik')
    admin = await t.pengguna('admin')
    pengawas = await t.pengguna('pengawas')
    petugasQc = await t.pengguna('qc')
    canting = await t.buat('tahap', { nama: 'Canting' })
    const tulis = await t.buat('jenis-batik', { nama: 'Tulis', rute: [{ tahap: canting.id }] })
    const motif = await t.buat('motif', { nama: 'Sido' })
    kain = await t.buat('bahan-baku', { nama: 'Kain H', satuanPakai: 'm', satuanBeli: 'm', faktorKonversi: 1 })
    sku = await t.buat('sku', { motif: motif.id, jenisBatik: tulis.id, ukuran: '2x1', resep: [{ bahan: kain.id, jumlah: 2 }] })
    await t.buat('lot', { bahan: kain.id, jumlahBeli: 10000, hargaPerSatuanBeli: 1000, tanggal: '2026-01-01' })
    ani = await t.buat('pengrajin', { nama: 'Ani' })
    await t.buat('tarif-upah', { tahap: canting.id, tarif: 1000 })
  })

  it('aturan reject sementara: unit yang menanggung biaya = lulus + grade B', () => {
    expect(unitPenanggung({ lulus: 8, gradeB: 1 })).toBe(9)
  })

  it('HPP sementara = (bahan + upah) / unit yang jadi', async () => {
    const w = await woSelesai(10, 2, 1, '2026-05-10T05:00:00Z')
    const h = await hitungHpp(t.payload, await baca(w.id))
    expect(h).toMatchObject({ bahan: 20000, upah: 10000, unit: 9, hppSementara: 3333.33, status: 'sementara' })
    expect(h.biayaAfkir).toBe(Math.round(30000 * 1 / 10 * 100) / 100)
  })

  it('tutup bulan membagi overhead rata per unit lalu menghasilkan HPP final', async () => {
    const w1 = await woSelesai(10, 2, 1, '2026-06-10T05:00:00Z') // 9 unit
    const w2 = await woSelesai(11, 0, 0, '2026-06-20T05:00:00Z') // 11 unit
    const lain = await woSelesai(5, 0, 0, '2026-07-02T05:00:00Z') // bulan lain
    await t.buat('overhead', { bulan: '2026-06', jenis: 'Listrik', jumlah: 1200 }, admin)
    await t.buat('overhead', { bulan: '2026-06', jenis: 'Air', jumlah: 800 }, admin)

    const tutup = await t.buat('tutup-bulan', { bulan: '2026-06' }, pemilik)
    expect(tutup.ringkasan).toMatchObject({ totalOverhead: 2000, totalUnit: 20, overheadPerUnit: 100, jumlahWo: 2 })

    const a = await baca(w1.id)
    expect(a.overheadAlokasi).toBe(900)
    expect(a.hppFinal).toBe(3433.33)
    expect((await baca(w2.id)).overheadAlokasi).toBe(1100)
    expect((await baca(lain.id)).hppFinal).toBeFalsy()
    expect((await hitungHpp(t.payload, a)).status).toBe('final')
  })

  it('bulan yang ditutup terkunci untuk hasil kerja, stok, QC, dan overhead', async () => {
    const w = await t.buat('wo', { sku: sku.id, jumlah: 3 })
    await expect(
      t.buat('hasil-kerja', { wo: w.id, tahap: canting.id, pengrajin: ani.id, jumlah: 1, tanggal: '2026-06-15T05:00:00Z' }, admin),
    ).rejects.toThrow(/terkunci/i)
    await expect(t.buat('overhead', { bulan: '2026-06', jenis: 'Sewa', jumlah: 1 }, admin)).rejects.toThrow(/terkunci/i)
    const lot = (await t.payload.find({ collection: 'lot', limit: 1 })).docs[0]
    await expect(
      t.buat('pergerakan-stok', { lot: lot.id, jenis: 'koreksi', jumlah: -1, tanggal: '2026-06-15T05:00:00Z', alasan: 'x' }, await t.pengguna('gudang')),
    ).rejects.toThrow(/terkunci/i)
  })

  it('hanya Pemilik yang menutup dan membuka kunci, pembukaan wajib beralasan, HPP final dihitung ulang', async () => {
    await expect(t.buat('tutup-bulan', { bulan: '2026-08' }, admin)).rejects.toThrow()
    const sebelum = await t.payload.find({ collection: 'tutup-bulan', where: { bulan: { equals: '2026-06' } } })
    const id = sebelum.docs[0].id
    const sbg = { user: { ...pemilik, collection: 'users' }, overrideAccess: false }
    await expect(t.payload.update({ collection: 'tutup-bulan', id, data: { status: 'dibuka' }, ...sbg })).rejects.toThrow(/alasan/i)
    await t.payload.update({ collection: 'tutup-bulan', id, data: { status: 'dibuka', alasanBuka: 'salah input upah' }, ...sbg })
    const terbuka = (await t.payload.find({ collection: 'wo', where: { bulanSelesai: { equals: '2026-06' } } })).docs as any[]
    expect(terbuka.every((x) => !x.hppFinal)).toBe(true)
    await t.payload.update({ collection: 'tutup-bulan', id, data: { status: 'tutup' }, ...sbg })
    expect(((await t.payload.find({ collection: 'wo', where: { bulanSelesai: { equals: '2026-06' } } })).docs as any[]).every((x) => x.hppFinal > 0)).toBe(true)
  })

  it('overhead tidak bisa dialokasikan bila tidak ada unit yang jadi', async () => {
    await t.buat('overhead', { bulan: '2026-09', jenis: 'Listrik', jumlah: 500 }, admin)
    await expect(t.buat('tutup-bulan', { bulan: '2026-09' }, pemilik)).rejects.toThrow(/unit/i)
  })

  it('overhead hanya terlihat oleh Pemilik dan Admin', async () => {
    await expect(t.payload.find({ collection: 'overhead', user: { ...pengawas, collection: 'users' }, overrideAccess: false })).rejects.toThrow()
  })
})
