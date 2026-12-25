[← Teyvat Archive](../README.md) · [Arsitektur dan ERD](SYSTEM-DESIGN.md)

# Autentikasi • Batch 5

Gunakan database PostgreSQL lokal untuk pengembangan. Dari root proyek, pastikan `.env` berisi konfigurasi PostgreSQL yang dipakai saat membuat screenshot tabel. Bila belum ada, salin `.env.example` dan isi konfigurasi. Tidak perlu memasang paket tambahan jika dependensi proyek sudah terpasang.

## Uji otomatis di CMD

```cmd
npm run test:auth
```

Perintah ini membuat `JWT_SECRET` lokal jika kosong dan menyiapkan tabel `users` serta `refresh_tokens` jika belum ada. Kunci yang sudah terisi tidak diganti. Simpan `.env` di laptop dan jangan masukkan ke Git. Tidak perlu menjalankan `npm run dev` untuk tes ini.

Tes menjalankan Express di port sementara, membuat satu akun contoh dengan email acak, lalu menghapusnya bersama sesi terkait saat tes selesai. Hanya jalankan pada database pengembangan. Tidak ada perintah menghapus tabel. Bila proses terhenti paksa, akun uji dapat tertinggal.

**Bukti pengujian** · Perbesar panel terminal hingga daftar skenario dan ringkasan `fail 0` terlihat. Tekan **Win + Shift + S**, pilih area hasil tes, buka notifikasi Snipping Tool lalu tekan **Ctrl + S**. Simpan sebagai `docs/screenshots/10-auth-integration.png`. Nomor 05–09 dicadangkan untuk dataset. Jangan unggah password, token, nilai JWT_SECRET, atau isi .env.

## Uji Postman

1. Mulai server dengan `npm run dev` setelah menyiapkan kunci dan tabel.
2. Impor [koleksi autentikasi](postman/Teyvat-Auth.postman_collection.json) ke Postman. Gunakan nilai default `baseUrl` atau sesuaikan port lokal.
3. Jalankan seluruh koleksi berurutan lewat Collection Runner, satu iterasi. Variabel yang menyimpan token bersifat sementara selama run.
4. Cek hasil assertion. Status 401 dan 409 di skenario negatif memang diharapkan. Jika mengambil screenshot, cukup tangkap ringkasan tanpa body atau header. Bukti awal tersedia dalam [bagian 1](screenshots/11-auth-postman1.png) dan [bagian 2](screenshots/11-auth-postman2.png). Lihat juga [pengujian Newman](TEST-RESULTS.md#postman-dan-newman).

Koleksi membuat satu akun demo per run, lalu mencabut sesinya. Berbeda dengan tes Node.js, akun demo Postman tetap ada di database. Tidak ada endpoint hapus akun di batch ini.

## Kontrak HTTP

Semua path di bawah diawali `/api/auth`. Untuk body, gunakan JSON dan header `Content-Type: application/json`.

| Permintaan | Masukan | Sukses | Kesalahan utama |
| --- | --- | --- | --- |
| POST /register | username, email, password | 201 · data pengguna | 400 input salah atau mengirim role, 409 email terpakai |
| POST /login | email, password | 200 · data.user, data.accessToken, data.refreshToken, data.expiresIn | 400 format salah, 401 kredensial salah |
| GET /me | Authorization Bearer | 200 · data pengguna | 401 sesi tidak aktif |
| POST /refresh | refreshToken | 200 · sepasang token baru dan expiresIn | 400 format salah, 401 sesi tidak berlaku |
| POST /logout | Authorization Bearer | 200 · sesi dicabut | 401 sesi tidak aktif |

Username 3–100 karakter, password minimal 8 karakter dan maksimal 72 byte UTF-8. Email disimpan dalam huruf kecil. Pendaftaran selalu memberikan peran `user`.

Saat login, server menerbitkan JWT dengan masa berlaku maksimal 15 menit dan refresh token acak dengan masa sesi 7 hari. Kirim `Authorization: Bearer <accessToken>` untuk profil atau logout. Sesudah refresh, ganti **kedua** token di klien. Sesi baru mengikuti batas waktu 7 hari sejak login pertama. Logout hanya menutup sesi terkait.

## Urutan membaca kode

- [Routes](../src/routes/auth.routes.js) memeriksa masukan dan menentukan fungsi untuk setiap endpoint.
- [Controller](../src/controllers/auth.controller.js) menangani hash password, akun, dan transaksi rotasi sesi.
- [Token](../src/utils/token.js) menerbitkan serta memverifikasi JWT, membuat refresh token, dan menghitung hash.
- [Authenticate](../src/middlewares/authenticate.js) memeriksa JWT dan status sesi di database.
- [AuthorizeRole](../src/middlewares/authorizeRole.js) memeriksa hak akses setelah autentikasi. Route admin di [tes integrasi](../tests/auth.test.js) hanya ada selama pengujian. Semua operasi tulis di [rute katalog](../src/routes/catalog.routes.js) memerlukan akun admin. Jalankan `npm run admin:create` untuk membuat akun demo lokal. Kredensial tersimpan di `.env.admin.local` dan tidak boleh masuk Git.

Untuk demo di Vercel, gunakan [petunjuk admin produksi](DEPLOYMENT.md#akun-demo-untuk-presentasi). Kredensial lokal hanya berlaku pada server lokal. Lingkungan produksi memakai HTTPS dan rahasia khusus Production. Aplikasi masih mengizinkan CORS lintas origin dan belum membatasi laju percobaan login di Express. Sebelum penggunaan di luar demo, batasi laju permintaan dan tentukan origin sesuai klien.
