import { describe, it, beforeAll, expect } from 'vitest'

import { bangun } from './helper'

let t: Awaited<ReturnType<typeof bangun>>
let admin: any, pengawas: any, gudang: any
let sku: any, kain: any, malam: any
let n = 0

const wo = (jumlah: number, user?: any) => t.buat('wo', { sku: sku.id, jumlah }, user)
const terima = (bahan: any, jumlahBeli: number, harga = 1000) =>
  t.buat('lot', { bahan: bahan.id, jumlahBeli, hargaPerSatuanBeli: harga, tanggal: '2026-01-01' })
const baca = (id: number) => t.payload.findByID({ collection: 'wo', id }) as Promise<any>

describe('Work Order', () => {
  beforeAll(async () => {
    t = await bangun()
    await t.pengguna('pemilik')
    admin = await t.pengguna('admin')
    pengawas = await t.pengguna('pengawas')
    gudang = await t.pengguna('gudang')
    const canting = await t.buat('tahap', { nama: 'Canting' })
    const tulis = await t.buat('jenis-batik', { nama: 'Tulis', rute: [{ tahap: canting.id }] })
    const motif = await t.buat('motif', { nama: 'Sekar Jagad' })
    kain = await t.buat('bahan-baku', { nama: 'Kain WO', satuanPakai: 'm', satuanBeli: 'm', faktorKonversi: 1 })
    malam = await t.buat('bahan-baku', { nama: 'Malam WO', satuanPakai: 'kg', satuanBeli: 'kg', faktorKonversi: 1 })
    sku = await t.buat('sku', {
      motif: motif.id,
      jenisBatik: tulis.id,
      ukuran: '2x1',
      resep: [
        { bahan: kain.id, jumlah: 2.5 },
        { bahan: malam.id, jumlah: 0.2 },
      ],
    })
  })

  it('nomor WO otomatis berurutan per bulan', async () => {
    const a = await wo(1)
    const b = await wo(1)
    expect(a.nomor).toMatch(/^WO-\d{6}-\d{4}$/)
    const urut = (x: any) => Number(x.nomor.slice(-4))
    expect(urut(b)).toBe(urut(a) + 1)
  })

  it('stok kurang: status menunggu bahan dan daftar kekurangan', async () => {
    const k = await t.buat('bahan-baku', { nama: 'Kain Kurang', satuanPakai: 'm', satuanBeli: 'm', faktorKonversi: 1 })
    const m = await t.buat('bahan-baku', { nama: 'Malam Kurang', satuanPakai: 'kg', satuanBeli: 'kg', faktorKonversi: 1 })
    const s = await t.buat('sku', { motif: sku.motif, jenisBatik: sku.jenisBatik, ukuran: '9x9', resep: [{ bahan: k.id, jumlah: 2 }, { bahan: m.id, jumlah: 1 }] })
    await t.buat('lot', { bahan: k.id, jumlahBeli: 10, hargaPerSatuanBeli: 1, tanggal: '2026-01-01' })
    const w = await t.buat('wo', { sku: s.id, jumlah: 10 })
    expect(w.status).toBe('menunggu-bahan')
    expect(w.kekuranganBahan.map((x: any) => [x.bahan.id ?? x.bahan, x.kurang]).sort()).toEqual(
      [[k.id, 10], [m.id, 10]].sort(),
    )
  })

  it('status otomatis menjadi siap setelah bahan diterima', async () => {
    const k = await t.buat('bahan-baku', { nama: 'Kain Tunggu', satuanPakai: 'm', satuanBeli: 'm', faktorKonversi: 1 })
    const s = await t.buat('sku', { motif: sku.motif, jenisBatik: sku.jenisBatik, ukuran: '8x8', resep: [{ bahan: k.id, jumlah: 1 }] })
    const w = await t.buat('wo', { sku: s.id, jumlah: 5 })
    expect(w.status).toBe('menunggu-bahan')
    await t.buat('lot', { bahan: k.id, jumlahBeli: 5, hargaPerSatuanBeli: 1, tanggal: '2026-01-01' })
    const sesudah = await baca(w.id)
    expect(sesudah.status).toBe('siap')
    expect(sesudah.kekuranganBahan).toHaveLength(0)
  })

  it('pemakaian bahan memakai FIFO, mencatat biaya, dan menolak bila stok kurang', async () => {
    await terima(kain, 100, 2000)
    await terima(malam, 10, 5000)
    const w = await wo(10)
    expect(w.status).toBe('siap')
    const p = await t.buat('pemakaian-bahan', { wo: w.id, bahan: kain.id, jumlah: 25 }, admin)
    expect(p.biaya).toBe(25 * 2000)
    const g = await t.buat('pemakaian-bahan', { wo: w.id, bahan: kain.id, jumlah: 1 }, gudang)
    expect(g.biaya).toBeUndefined()
    await expect(t.buat('pemakaian-bahan', { wo: w.id, bahan: kain.id, jumlah: 99999 }, gudang)).rejects.toThrow(/stok/i)
  })

  it('selisih resep standar dan pemakaian aktual ditampilkan', async () => {
    const w = await wo(4)
    await t.buat('pemakaian-bahan', { wo: w.id, bahan: kain.id, jumlah: 11 }, gudang)
    const b = await baca(w.id)
    const baris = b.bomVsAktual.find((x: any) => x.nama === 'Kain WO')
    expect(baris).toMatchObject({ standar: 10, aktual: 11, selisih: 1 })
  })

  it('Admin boleh membuat WO, Pengawas tidak', async () => {
    await expect(wo(1, admin)).resolves.toBeDefined()
    await expect(wo(1, pengawas)).rejects.toThrow()
  })
})
