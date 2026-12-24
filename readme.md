# ERP Batik

ERP produksi batik. Istilah ada di [GLOSSARY.md](GLOSSARY.md), keputusan di [docs/keputusan-desain.md](docs/keputusan-desain.md) dan [docs/adr](docs/adr).

Stack: Payload CMS 3 (Next.js) dan PostgreSQL. Panel admin, login, peran, dan CRUD dihasilkan dari definisi koleksi di `src/collections`.

## Jalankan lokal

```
cp .env.example .env     # isi PAYLOAD_SECRET
npm install
npm run db               # PostgreSQL di port 5433 (container erp-db)
npm run dev              # http://localhost:3000, pengguna pertama otomatis Pemilik
npm test                 # tiap file tes memakai database erp_t_* sendiri
```

Endpoint tambahan: `/api/rekap-upah`, `/api/stok-produk-jadi`, `/api/barcode/:id`.

## Skema database

Dev memakai push otomatis. Setiap perubahan koleksi harus disertai migrasi untuk produksi:

```
npm run payload migrate:create nama-perubahan
```

## Deploy ke server

Butuh Docker dan Docker Compose di server.

```
cp .env.example .env     # isi PAYLOAD_SECRET dan POSTGRES_PASSWORD
docker compose --profile app up -d --build
```

Migrasi dijalankan otomatis saat container app start. Data ada di volume `pgdata`. Pasang reverse proxy dengan HTTPS di depan port 3000.
