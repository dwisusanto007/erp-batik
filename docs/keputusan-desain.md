# Keputusan Desain ERP Batik

Hasil sesi grilling. Status: DRAFT, belum ada kode.

## Sudah diputuskan

- Usaha: produsen sampai retail. Satu usaha (single-tenant), 3-10 pengguna. Dibangun dari nol.
- MVP: Master Data, Inventory bahan baku, Production Planning dan Control, Pengrajin, QC, Costing/HPP, Finished Goods, User Management, Dashboard dasar. Purchasing, Sales, Finance dan Reporting menyusul.
- Penerimaan bahan di MVP dicatat manual sebagai penyesuaian stok sampai Purchasing ada.
- WO = satu batch, progres dilacak per tahap dengan qty. Barcode/SKU dibuat di Gudang Produk Jadi.
- Rute tahapan produksi dikonfigurasi per jenis batik di Master Data.
- Pengrajin: upah borongan per tahap, direkap mingguan. Tanpa penggajian penuh.
- QC mencatat lulus / rework / reject. QC memilih tahap tujuan rework. Biaya rework tetap di WO yang sama. Reject bisa dijual sebagai grade B.
- Bahan kurang: WO berstatus "menunggu bahan", tampilkan daftar kekurangan.
- Peran: Pemilik, Admin, Pengawas, Gudang, QC (peran sendiri).
- UI bahasa Indonesia, Rupiah, tanggal dd/mm/yyyy.
- Stack: TypeScript full-stack (Next.js), PostgreSQL, mobile-first, satu aplikasi tunggal.
- Pengembangan lokal dengan git lokal. PostgreSQL via Docker Compose (Colima). Belum ada server, remote GitHub menyusul.
- HPP: bahan per lot (harga per pembelian, FIFO otomatis, bisa pilih lot manual), upah dari hasil kerja per tahap, overhead dari biaya riil. HPP dihitung riil per WO.
- Overhead riil diinput admin per bulan per jenis biaya. HPP berstatus sementara (bahan + upah) sampai tutup bulan, lalu final. Overhead dibagi rata ke semua item produksi.
- SKU = motif + jenis batik + ukuran (warna cenderung ikut SKU). BOM sebagai estimasi, pemakaian aktual dicatat per WO, selisih ditampilkan.

- Overhead bulanan dibagi rata per unit (lulus + grade B) dari semua WO yang lolos QC di bulan itu. WO dihitung di bulan selesai. Pembagi dibuat sebagai satu aturan yang mudah diganti.
- Presisi: uang dan biaya 2 desimal di database, dibulatkan hanya saat tampil. Jumlah bahan 3 desimal. Unit beli dan unit pakai boleh beda dengan faktor konversi di Master Data.
- Stok = pergerakan stok yang tidak bisa diedit atau dihapus (siapa, kapan, alasan). Koreksi lewat entri pembalik. Saldo = jumlah pergerakan.
- Tutup bulan mengunci WO selesai, upah dan pergerakan stok bulan itu. Hanya Pemilik yang bisa membuka kunci, dengan catatan alasan.
- Tarif upah di-snapshot saat hasil kerja dicatat.
- Aturan biaya reject dibangun sebagai modul terpisah dengan aturan bawaan, ditandai "menunggu konfirmasi client".
- Urutan bangun (irisan vertikal, tiap irisan dengan TDD): 1 kerangka + login + peran; 2 Master Data; 3 Inventory (lot, FIFO); 4 WO + progres tahap; 5 hasil kerja + rekap upah; 6 QC; 7 HPP, overhead, tutup bulan; 8 gudang produk jadi + barcode; 9 dashboard.

- Hak akses (L = lihat, U = ubah/input): Pemilik lihat semua, hanya Pemilik yang tutup bulan dan buka kunci. Admin: master data, stok, WO, upah, input overhead. Pengawas: input progres tahap dan hasil kerja, tanpa harga/HPP/upah. Gudang: stok bahan dan produk jadi. QC: input QC. Dashboard dibatasi per peran. Pengrajin tidak punya akun, hasil kerjanya diinput pengawas.
- Tidak ada penghapusan permanen, hanya arsip.
- WO dihitung di bulan saat unit terakhirnya lolos QC (termasuk hasil Rework). Disepakati internal, dicatat untuk diubah jika client meminta.
- Tarif Upah dipakai per catatan Hasil Kerja (tarif saat dicatat), jadi satu WO bisa memuat tarif berbeda antar catatan. Menunggu konfirmasi client (lihat bagian Terbuka).

## Keputusan saat implementasi MVP

Diputuskan sendiri saat membangun, untuk ditinjau di code review.

- Kerangka: Payload CMS (lihat ADR 0003). Input data memakai panel admin Payload, belum ada layar mobile khusus.
- Aksi dimodelkan sebagai pembuatan catatan: Pemakaian Bahan, Hasil Kerja, QC, dan Tutup Bulan dijalankan dengan membuat catatan baru, tanpa tombol khusus.
- Pengguna hanya dikelola Pemilik.
- Gudang boleh memasukkan harga saat mencatat Lot tetapi tidak bisa melihatnya lagi. Harga, tarif, upah, overhead, dan HPP hanya terlihat oleh Pemilik dan Admin.
- Hasil Kerja dan QC tidak bisa diedit. Koreksi Hasil Kerja lewat catatan berjumlah negatif oleh Admin atau Pemilik. QC belum punya mekanisme koreksi.
- WO selesai bila jumlah lulus + afkir sama dengan jumlah WO. Unit rework diperiksa lagi lewat catatan QC berikutnya.
- Afkir sudah termasuk Grade B. Unit yang menanggung biaya = lulus + Grade B (aturan sementara, `src/lib/aturanReject.ts`).
- Tahap pertama baru bisa dimulai bila bahan cukup (status siap). Hasil Kerja pertama mengubah status menjadi berjalan.
- Kunci periode berlaku untuk Hasil Kerja, Pergerakan Stok bahan, QC, dan Overhead menurut tanggal catatan. Gudang Produk Jadi tidak dikunci.
- Menutup bulan lagi setelah dibuka otomatis menghitung ulang HPP final.
- Barcode SKU memakai EAN-13 dengan awalan 200 (pemakaian internal), gambar PNG lewat `/api/barcode/:id`.
- Rekap Upah berupa endpoint JSON `/api/rekap-upah?dari=&sampai=` untuk Pemilik dan Admin, belum ada layar.
- Basis data dev berjalan di port 5433 karena PostgreSQL native di Mac ini memakai 5432.

## Batasan yang diketahui

- Stok tidak dicadangkan antar WO. Dua WO bisa sama-sama berstatus siap untuk bahan yang sama.
- Tidak ada perlindungan balapan data saat dua orang mengambil Lot yang sama secara bersamaan.
- Rework belum menghitung jumlah per tahap, hanya QC yang membatasi total.
- Dashboard berupa tabel sederhana.
- Tidak ada pengiriman email, jadi fitur lupa kata sandi belum berfungsi.
- Tidak ada Purchasing, Sales, Finance, dan Reporting (di luar MVP).
- Linting belum dipasang (konfigurasi bawaan templat rusak dan dihapus).
- `docker compose` rusak di Mac ini (symlink ke Docker Desktop yang sudah dihapus), jadi dev memakai `npm run db`. File compose dipakai untuk server.

## Terbuka (menunggu client)

- **Biaya reject dan rework dalam HPP.** Usulan sementara: total biaya WO dibagi rata ke unit yang jadi (lulus + grade B), biaya afkir ditanggung unit yang jadi, laporan menampilkan "biaya akibat reject/rework" sebagai informasi. Perlu konfirmasi client. Aturan ini harus mudah diganti.
- **Tarif Upah berubah di tengah WO.** Usulan sementara: tarif saat Hasil Kerja dicatat dipakai per catatan, tanpa mengubah catatan lama. Tanyakan ke client apakah satu WO harus memakai satu tarif dari awal sampai akhir.
- **Bulan perhitungan WO.** Dipakai sementara: bulan saat unit terakhir lolos QC. Ubah bila client meminta dasar lain, misalnya tanggal WO dibuat atau tanggal selesai Tahap terakhir.
