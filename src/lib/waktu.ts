// Bulan berjalan (YYYY-MM) menurut waktu Jakarta.
export const bulanDari = (tanggal: Date | string = new Date()) =>
  new Date(tanggal).toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' }).slice(0, 7)
