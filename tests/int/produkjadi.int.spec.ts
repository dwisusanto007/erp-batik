import { describe, it, beforeAll, expect } from 'vitest'

import { buatBarcodePng } from '@/lib/barcode'
import { stokProdukJadi } from '@/lib/produkJadi'
import { bangun } from './helper'

let t: Awaited<ReturnType<typeof bangun>>
let admin: any, gudang: any, pengawas: any, petugasQc: any
let sku: any

const stok = async () => (await stokProdukJadi(t.payload)).find((x: any) => x.sku === sku.id)

describe('Gudang Produk Jadi', () => {
  beforeAll(async () => {
    t = await bangun()
    await t.pengguna('pemilik')
    admin = await t.pengguna('admin')
    gudang = await t.pengguna('gudang')
    pengawas = await t.pengguna('pengawas')
    petugasQc = await t.pengguna('qc')
    const canting = await t.buat('tahap', { nama: 'Canting' })
    const tulis = await t.buat('jenis-batik', { nama: 'Tulis', rute: [{ tahap: canting.id }] })
    const motif = await t.buat('motif', { nama: 'Ceplok' })
    const kain = await t.buat('bahan-baku', { nama: 'Kain P', satuanPakai: 'm', satuanBeli: 'm', faktorKonversi: 1 })
    sku = await t.buat('sku', { motif: motif.id, jenisBatik: tulis.id, ukuran: '2x1', resep: [{ bahan: kain.id, jumlah: 1 }] })
    await t.buat('lot', { bahan: kain.id, jumlahBeli: 1000, hargaPerSatuanBeli: 1000, tanggal: '2026-01-01' })
    const ani = await t.buat('pengrajin', { nama: 'Ani' })
    await t.buat('tarif-upah', { tahap: canting.id, tarif: 1000 })
    const w = await t.buat('wo', { sku: sku.id, jumlah: 10 })
    await t.buat('pemakaian-bahan', { wo: w.id, bahan: kain.id, jumlah: 10 }, admin)
    await t.buat('hasil-kerja', { wo: w.id, tahap: canting.id, pengrajin: ani.id, jumlah: 10 }, admin)
    await t.buat('qc', { wo: w.id, lulus: 7, afkir: 3, gradeB: 2 }, petugasQc)
  })

  it('unit lulus QC masuk sebagai grade A dan Grade B masuk sebagai grade B', async () => {
    expect(await stok()).toMatchObject({ kode: sku.kode, gradeA: 7, gradeB: 2 })
  })

  it('Gudang bisa mengeluarkan stok dan koreksi, tetapi tidak boleh membuat saldo negatif', async () => {
    await t.buat('produk-jadi', { sku: sku.id, grade: 'A', jenis: 'keluar', jumlah: -3, alasan: 'dijual' }, gudang)
    expect((await stok())!.gradeA).toBe(4)
    await expect(t.buat('produk-jadi', { sku: sku.id, grade: 'A', jenis: 'keluar', jumlah: -5 }, gudang)).rejects.toThrow(/saldo/i)
  })

  it('pencatatan hasil QC tidak bisa dibuat manual, dan catatan tidak bisa diedit', async () => {
    await expect(t.buat('produk-jadi', { sku: sku.id, grade: 'A', jenis: 'hasil-qc', jumlah: 50 }, gudang)).rejects.toThrow()
    const g = (await t.payload.find({ collection: 'produk-jadi', limit: 1 })).docs[0]
    await expect(
      t.payload.update({ collection: 'produk-jadi', id: g.id, data: { jumlah: 99 }, user: { ...gudang, collection: 'users' }, overrideAccess: false }),
    ).rejects.toThrow()
  })

  it('Pengawas tidak melihat gudang produk jadi, QC boleh melihat', async () => {
    await expect(t.payload.find({ collection: 'produk-jadi', user: { ...pengawas, collection: 'users' }, overrideAccess: false })).rejects.toThrow()
    await expect(t.payload.find({ collection: 'produk-jadi', user: { ...petugasQc, collection: 'users' }, overrideAccess: false })).resolves.toBeDefined()
  })

  it('gambar barcode EAN-13 berupa PNG', async () => {
    const png = await buatBarcodePng((await t.payload.findByID({ collection: 'sku', id: sku.id })).barcode!)
    expect([...png.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47])
  })
})
