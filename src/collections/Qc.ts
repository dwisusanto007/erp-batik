import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'

import { hanya, tidakBoleh } from '@/access'
import { pastikanBulanTerbuka } from '@/lib/periode'
import { bulanDari } from '@/lib/waktu'

const idDari = (x: any) => (typeof x === 'object' && x ? x.id : x)
const jumlah = (daftar: any[], k: string) => daftar.reduce((a, d) => a + (d[k] ?? 0), 0)

// Satu pemeriksaan QC atas sebagian atau seluruh unit sebuah WO. Tidak bisa diedit.
// Afkir sudah termasuk Grade B. Unit Rework akan diperiksa lagi lewat catatan QC berikutnya.
export const Qc: CollectionConfig = {
  slug: 'qc',
  labels: { singular: 'Pemeriksaan QC', plural: 'Pemeriksaan QC' },
  admin: { group: 'Produksi', defaultColumns: ['tanggal', 'wo', 'lulus', 'rework', 'afkir'] },
  access: {
    read: hanya('pemilik', 'admin', 'pengawas', 'qc'),
    create: hanya('qc'),
    update: tidakBoleh,
    delete: tidakBoleh,
  },
  hooks: {
    beforeChange: [
      async ({ data, req }) => {
        const { payload } = req
        await pastikanBulanTerbuka(payload, req, data.tanggal)
        const [lulus, rework, afkir, gradeB] = [data.lulus ?? 0, data.rework ?? 0, data.afkir ?? 0, data.gradeB ?? 0]
        if ([lulus, rework, afkir, gradeB].some((x) => x < 0)) throw new APIError('Jumlah tidak boleh negatif.', 400)
        if (lulus + rework + afkir === 0) throw new APIError('Isi minimal satu jumlah.', 400)
        if (gradeB > afkir) throw new APIError('Grade B tidak boleh melebihi jumlah afkir.', 400)

        const wo = await payload.findByID({ collection: 'wo', id: data.wo, req, depth: 0 })
        if (wo.status !== 'berjalan') throw new APIError('QC hanya untuk WO yang berstatus berjalan.', 400)

        const sebelumnya = (await payload.find({ collection: 'qc', where: { wo: { equals: wo.id } }, pagination: false, depth: 0, req })).docs
        const sisaPeriksa = wo.jumlah - jumlah(sebelumnya, 'lulus') - jumlah(sebelumnya, 'afkir')
        if (lulus + rework + afkir > sisaPeriksa) {
          throw new APIError(`Melebihi jumlah yang belum selesai diperiksa (${sisaPeriksa}).`, 400)
        }

        if (rework > 0) {
          if (!data.tahapRework) throw new APIError('Pilih tahap tujuan rework.', 400)
          const sku = await payload.findByID({ collection: 'sku', id: idDari(wo.sku), req, depth: 0 })
          const jenis = await payload.findByID({ collection: 'jenis-batik', id: idDari(sku.jenisBatik), req, depth: 0 })
          if (!(jenis.rute ?? []).some((r: any) => idDari(r.tahap) === data.tahapRework)) {
            throw new APIError('Tahap rework tidak ada dalam rute Jenis Batik WO ini.', 400)
          }
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation !== 'create') return
        const { payload } = req
        const wo = await payload.findByID({ collection: 'wo', id: idDari(doc.wo), req, depth: 0 })
        const semua = (await payload.find({ collection: 'qc', where: { wo: { equals: wo.id } }, pagination: false, depth: 0, req })).docs
        const total = {
          lulus: jumlah(semua, 'lulus'),
          rework: jumlah(semua, 'rework'),
          afkir: jumlah(semua, 'afkir'),
          gradeB: jumlah(semua, 'gradeB'),
        }
        const selesai = total.lulus + total.afkir >= wo.jumlah
        await payload.update({
          collection: 'wo',
          id: wo.id,
          data: {
            ...total,
            ...(selesai ? { status: 'selesai', tanggalSelesai: doc.tanggal, bulanSelesai: bulanDari(doc.tanggal) } : {}),
          },
          req,
        })
        // Unit yang lolos masuk Gudang Produk Jadi: lulus sebagai grade A, Grade B sebagai grade B.
        const masuk = [['A', doc.lulus], ['B', doc.gradeB]] as const
        for (const [grade, jumlahMasuk] of masuk) {
          if (!jumlahMasuk) continue
          await payload.create({
            collection: 'produk-jadi',
            data: { sku: idDari(wo.sku), grade, jenis: 'hasil-qc', jumlah: jumlahMasuk, wo: wo.id, tanggal: doc.tanggal },
            req,
          })
        }
      },
    ],
  },
  fields: [
    { name: 'wo', label: 'WO', type: 'relationship', relationTo: 'wo', required: true },
    { name: 'lulus', label: 'Lulus', type: 'number', defaultValue: 0, min: 0 },
    { name: 'rework', label: 'Rework', type: 'number', defaultValue: 0, min: 0 },
    { name: 'tahapRework', label: 'Tahap tujuan rework', type: 'relationship', relationTo: 'tahap' },
    { name: 'afkir', label: 'Afkir (termasuk Grade B)', type: 'number', defaultValue: 0, min: 0 },
    { name: 'gradeB', label: 'Dari afkir, layak jual Grade B', type: 'number', defaultValue: 0, min: 0 },
    { name: 'tanggal', label: 'Tanggal', type: 'date', required: true, defaultValue: () => new Date().toISOString() },
    { name: 'catatan', label: 'Catatan', type: 'text' },
  ],
}
