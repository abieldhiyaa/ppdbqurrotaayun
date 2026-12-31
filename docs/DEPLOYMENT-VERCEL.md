# Panduan Hosting 1 Repo di Vercel

Proyek ini sudah dirapikan menjadi **1 repository utuh** yang siap di-push ke GitHub dan langsung di-deploy ke **Vercel**:

```text
Vercel — Frontend (React + Vite)
   │  (memanggil /api/v1 di domain yang sama)
   ▼
Vercel — Backend (Express.js Serverless di api/index.js → sot_backend/backend/src/app.js)
   │
   ├──► MySQL Cloud (mis. TiDB Cloud / Aiven / Railway MySQL)
   └──► Cloudinary — Penyimpanan dokumen permanen (Akta, KK, Pas Foto)
```

> Folder `sot_backend/backend` tetap menyimpan ke disk lokal (`uploads/`) saat dijalankan di laptop tanpa mengisi `CLOUDINARY_*`. Saat berjalan di Vercel, upload otomatis diarahkan ke **Cloudinary**.

---

## Langkah 1 — Siapkan Database MySQL Cloud
1. Buat database MySQL gratis/berbayar di salah satu penyedia berikut:
   - **TiDB Cloud Serverless** (gratis, MySQL-compatible, butuh `DB_SSL=true`)
   - **Aiven for MySQL** (gratis tier terbatas, butuh `DB_SSL=true`)
   - **Railway MySQL**
2. Catat kredensial koneksi: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, dan `DB_NAME`.
3. Import skema tabel & data awal ke database tersebut menggunakan klien MySQL (DBeaver / TablePlus / MySQL Workbench / CLI):
   - Jalankan [demoData.sql](../sot_backend/database/demoData.sql) untuk membuat seluruh tabel beserta data awal.
   - Jika memakai database lama yang belum memiliki kolom landing/contact terbaru, jalankan juga migrasi [20261231_prioritas2_landing_contact.sql](../sot_backend/database/migrations/20261231_prioritas2_landing_contact.sql).

---

## Langkah 2 — Siapkan Cloudinary (Penyimpanan Dokumen)
1. Daftar / login ke [Cloudinary](https://cloudinary.com).
2. Di **Dashboard**, salin 3 nilai berikut:
   - `Cloud Name`
   - `API Key`
   - `API Secret`

---

## Langkah 3 — Push 1 Repo ke GitHub
1. Pastikan file `.env` dan `sot_backend/backend/.env` tidak ikut ter-stage (sudah diabaikan oleh `.gitignore`).
2. Commit dan push semua perubahan dari folder utama proyek:
   ```powershell
   git status
   git add .
   git commit -m "chore: rapikan struktur 1 repo siap deploy Vercel"
   git push origin main
   ```

---

## Langkah 4 — Deploy ke Vercel
1. Login ke [Vercel](https://vercel.com) → **Add New...** → **Project** → import repository GitHub utama.
2. Konfigurasi build otomatis dibaca dari [vercel.json](../vercel.json):
   - **Root Directory:** `./`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Buka **Environment Variables** di Vercel lalu tambahkan:

   | Nama Variable | Nilai | Keterangan |
   |---|---|---|
   | `NODE_ENV` | `production` | Wajib |
   | `CORS_ORIGIN` | `https://<domain-vercel-anda>.vercel.app` | Sesuaikan setelah domain live |
   | `DB_HOST` | `...` | Host MySQL Cloud |
   | `DB_PORT` | `3306` / `4000` / sesuai provider | Port MySQL Cloud |
   | `DB_USER` | `...` | User database |
   | `DB_PASSWORD` | `...` | Password database |
   | `DB_NAME` | `ppdb_qurrota_ayun` / sesuai provider | Nama database |
   | `DB_SSL` | `true` | Wajib untuk TiDB Cloud / Aiven |
   | `DB_SSL_REJECT_UNAUTHORIZED` | `true` | Set `false` hanya jika provider memakai sertifikat self-signed |
   | `JWT_SECRET` | *(string acak minimal 32 karakter)* | Wajib minimal 32 karakter di production |
   | `JWT_EXPIRES_IN` | `1d` | Opsional |
   | `CLOUDINARY_CLOUD_NAME` | `...` | Dari dashboard Cloudinary |
   | `CLOUDINARY_API_KEY` | `...` | Dari dashboard Cloudinary |
   | `CLOUDINARY_API_SECRET` | `...` | Dari dashboard Cloudinary |
   | `FONNTE_ENABLED` | `false` | Ubah ke `true` jika memakai WA Gateway Fonnte |
   | `FONNTE_TOKEN` | *(opsional)* | Token device Fonnte |

   > Tidak perlu mengisi `VITE_API_URL` karena frontend dan `/api/v1/*` berjalan di domain Vercel yang sama.

4. Klik **Deploy** dan tunggu sampai selesai.

---

## Langkah 5 — Verifikasi Setelah Live
1. Buka `https://<domain-vercel-anda>.vercel.app/api/v1/health` — pastikan status `"ok"` dan `"database": "connected"`.
2. Buka halaman utama `https://<domain-vercel-anda>.vercel.app/` lalu uji:
   - Login admin dan **segera ganti password default** setelah live.
   - Daftar akun wali murid baru, isi formulir, dan unggah dokumen (Akta, KK, Pas Foto maks. 2 MB).
   - Refresh halaman untuk memastikan data tersimpan di MySQL Cloud dan preview dokumen terbuka dari Cloudinary.
