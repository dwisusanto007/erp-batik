import { APIError } from 'payload'
import type { Payload, PayloadRequest } from 'payload'

import { bulanDari } from './waktu'

// Data pada bulan yang sudah ditutup tidak boleh ditambah atau diubah.
export async function pastikanBulanTerbuka(payload: Payload, req: PayloadRequest, tanggalAtauBulan?: string | Date) {
  const bulan = typeof tanggalAtauBulan === 'string' && /^\d{4}-\d{2}$/.test(tanggalAtauBulan) ? tanggalAtauBulan : bulanDari(tanggalAtauBulan)
  const { totalDocs } = await payload.count({
    collection: 'tutup-bulan',
    where: { bulan: { equals: bulan }, status: { equals: 'tutup' } },
    req,
  })
  if (totalDocs > 0) throw new APIError(`Bulan ${bulan} sudah ditutup dan terkunci.`, 400)
}
