import { describe, it, beforeAll, expect } from 'vitest'

import { ambilFifo } from '@/lib/stok'
import { bangun } from './helper'

let t: Awaited<ReturnType<typeof bangun>>
let pemilik: any, admin: any, gudang: any, pengawas: any, qc: any
let n = 0

const bahanBaru = (extra = {}) =>
  t.buat('bahan-baku', { nama: `Bahan ${Date.now()}-${n++}`, satuanPakai: 'm', satuanBeli: 'rol', faktorKonversi: 1, ...extra })
const lot = (bahan: any, jumlahBeli: number, harga: number, tanggal: string, user?: any) =>
  t.buat('lot', { bahan: bahan.id, jumlahBeli, hargaPerSatuanBeli: harga, tanggal }, user)
const sisa = async (id: number) => (await t.payload.findByID({ collection: 'lot', id })).sisa
const jumlahGerak = async (id: number) =>
  (await t.payload.find({ collection: 'pergerakan-stok', where: { lot: { equals: id } }, limit: 100, pagination: false })).docs.reduce(
    (a: number, d: any) => a + d.jumlah,
    0,
  )

describe('Inventory', () => {
  beforeAll(async () => {
    t = await bangun()
    pemilik = await t.pengguna('pemilik')
    admin = await t.pengguna('admin')
    gudang = await t.pengguna('gudang')
    pengawas = await t.pengguna('pengawas')
    qc = await t.pengguna('qc')
  })

  it('penerimaan Lot mengonversi satuan beli ke satuan pakai dan mencatat pergerakan', async () => {
    const kain = await bahanBaru({ faktorKonversi: 50 })
    const l = await lot(kain, 2, 1_000_000, '2026-01-01')
    expect(l.jumlah).toBe(100)
    expect(l.hargaPerSatuanPakai).toBe(20_000)
    expect(await sisa(l.id)).toBe(100)
    expect(await jumlahGerak(l.id)).toBe(100)
  })

  it('pemakaian mengambil Lot tertua lebih dulu (FIFO) dan menghitung biaya per Lot', async () => {
    const malam = await bahanBaru()
    const a = await lot(malam, 10, 100, '2026-01-01')
    const b = await lot(malam, 10, 200, '2026-02-01')
    const hasil = await ambilFifo({ payload: t.payload, bahan: malam.id, jumlah: 15 })
    expect(hasil.biaya).toBe(10 * 100 + 5 * 200)
    expect(await sisa(a.id)).toBe(0)
    expect(await sisa(b.id)).toBe(5)
    expect(await jumlahGerak(a.id)).toBe(await sisa(a.id))
    expect(await jumlahGerak(b.id)).toBe(await sisa(b.id))
  })

  it('Admin bisa memilih Lot tertentu secara manual', async () => {
    const pewarna = await bahanBaru()
    await lot(pewarna, 10, 100, '2026-01-01')
    const baru = await lot(pewarna, 10, 300, '2026-03-01')
    const hasil = await ambilFifo({ payload: t.payload, bahan: pewarna.id, jumlah: 4, lotId: baru.id })
    expect(hasil.biaya).toBe(1200)
    expect(await sisa(baru.id)).toBe(6)
  })

  it('pemakaian melebihi stok ditolak dan tidak mengubah apa pun', async () => {
    const x = await bahanBaru()
    const l = await lot(x, 5, 100, '2026-01-01')
    await expect(ambilFifo({ payload: t.payload, bahan: x.id, jumlah: 9 })).rejects.toThrow(/stok/i)
    expect(await sisa(l.id)).toBe(5)
  })

  it('Pergerakan Stok tidak bisa diedit atau dihapus', async () => {
    const x = await bahanBaru()
    const l = await lot(x, 5, 100, '2026-01-01')
    const g = (await t.payload.find({ collection: 'pergerakan-stok', where: { lot: { equals: l.id } } })).docs[0]
    const sebagai = { user: { ...pemilik, collection: 'users' }, overrideAccess: false }
    await expect(t.payload.update({ collection: 'pergerakan-stok', id: g.id, data: { jumlah: 999 }, ...sebagai })).rejects.toThrow()
    await expect(t.payload.delete({ collection: 'pergerakan-stok', id: g.id, ...sebagai })).rejects.toThrow()
  })

  it('koreksi stok lewat entri baru, tidak boleh membuat saldo Lot negatif', async () => {
    const x = await bahanBaru()
    const l = await lot(x, 5, 100, '2026-01-01')
    await t.buat('pergerakan-stok', { lot: l.id, jenis: 'koreksi', jumlah: -2, alasan: 'rusak' }, gudang)
    expect(await sisa(l.id)).toBe(3)
    await expect(t.buat('pergerakan-stok', { lot: l.id, jenis: 'koreksi', jumlah: -9, alasan: 'salah' }, gudang)).rejects.toThrow()
    expect(await sisa(l.id)).toBe(3)
  })

  it('akses: Gudang input stok, Pengawas tidak, QC tidak melihat stok', async () => {
    const x = await bahanBaru()
    await expect(lot(x, 5, 100, '2026-01-01', gudang)).resolves.toBeDefined()
    await expect(lot(x, 5, 100, '2026-01-01', pengawas)).rejects.toThrow()
    await expect(
      t.payload.find({ collection: 'lot', user: { ...qc, collection: 'users' }, overrideAccess: false }),
    ).rejects.toThrow()
    await expect(
      t.payload.find({ collection: 'lot', user: { ...pengawas, collection: 'users' }, overrideAccess: false }),
    ).resolves.toBeDefined()
  })

  it('harga Lot tidak terlihat oleh Gudang dan Pengawas', async () => {
    const x = await bahanBaru()
    const l = await lot(x, 5, 100, '2026-01-01', admin)
    for (const u of [gudang, pengawas]) {
      const baca: any = await t.payload.findByID({ collection: 'lot', id: l.id, user: { ...u, collection: 'users' }, overrideAccess: false })
      expect(baca.hargaPerSatuanPakai).toBeUndefined()
    }
    const baca: any = await t.payload.findByID({ collection: 'lot', id: l.id, user: { ...admin, collection: 'users' }, overrideAccess: false })
    expect(baca.hargaPerSatuanPakai).toBe(100)
  })
})
