import type { Payload } from 'payload'

import { stokProdukJadi } from './produkJadi'

const STATUS = ['menunggu-bahan', 'siap', 'berjalan', 'selesai'] as const

const produksi = async (payload: Payload) => {
  const status: Record<string, number> = {}
  for (const s of STATUS) status[s] = (await payload.count({ collection: 'wo', where: { status: { equals: s } } })).totalDocs
  const menunggu = await payload.find({ collection: 'wo', where: { status: { equals: 'menunggu-bahan' } }, pagination: false, depth: 0 })
  return {
    status,
    menungguBahan: menunggu.docs.map((w) => ({ nomor: w.nomor, kekurangan: (w.kekuranganBahan ?? []).length })),
  }
}

const stokBahan = async (payload: Payload) => {
  const lot = await payload.find({ collection: 'lot', where: { sisa: { greater_than: 0 } }, pagination: false, depth: 1 })
  const per = new Map<any, { nama: string; satuan: string; saldo: number }>()
  for (const l of lot.docs as any[]) {
    const p = per.get(l.bahan.id) ?? { nama: l.bahan.nama, satuan: l.bahan.satuanPakai, saldo: 0 }
    p.saldo += l.sisa
    per.set(l.bahan.id, p)
  }
  return [...per.values()]
}

// QC 30 hari terakhir.
const qc = async (payload: Payload) => {
  const dari = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString()
  const daftar = await payload.find({ collection: 'qc', where: { tanggal: { greater_than_equal: dari } }, pagination: false, depth: 0 })
  const jumlah = (k: 'lulus' | 'rework' | 'afkir' | 'gradeB') => daftar.docs.reduce((a, d) => a + (d[k] ?? 0), 0)
  return { lulus: jumlah('lulus'), rework: jumlah('rework'), afkir: jumlah('afkir'), gradeB: jumlah('gradeB') }
}

// Bagian dashboard per peran.
const BAGIAN: Record<string, string[]> = {
  pemilik: ['produksi', 'stokBahan', 'qc', 'produkJadi'],
  admin: ['produksi', 'stokBahan', 'qc', 'produkJadi'],
  pengawas: ['produksi'],
  gudang: ['stokBahan', 'produkJadi'],
  qc: ['qc', 'produkJadi'],
}

export async function ringkasanDashboard(payload: Payload, role: string) {
  const sumber: Record<string, () => Promise<unknown>> = {
    produksi: () => produksi(payload),
    stokBahan: () => stokBahan(payload),
    qc: () => qc(payload),
    produkJadi: () => stokProdukJadi(payload),
  }
  const hasil: Record<string, unknown> = {}
  for (const b of BAGIAN[role] ?? []) hasil[b] = await sumber[b]()
  return hasil
}
