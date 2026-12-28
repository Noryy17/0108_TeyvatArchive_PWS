# Menjalankan Teyvat Archive di Vercel

[Swagger UI](https://teyvat-archive-0108.vercel.app/api-docs/) · [Pencarian karakter](https://teyvat-archive-0108.vercel.app/api/characters?source_id=10000149) · [Hasil pengujian](TEST-RESULTS.md)

GitHub menyimpan kode, Vercel menjalankan Express, dan PostgreSQL Supabase menyimpan data. Server lokal tetap memakai konfigurasi PostgreSQL di `.env`.

## Database Teyvat Archive yang sudah disiapkan

Skema privat `teyvat` memuat delapan tabel dengan RLS. Enam tabel katalog berisi 872 baris awal. Peran database `teyvat_app` dapat membaca dan mengubah katalog, membuat akun biasa, dan mengelola sesi. Peran ini tidak bisa mengubah peran pengguna, membuat akun admin, atau menjalankan fungsi aktivasi.

### Akun demo untuk presentasi

Di proyek Supabase yang sudah disiapkan, pemilik dapat membuat satu admin demo menggunakan SQL Editor. Jalankan satu kali secara privat dengan peran postgres.

```sql
select * from teyvat.create_demo_admin();
```

Simpan `admin_email` dan `admin_password` di pengelola kata sandi sebelum menutup hasil. Gunakan keduanya sebagai `email` dan `password` pada `POST /api/auth/login`. Akun ini hanya untuk login API, terpisah dari akun admin lokal. Fungsi menolak eksekusi ulang jika sudah ada admin dan tidak dapat dipanggil oleh peran aplikasi. Jangan menampilkan hasil SQL, token, password, atau Authorization selama merekam demo.

## Konfigurasi Vercel

Proyek `teyvat-archive-0108` di Vercel terhubung ke branch produksi `main` pada repository `Noryy17/0108_TeyvatArchive_PWS`. Direktori root memakai preset Express dan Node.js 22.x dengan region fungsi Singapura. Kode mengekspor aplikasi melalui [src/app.js](../src/app.js). Saat build, [skrip dokumentasi](../src/scripts/build-docs.js) menyiapkan aset Swagger dan chatbot tanpa mengakses database.

Gunakan variabel berikut pada lingkungan **Production**. Untuk instalasi baru, gunakan kredensial proyek sendiri.

| Nama | Isi |
| --- | --- |
| `SUPABASE_HOST` | **Connect → Transaction pooler → View parameters → Host**, tanpa protokol, port atau path |
| `SUPABASE_USER` | Peran aplikasi diikuti titik dan referensi proyek |
| `SUPABASE_PASSWORD` | Password peran aplikasi, tandai sensitif |
| `JWT_SECRET` | Rahasia penandatanganan JWT khusus produksi, tandai sensitif |
| `OPENROUTER_API_KEY` | Key dari [openrouter.ai/keys](https://openrouter.ai/keys) untuk chatbot, tandai sensitif |
| `OPENROUTER_MODEL` | Opsional. Nama model, dipisah koma jika lebih dari satu. Jika kosong, enam model gratis dipakai bergantian |

Server memakai transaction pooler di port 6543. [Konfigurasi PostgreSQL](../src/config/db-options.js) memeriksa nama host dan rantai sertifikat menggunakan [CA Supabase](../src/config/supabase-root-2021.crt) khusus koneksi ini. Saat rotasi sertifikat, cocokkan dengan [sertifikat dari Supabase](https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt) dan ulangi verifikasi. Perubahan variabel memerlukan deployment baru. Jangan unggah file .env atau kredensial. Operasi tulis harus tetap dilindungi autentikasi admin.

Akun OpenRouter tanpa pembelian kredit mendapat [50 permintaan model gratis per hari dan 20 per menit](https://openrouter.ai/docs/api/reference/limits). Satu pertanyaan biasanya memakai dua sampai tiga permintaan.

## Verifikasi URL

Jalankan dari direktori proyek untuk menguji domain produksi.

```cmd
npm run verify:api -- https://teyvat-archive-0108.vercel.app
```

Pemeriksaan membaca status, halaman Swagger, OpenAPI dan aset, mengecek penolakan profil tanpa token, kemudian mencari Anastasya dan menghitung 2.072.500 Mora. Health check saja tidak memeriksa database. Buka `/api-docs/` di jendela privat dan coba satu permintaan lewat **Execute**. Untuk menguji tulis, login sebagai admin demo, gunakan access token di **Authorize**, buat satu wilayah uji bernama unik, cari, ubah, lalu hapus hanya ID hasil pembuatan tersebut. Logout dan bersihkan **Authorize**.

Jika Swagger terbuka tetapi pencarian karakter gagal, cek host, nama peran beserta referensi proyek, port, dan konfigurasi Production. Jangan matikan verifikasi sertifikat TLS. Untuk masalah login, pastikan akun yang dipakai sesuai server. Tes integrasi `npm test` hanya dijalankan dengan PostgreSQL lokal.

## Instalasi baru di database terpisah

Fungsi pembuatan admin di atas hanya terpasang di proyek yang telah disiapkan. Untuk instalasi mandiri, buat database Supabase kosong khusus proyek. Gunakan `npm run cloud:init`, isi tiga parameter koneksi pemilik di `.env.cloud`, lalu jalankan `npm run cloud:prepare`. Skrip memakai session pooler 5432 untuk membuat skema, mengisi katalog jika kosong dan menyimpan kredensial admin di `.env.admin.cloud`. Gunakan peran server terbatas sebelum membuka akses publik. Jangan gunakan alur ini untuk menimpa instalasi yang sudah aktif.

[Dokumentasi Express di Vercel](https://vercel.com/docs/frameworks/backend/express) · [Koneksi PostgreSQL Supabase](https://supabase.com/docs/guides/database/connecting-to-postgres) · [Kembali ke README](../README.md)
