import { APIError } from 'payload'
import type { Payload, PayloadRequest } from 'payload'

export const bulatkan = (x: number, desimal = 3) => Math.round(x * 10 ** desimal) / 10 ** desimal

type Opsi = {
  payload: Payload
  req?: PayloadRequest
  bahan: number | string
  jumlah: number
  wo?: number | string
  lotId?: number | string
  alasan?: string
}

// Ambil bahan dari Lot tertua lebih dulu (FIFO), atau dari Lot yang dipilih.
// Setiap pengambilan dicatat sebagai Pergerakan Stok. Mengembalikan total biaya.
export async function ambilFifo({ payload, req, bahan, jumlah, wo, lotId, alasan }: Opsi) {
  const daftar = lotId
    ? [await payload.findByID({ collection: 'lot', id: lotId, req, depth: 0 })]
    : (
        await payload.find({
          collection: 'lot',
          where: { bahan: { equals: bahan }, sisa: { greater_than: 0 } },
          sort: ['tanggal', 'id'],
          pagination: false,
          depth: 0,
          req,
        })
      ).docs

  const tersedia = bulatkan(daftar.reduce((a, l) => a + (l.sisa ?? 0), 0))
  if (tersedia < jumlah) {
    throw new APIError(`Stok bahan tidak cukup: butuh ${jumlah}, tersedia ${tersedia}.`, 400)
  }

  let sisaButuh = jumlah
  let biaya = 0
  const potongan: { lot: number | string; jumlah: number; harga: number }[] = []
  for (const l of daftar) {
    if (sisaButuh <= 0) break
    const ambil = bulatkan(Math.min(sisaButuh, l.sisa ?? 0))
    if (ambil <= 0) continue
    await payload.create({
      collection: 'pergerakan-stok',
      data: { lot: l.id, jenis: 'pemakaian', jumlah: -ambil, wo, alasan: alasan ?? 'Pemakaian produksi' } as any,
      req,
    })
    const harga = l.hargaPerSatuanPakai ?? 0
    biaya += ambil * harga
    potongan.push({ lot: l.id, jumlah: ambil, harga })
    sisaButuh = bulatkan(sisaButuh - ambil)
  }
  return { biaya, potongan }
}
