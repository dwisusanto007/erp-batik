# ERP Batik

Sistem produksi untuk satu usaha batik, dari pesanan sampai produk jadi siap jual. Istilah di bawah dipakai sama persis dalam percakapan, dokumen, dan kode.

## Language

### Produk

**Jenis Batik**:
Cara membuat batik, misalnya tulis, cap, atau printing. Menentukan Rute Tahapan.
_Avoid_: Tipe batik, kategori

**Motif**:
Gambar atau pola pada kain batik.
_Avoid_: Corak, desain

**SKU**:
Satu varian produk jadi yang dijual, terbentuk dari Motif, Jenis Batik, dan ukuran. Warna ikut membentuk SKU bila stok dan harganya berbeda per warna.
_Avoid_: Kode barang, item

**Resep Bahan (BOM)**:
Takaran standar bahan baku per satuan produk. Dipakai untuk estimasi dan perencanaan, bukan untuk menghitung HPP.
_Avoid_: Formula, komposisi

### Produksi

**Work Order (WO)**:
Perintah kerja untuk membuat satu batch produk dengan jumlah tertentu.
_Avoid_: SPK, order produksi, job

**Batch**:
Sekelompok unit yang dikerjakan bersama dalam satu WO.
_Avoid_: Lot (Lot hanya untuk bahan baku)

**Rute Tahapan**:
Urutan Tahap yang harus dilalui sebuah WO, ditentukan oleh Jenis Batik.
_Avoid_: Alur, routing

**Tahap**:
Satu langkah dalam Rute Tahapan, misalnya canting, pewarnaan, pelorodan, finishing.
_Avoid_: Proses, step

**Menunggu Bahan**:
Status WO ketika stok bahan baku belum cukup untuk memulai Tahap pertama.
_Avoid_: Pending, tertahan

**Pengrajin**:
Orang yang mengerjakan sebuah Tahap, karyawan atau pihak luar. Tidak punya akun di sistem.
_Avoid_: Pekerja, buruh, karyawan produksi

**Hasil Kerja**:
Catatan jumlah yang diselesaikan Pengrajin pada satu Tahap dalam satu WO, diinput Pengawas.
_Avoid_: Output, setoran

### Kualitas

**QC**:
Pemeriksaan kualitas batik setelah finishing, menghasilkan jumlah Lulus, Rework, dan Afkir.
_Avoid_: Inspeksi, pengecekan

**Lulus**:
Unit yang memenuhi standar dan masuk ke Gudang Produk Jadi.
_Avoid_: Pass, OK

**Rework**:
Unit yang dikembalikan ke Tahap tertentu untuk diperbaiki. Tahap tujuan dipilih oleh QC.
_Avoid_: Perbaikan, retur produksi

**Afkir**:
Unit yang tidak bisa diperbaiki dan tidak lulus.
_Avoid_: Reject, cacat, gagal

**Grade B**:
Unit Afkir yang masih layak dijual dengan kualitas lebih rendah.
_Avoid_: Seconds, barang cacat jual

### Persediaan

**Bahan Baku**:
Kain, malam, pewarna, dan bahan lain yang dipakai produksi.
_Avoid_: Material, bahan mentah

**Lot**:
Satu penerimaan Bahan Baku dengan harga beli sendiri. Pemakaian dan sisa stok dilacak per Lot.
_Avoid_: Batch (Batch hanya untuk produksi), partai

**Pergerakan Stok**:
Catatan permanen satu perubahan stok: siapa, kapan, berapa, dan alasannya. Tidak diedit atau dihapus, koreksi lewat entri pembalik.
_Avoid_: Mutasi, transaksi stok, adjustment

**Gudang Produk Jadi**:
Persediaan unit Lulus dan Grade B, tercatat per SKU dan dilengkapi barcode.
_Avoid_: Stok jadi, finished goods

### Biaya

**HPP**:
Harga pokok per unit produk jadi pada satu WO: biaya bahan, upah, dan overhead dibagi jumlah unit yang jadi.
_Avoid_: Cost, modal, biaya produksi

**HPP Sementara**:
HPP selama bulan berjalan, hanya berisi bahan dan upah.
_Avoid_: HPP awal, estimasi HPP

**HPP Final**:
HPP setelah Tutup Bulan, ditambah bagian overhead.
_Avoid_: HPP akhir

**Upah Borongan**:
Bayaran Pengrajin per jumlah hasil pada satu Tahap, menurut Tarif Upah yang berlaku saat Hasil Kerja dicatat.
_Avoid_: Gaji, upah harian

**Tarif Upah**:
Besaran Upah Borongan per satuan untuk satu Tahap dan jenis pekerjaan.
_Avoid_: Rate

**Rekap Upah**:
Ringkasan Upah Borongan per Pengrajin untuk satu periode, mingguan.
_Avoid_: Slip gaji, payroll

**Overhead**:
Biaya tidak langsung bulanan seperti listrik, air, sewa, dan penyusutan alat, diinput sebagai biaya riil.
_Avoid_: Biaya tetap, biaya umum

**Tutup Bulan**:
Penutupan satu bulan yang membagikan Overhead ke unit yang lolos QC di bulan itu, menjadikan HPP Final, dan mengunci data bulan tersebut. Sebuah WO dihitung di bulan saat unit terakhirnya lolos QC.
_Avoid_: Closing, rekonsiliasi

**Kunci Periode**:
Keadaan bulan yang sudah ditutup, tidak bisa diubah kecuali dibuka Pemilik dengan alasan tertulis.
_Avoid_: Lock, freeze

### Peran

**Pemilik**:
Pengguna yang melihat semuanya, menutup bulan, dan membuka Kunci Periode.

**Admin**:
Pengguna yang mengelola data master, stok, WO, upah, dan input Overhead.

**Pengawas**:
Pengguna di lantai produksi yang menginput progres Tahap dan Hasil Kerja, tanpa melihat harga, upah, atau HPP.
_Avoid_: Mandor, supervisor

**Gudang**:
Pengguna yang mengelola stok Bahan Baku dan Gudang Produk Jadi.
_Avoid_: Staf gudang

**Petugas QC**:
Pengguna yang menginput hasil QC.
_Avoid_: Inspektor
