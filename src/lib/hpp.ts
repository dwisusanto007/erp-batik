import type { Payload, PayloadRequest } from 'payload'

import { unitPenanggung } from './aturanReject'
import { bulatkan } from './stok'

const jumlah = (daftar: any[], k: string) => daftar.reduce((a, d) => a + (d[k] ?? 0), 0)

// HPP satu WO. Sementara = (bahan + upah) / unit. Final = ditambah bagian overhead saat Tutup Bulan.
export async function hitungHpp(payload: Payload, wo: any, req?: PayloadRequest) {
  const [gerak, kerja] = await Promise.all([
    payload.find({
      collection: 'pergerakan-stok',
      where: { wo: { equals: wo.id }, jenis: { equals: 'pemakaian' } },
      pagination: false,
      depth: 0,
      req,
    }),
    payload.find({ collection: 'hasil-kerja', where: { wo: { equals: wo.id } }, pagination: false, depth: 0, req }),
  ])
  const bahan = bulatkan(-jumlah(gerak.docs, 'nilai'), 2)
  const upah = bulatkan(jumlah(kerja.docs, 'upah'), 2)
  const unit = unitPenanggung(wo)
  const biaya = bahan + upah
  const afkirTanpaGradeB = Math.max((wo.afkir ?? 0) - (wo.gradeB ?? 0), 0)
  return {
    bahan,
    upah,
    unit,
    hppSementara: unit > 0 ? bulatkan(biaya / unit, 2) : null,
    overheadAlokasi: wo.overheadAlokasi ?? 0,
    hppFinal: wo.hppFinal ?? null,
    // Informasi saja: biaya yang "hilang" pada unit afkir yang tidak layak jual.
    biayaAfkir: wo.jumlah > 0 ? bulatkan((biaya * afkirTanpaGradeB) / wo.jumlah, 2) : 0,
    status: wo.hppFinal != null ? 'final' : 'sementara',
  }
}
