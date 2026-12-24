import type { Payload, PayloadRequest } from 'payload'

import { bulatkan } from './stok'

const idDari = (x: any) => (typeof x === 'object' && x ? x.id : x)

// Daftar bahan yang kurang untuk membuat `jumlah` unit SKU, menurut Resep Bahan.
export async function hitungKekurangan(payload: Payload, req: PayloadRequest | undefined, skuId: any, jumlah: number) {
  const sku = await payload.findByID({ collection: 'sku', id: skuId, req, depth: 0 })
  const hasil: { bahan: number | string; kurang: number }[] = []
  for (const r of sku.resep ?? []) {
    const bahan = idDari(r.bahan)
    const butuh = bulatkan(r.jumlah * jumlah)
    const lot = await payload.find({
      collection: 'lot',
      where: { bahan: { equals: bahan }, sisa: { greater_than: 0 } },
      pagination: false,
      depth: 0,
      req,
    })
    const ada = bulatkan(lot.docs.reduce((a, l) => a + (l.sisa ?? 0), 0))
    if (ada < butuh) hasil.push({ bahan, kurang: bulatkan(butuh - ada) })
  }
  return hasil
}

// Dipanggil saat bahan diterima: WO yang menunggu bahan dievaluasi ulang.
export async function segarkanMenungguBahan(payload: Payload, req?: PayloadRequest) {
  const daftar = await payload.find({
    collection: 'wo',
    where: { status: { equals: 'menunggu-bahan' } },
    pagination: false,
    depth: 0,
    req,
  })
  for (const w of daftar.docs) {
    await payload.update({ collection: 'wo', id: w.id, data: {}, req })
  }
}
