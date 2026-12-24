import { hanya } from '@/access'
import { master } from './master'

const nama = { name: 'nama', label: 'Nama', type: 'text', required: true, unique: true } as const

export const Tahap = master('tahap', 'Tahap', [nama])

export const Motif = master('motif', 'Motif', [nama])

export const JenisBatik = master('jenis-batik', 'Jenis Batik', [
  nama,
  {
    name: 'rute',
    label: 'Rute Tahapan',
    type: 'array',
    minRows: 1,
    required: true,
    fields: [{ name: 'tahap', label: 'Tahap', type: 'relationship', relationTo: 'tahap', required: true }],
  },
])

export const BahanBaku = master('bahan-baku', 'Bahan Baku', [
  nama,
  { name: 'satuanPakai', label: 'Satuan pakai', type: 'text', required: true },
  { name: 'satuanBeli', label: 'Satuan beli', type: 'text', required: true },
  {
    name: 'faktorKonversi',
    label: 'Isi satuan beli (dalam satuan pakai)',
    type: 'number',
    required: true,
    defaultValue: 1,
    min: 0.001,
  },
])

export const Pengrajin = master('pengrajin', 'Pengrajin', [
  nama,
  {
    name: 'jenis',
    label: 'Jenis',
    type: 'select',
    defaultValue: 'karyawan',
    options: [
      { label: 'Karyawan', value: 'karyawan' },
      { label: 'Pihak luar', value: 'luar' },
    ],
  },
])

// Tarif hanya terlihat oleh Pemilik dan Admin.
export const TarifUpah = master(
  'tarif-upah',
  'Tarif Upah',
  [
    { name: 'tahap', label: 'Tahap', type: 'relationship', relationTo: 'tahap', required: true },
    {
      name: 'jenisBatik',
      label: 'Jenis Batik (kosong = semua)',
      type: 'relationship',
      relationTo: 'jenis-batik',
    },
    { name: 'tarif', label: 'Tarif per satuan (Rp)', type: 'number', required: true, min: 0 },
  ],
  { useAsTitle: 'tarif', read: hanya('pemilik', 'admin') },
)
