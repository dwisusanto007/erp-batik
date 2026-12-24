import type { Payload } from 'payload'

const idDari = (x: any) => (typeof x === 'object' && x ? x.id : x)

// Stok produk jadi per SKU = jumlah seluruh catatan, dipisah per grade.
export async function stokProdukJadi(payload: Payload) {
  const [gerak, skus] = await Promise.all([
    payload.find({ collection: 'produk-jadi', pagination: false, depth: 0 }),
    payload.find({ collection: 'sku', pagination: false, depth: 0 }),
  ])
  const per = new Map<any, { sku: any; kode: string; barcode?: string | null; gradeA: number; gradeB: number }>()
  for (const s of skus.docs) per.set(s.id, { sku: s.id, kode: s.kode ?? '', barcode: s.barcode, gradeA: 0, gradeB: 0 })
  for (const g of gerak.docs as any[]) {
    const p = per.get(idDari(g.sku))
    if (p) p[g.grade === 'A' ? 'gradeA' : 'gradeB'] += g.jumlah
  }
  return [...per.values()].filter((p) => p.gradeA !== 0 || p.gradeB !== 0)
}
