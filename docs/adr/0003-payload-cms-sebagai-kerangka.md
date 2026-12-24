# Payload CMS sebagai kerangka aplikasi

Aplikasi dibangun di atas Payload CMS 3 (Next.js + PostgreSQL). Koleksi, login, peran, akses per field, panel admin, dan REST API dihasilkan dari definisi deklaratif, sehingga kode yang ditulis hanya aturan bisnis (FIFO, HPP, tutup bulan). Dipilih untuk meminimalkan kode tulisan tangan pada ERP yang sebagian besar berisi CRUD. Konsekuensinya, antarmuka input mengikuti panel admin Payload, bukan layar yang dirancang khusus untuk HP, dan keluar dari Payload berarti menulis ulang lapisan data dan akses.
