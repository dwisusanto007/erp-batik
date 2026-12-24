// MENUNGGU KONFIRMASI CLIENT (lihat docs/keputusan-desain.md, bagian Terbuka).
// Aturan sementara: seluruh biaya WO dibagi rata ke unit yang jadi (lulus + Grade B).
// Biaya unit afkir ikut ditanggung unit yang jadi. Mengganti aturan ini cukup mengubah fungsi di bawah.
export const unitPenanggung = (wo: { lulus?: number | null; gradeB?: number | null }) => (wo.lulus ?? 0) + (wo.gradeB ?? 0)
