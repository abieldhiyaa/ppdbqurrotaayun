# Panduan Persiapan Database & Hosting (Vercel + Backend Express)

Dokumen ini berisi langkah-langkah berurutan dari kondisi proyek saat ini hingga aplikasi PPDB PAUD Qurrota A'yun online di **Vercel**.

---

## 1. Pahami Dulu Alur Arsitektur & Databasenya

Di proyek ini ada **3 bagian terpisah** saat online (produksi):

```text
[Browser User]
      │
      ▼
[Vercel] ──► Front-end React + Vite (folder utama: src/)
      │       (memanggil API lewat env VITE_API_URL)
      ▼
[Render / Railway] ──► Backend Express.js (folder: server/)
      │
      ├──► [Neon / Supabase] ──► Database PostgreSQL (simpan user, pendaftar, pengumuman)
      └──► [Cloudinary]      ──► Penyimpanan file Akta / KK / Pas Foto (opsional, disarankan)
```

### Kenapa alurnya seperti ini?
1. **Vercel khusus untuk Front-end React (`src/`).** Backend di `server/src/index.js` memakai server Express biasa (`app.listen(PORT)`), jadi lebih aman dan simpel di-host di layanan Node.js seperti **Render** atau **Railway**.
2. **Kenapa ada 2 file skema Prisma di `server/prisma/`?**
   - `server/prisma/schema.prisma` → pakai **SQLite** (`file:./dev.db`). **Hanya untuk laptop (lokal).**
   - `server/prisma/schema.postgresql.prisma` → pakai **PostgreSQL**. **Untuk hosting online**, karena file SQLite lokal akan hilang/ter-reset setiap kali server cloud restart atau redeploy.
3. **Kenapa perlu Cloudinary untuk upload?**
   - Di lokal, `server/src/routes/upload.js` menyimpan file ke folder `server/uploads/` dan menghasilkan path `/uploads/...`.
   - Di server cloud (seperti Render free tier), disk lokal bersifat sementara (hilang saat server tidur/redeploy), dan URL `/uploads/...` relatif tidak otomatis mengarah ke domain backend saat front-end sudah di Vercel. Dengan mengisi kredensial **Cloudinary**, file otomatis tersimpan permanen sebagai URL `https://res.cloudinary.com/...`.

---

## 2. Checklist Sebelum Mulai

Pastikan Anda sudah punya akun (semua punya tier gratis):
- [ ] Akun **GitHub** (kode proyek sudah di-push ke repository GitHub)
- [ ] Akun **Neon.tech** atau **Supabase** (untuk database PostgreSQL)
- [ ] Akun **Cloudinary** (untuk simpan file Akta, KK, Pas Foto secara permanen)
- [ ] Akun **Render** atau **Railway** (untuk menjalankan folder `server/`)
- [ ] Akun **Vercel** (untuk menjalankan front-end Vite React)

---

## 3. Langkah-Langkah Berurutan Sebelum & Saat Hosting

### Langkah 1 — Pastikan File Sensitif Tidak Ikut Ter-push ke GitHub
Cek `.gitignore` di folder utama. File berikut **sudah diabaikan** oleh Git sehingga aman dan tidak ikut ter-upload:
- `.env` dan `server/.env`
- `server/prisma/*.db` dan `server/prisma/*.db-journal`
- `server/uploads/*` (kecuali `.gitkeep`)
- `node_modules/` dan `dist/`

Verifikasi juga build front-end lokal berjalan lancar sebelum push ke GitHub:

```powershell
npm run build
```

Pastikan perintah di atas selesai tanpa error, lalu `git add`, `git commit`, dan `git push` ke GitHub.

---

### Langkah 2 — Buat Database PostgreSQL di Cloud (Contoh: Neon.tech)
1. Login ke [Neon.tech](https://neon.tech) (atau Supabase), lalu klik **Create Project**.
2. Pilih region terdekat (misal **Singapore / `ap-southeast-1`**).
3. Salin **Connection String** PostgreSQL-nya. Bentuknya mirip seperti ini:
   ```text
   postgresql://USER:PASSWORD@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require
   ```
4. Simpan URL ini baik-baik — ini yang menjadi nilai `DATABASE_URL` untuk produksi.

---

### Langkah 3 — Buat Tabel di PostgreSQL & Isi Data Awal (`Seed`)
Sekarang kita dorong struktur tabel dari `server/prisma/schema.postgresql.prisma` ke database Neon yang baru dibuat, lalu isi data awal (profil sekolah, pengaturan pengumuman, akun admin & akun demo).

Jalankan perintah berikut di terminal (dari folder utama proyek):

```powershell
cd server
```

Set `DATABASE_URL` sementara di sesi terminal PowerShell Anda (ganti dengan URL dari Neon):

```powershell
$env:DATABASE_URL="postgresql://USER:PASSWORD@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
```

Lalu jalankan 3 perintah ini berurutan:

```powershell
# 1. Generate Prisma Client versi PostgreSQL
npm run build:pg

# 2. Buat seluruh tabel di database PostgreSQL Neon
npm run db:push:pg

# 3. Isi data awal (SchoolInfo, AnnouncementSetting, akun admin & wali demo)
npm run prisma:seed
```

> **Catatan penting:**
> - `npm run prisma:seed` akan membuat akun awal:
>   - Admin: `admin@qurrotayun.sch.id` / `demo123`
>   - Wali demo: `dewi.lestari@email.com` / `user123`
> - Setelah aplikasi online, **segera ubah kata sandi admin atau hapus akun demo** bila tidak diperlukan untuk produksi.
> - Jika nanti Anda ingin kembali coding di laptop memakai SQLite lokal, jalankan `npm run prisma:generate` di dalam folder `server/` supaya Prisma Client kembali mengarah ke `schema.prisma` (SQLite).

---

### Langkah 4 — Siapkan Cloudinary (Untuk Upload Dokumen)
1. Daftar/login di [Cloudinary](https://cloudinary.com).
2. Di halaman **Dashboard**, salin 3 nilai berikut:
   - `Cloud Name`
   - `API Key`
   - `API Secret`
3. Catat ketiganya untuk dimasukkan ke Environment Variables backend pada Langkah 5.

---

### Langkah 5 — Deploy Backend Express (`server/`) ke Render / Railway
Contoh menggunakan **Render** (Web Service):

1. Login ke [Render](https://render.com) → klik **New +** → **Web Service** → pilih repository GitHub proyek ini.
2. Isi konfigurasi build:
   - **Root Directory:** `server`
   - **Runtime:** `Node`
   - **Build Command:**
     ```bash
     npm install && npm run build:pg && npm run db:push:pg
     ```
   - **Start Command:**
     ```bash
     npm start
     ```
3. Tambahkan **Environment Variables** berikut di dashboard Render:

   | Nama Variable | Contoh Nilai | Keterangan |
   |---|---|---|
   | `DATABASE_URL` | `postgresql://...` | Connection string PostgreSQL dari Langkah 2 |
   | `JWT_SECRET` | *(string acak panjang, min. 32 karakter)* | Kunci rahasia token login |
   | `PORT` | `5000` | Port server (atau ikuti default Render) |
   | `CLIENT_URL` | `https://nama-project.vercel.app` | URL Vercel Anda (diisi/diperbarui setelah Langkah 6) |
   | `CLOUDINARY_CLOUD_NAME` | `nama_cloud_anda` | Wajib agar upload file permanen |
   | `CLOUDINARY_API_KEY` | `1234567890` | Dari dashboard Cloudinary |
   | `CLOUDINARY_API_SECRET` | `rahasia_cloudinary` | Dari dashboard Cloudinary |
   | `FONNTE_TOKEN` | *(kosongkan jika tidak pakai)* | Opsional, untuk notif WhatsApp otomatis via Fonnte |

4. Klik **Deploy Web Service** dan tunggu sampai statusnya **Live**.
5. Uji endpoint kesehatan backend dengan membuka di browser:
   ```text
   https://<url-backend-anda>.onrender.com/api/health
   ```
   Jika muncul JSON `{ "status": "ok", ... }`, berarti backend dan deploy Express sudah berhasil.

---

### Langkah 6 — Deploy Front-end Vite React ke Vercel
1. Login ke [Vercel](https://vercel.com) → klik **Add New...** → **Project** → pilih repository GitHub yang sama.
2. Pastikan pengaturannya seperti berikut:
   - **Root Directory:** `./` *(biarkan root utama, JANGAN diarahkan ke `server`)*
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Buka bagian **Environment Variables** di Vercel, lalu tambahkan:

   | Nama Variable | Nilai |
   |---|---|
   | `VITE_API_URL` | `https://<url-backend-anda>.onrender.com/api` |

   > **Perhatikan:** Harus diakhiri `/api` dan jangan ada tanda `/` berlebih di paling belakang (lihat referensi di `.env.example` dan `src/services/api.js`).

4. Klik **Deploy** dan tunggu sampai selesai.
5. Salin URL Vercel Anda (misalnya `https://ppdb-paud.vercel.app`), lalu jika perlu perbarui nilai `CLIENT_URL` di Render agar sama dengan URL Vercel tersebut.

---

### Langkah 7 — Uji Alur Lengkap Setelah Live
Buka URL Vercel Anda, lalu cek urutan ini:
1. **Halaman Beranda & Pengumuman:** Pastikan informasi PPDB tampil (mengambil data dari `/api/announcements` & `/api/school-info`).
2. **Register Akun Wali Baru:** Daftar akun baru dan cek apakah langsung bisa login.
3. **Isi Formulir Pendaftaran + Upload Dokumen:** Coba unggah 1 gambar/PDF dan kirim formulir. Pastikan nomor registrasi muncul (`QA-2027-XXX`) dan di halaman **Cek Status** data tetap ada walaupun halaman di-refresh (`F5`).
4. **Login Admin (`admin@qurrotayun.sch.id`):** Masuk ke Dashboard Admin, lihat pendaftar baru, coba ubah status verifikasi, dan pastikan perubahan tersimpan permanen.

---

## 4. Ringkasan Singkat Perintah Penting

| Kebutuhan | Lokasi Folder | Perintah |
|---|---|---|
| Jalankan lokal (Front-end + Express + SQLite) | root (`/`) | `npm run dev` |
| Cek build produksi front-end | root (`/`) | `npm run build` |
| Generate Prisma Client untuk PostgreSQL | `server/` | `npm run build:pg` |
| Push skema tabel ke PostgreSQL | `server/` | `npm run db:push:pg` |
| Isi data awal ke database aktif | `server/` | `npm run prisma:seed` |
| Kembali ke Prisma Client SQLite (lokal) | `server/` | `npm run prisma:generate` |
