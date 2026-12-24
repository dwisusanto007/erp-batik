import type { Payload } from 'payload'

const idDari = (x: any) => (typeof x === 'object' && x ? x.id : x)

// Rekap Upah Borongan per Pengrajin untuk rentang tanggal (format YYYY-MM-DD, waktu Jakarta).
export async function rekapUpah(payload: Payload, dari: string, sampai: string) {
  const daftar = await payload.find({
    collection: 'hasil-kerja',
    where: {
      and: [
        { tanggal: { greater_than_equal: `${dari}T00:00:00+07:00` } },
        { tanggal: { less_than_equal: `${sampai}T23:59:59+07:00` } },
      ],
    },
    pagination: false,
    depth: 1,
  })
  const per = new Map<any, { pengrajin: any; nama: string; total: number; rincian: Map<string, { tahap: string; jumlah: number; upah: number }> }>()
  for (const h of daftar.docs as any[]) {
    const id = idDari(h.pengrajin)
    const p = per.get(id) ?? { pengrajin: id, nama: h.pengrajin?.nama, total: 0, rincian: new Map() }
    const tahap = h.tahap?.nama ?? String(idDari(h.tahap))
    const r = p.rincian.get(tahap) ?? { tahap, jumlah: 0, upah: 0 }
    r.jumlah += h.jumlah
    r.upah += h.upah ?? 0
    p.rincian.set(tahap, r)
    p.total += h.upah ?? 0
    per.set(id, p)
  }
  return [...per.values()].map((p) => ({ ...p, rincian: [...p.rincian.values()] }))
}
