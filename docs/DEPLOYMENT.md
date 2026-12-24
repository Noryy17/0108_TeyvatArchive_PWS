# Menjalankan Teyvat Archive di Vercel

Gunakan GitHub untuk kode, Vercel untuk Express, dan PostgreSQL Supabase untuk data. Server lokal tetap memakai konfigurasi PostgreSQL di `.env`.

## Database Teyvat Archive yang sudah disiapkan

Skema privat `teyvat` memuat delapan tabel dengan RLS. Enam tabel katalog berisi 872 baris awal. Peran database `teyvat_app` dapat membaca dan mengubah katalog, membuat akun biasa, dan mengelola sesi. Peran ini tidak bisa mengubah peran pengguna, membuat akun admin, atau menjalankan fungsi aktivasi.

1. Di dashboard Supabase, pilih proyek **Teyvat Archive**. Buka **Connect → Transaction pooler → View parameters**. Salin hanya **Host** yang berakhiran `.pooler.supabase.com`. Port runtime sudah ditetapkan ke 6543 di kode.
2. Untuk aktivasi pertama saja, buka SQL Editor sebagai pemilik proyek. Jalankan perintah berikut secara privat. Fungsi ini khusus untuk database yang sudah disiapkan.

```sql
select * from teyvat.setup_vercel();
```

3. Simpan kelima nilai hasilnya di pengelola kata sandi sebelum menutup tab. Fungsi mengaktifkan login database terbatas dan membuat satu admin demo. Eksekusi kedua akan ditolak agar kredensial yang sudah dipakai tidak tertimpa. Jangan bagikan tangkapan layar hasilnya.
4. Gunakan `admin_email` dan `admin_password` hanya untuk login API saat demo online. Keduanya berbeda dari akun lokal dan tidak perlu dimasukkan ke Vercel.

## Konfigurasi aplikasi

Di [Vercel](https://vercel.com/new), impor repository `Noryy17/0108_TeyvatArchive_PWS`, pilih branch produksi `main` dan direktori root. Jika diminta nama proyek gunakan `teyvat-archive-0108`. Biarkan Vercel mendeteksi Express. Gunakan Node.js 22.x dan biarkan pengaturan output bawaan. Kode mengekspor aplikasi melalui [src/app.js](../src/app.js). Saat build, [skrip dokumentasi](../src/scripts/build-docs.js) menyiapkan delapan aset Swagger tanpa mengakses database.

Masukkan hanya empat environment variable berikut pada lingkungan **Production**. Isi nilai tanpa tanda kutip.

| Nama | Sumber |
| --- | --- |
| `SUPABASE_HOST` | Host Transaction pooler dari langkah 1, tanpa protokol, port atau path |
| `SUPABASE_USER` | Kolom SUPABASE_USER, termasuk akhiran referensi proyek |
| `SUPABASE_PASSWORD` | Kolom SUPABASE_PASSWORD, tandai sensitif |
| `JWT_SECRET` | Kolom JWT_SECRET, tandai sensitif |

Klik **Deploy**. Jika mengubah variabel setelah deployment, lakukan redeploy. Jangan unggah file .env, kunci layanan, token, atau rekaman layar yang memperlihatkan kredensial. Pastikan akses produksi publik sesuai kebutuhan penilaian, dengan operasi tulis tetap dilindungi autentikasi admin.

## Verifikasi URL

Ganti contoh URL dengan domain produksi yang benar dari Vercel.

```cmd
npm run verify:api -- https://nama-proyek.vercel.app
```

Pemeriksaan membaca status, halaman Swagger, OpenAPI dan aset, mengecek penolakan profil tanpa token, kemudian mencari Anastasya dan menghitung 2.072.500 Mora. Health check saja tidak memeriksa database. Buka `/api-docs/` di jendela privat dan coba satu permintaan lewat **Try it out**. Untuk menguji tulis, login sebagai admin demo, gunakan access token di **Authorize**, buat satu wilayah uji bernama unik, cari, ubah, lalu hapus hanya ID hasil pembuatan tersebut. Logout dan bersihkan **Authorize**.

Jika Swagger terbuka tetapi pencarian karakter gagal, cek host, nama peran beserta referensi proyek, port, dan konfigurasi Production. Jangan matikan verifikasi sertifikat TLS. Untuk masalah login, pastikan akun yang dipakai sesuai server. Tes integrasi `npm test` hanya dijalankan dengan PostgreSQL lokal.

## Instalasi baru di database terpisah

Fungsi aktivasi di atas hanya terpasang di proyek yang telah disiapkan. Untuk instalasi mandiri, buat database Supabase kosong khusus proyek. Gunakan `npm run cloud:init`, isi tiga parameter koneksi pemilik di `.env.cloud`, lalu jalankan `npm run cloud:prepare`. Skrip memakai session pooler 5432 untuk membuat skema, mengisi katalog jika kosong dan menyimpan kredensial admin di `.env.admin.cloud`. Gunakan peran server terbatas sebelum membuka akses publik. Jangan gunakan alur ini untuk menimpa instalasi yang sudah aktif.

[Dokumentasi Express di Vercel](https://vercel.com/docs/frameworks/backend/express) · [Koneksi PostgreSQL Supabase](https://supabase.com/docs/guides/database/connecting-to-postgres) · [Kembali ke README](../README.md)
