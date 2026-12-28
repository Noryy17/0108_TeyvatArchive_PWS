[Teyvat Archive](../README.md) · [Swagger UI](https://teyvat-archive-0108.vercel.app/api-docs/) · [Persiapan server](DEPLOYMENT.md)

# Hasil pengujian · 25 Desember 2026

Di server publik, pencarian karakter menemukan **Anastasya** dengan `source_id=10000149` dan ID database `6`. Permintaan [rencana farming](https://teyvat-archive-0108.vercel.app/api/characters/6/farming) menghasilkan **2.072.500 Mora** untuk enam tahap ascension dan satu talent dari level 1 hingga 10.

| Lingkungan | Pengujian | Hasil |
| --- | --- | --- |
| Vercel dan Supabase | GET publik dalam OpenAPI 3.0.3 | 27/27 merespons HTTP 200 |
| Vercel dan Supabase | Registrasi, akses pengguna dan siklus sesi | 15/15 sesuai harapan |
| Vercel dan Supabase | Login admin, relasi katalog, CRUD dan logout | 15/15 sesuai harapan |
| PostgreSQL lokal dan Node.js 22.18.0 | `npm test` | 86 lulus, 0 gagal, 0 dilewati |
| PostgreSQL lokal dan Newman 6.2.3 | Koleksi autentikasi dan katalog | 57 permintaan, 58 pemeriksaan lulus |

Pada 28 Desember 2026, tes chatbot ditambahkan. `npm test` di Node.js 22 dan PostgreSQL lokal menghasilkan 100 lulus dan 0 gagal. Tes ini memakai jawaban OpenRouter tiruan, sehingga memeriksa server tanpa memakai kuota AI. Log di bawah berasal dari pengujian 25 Desember.

Jumlah per baris memakai satuan yang berbeda dan sebagian skenario saling tumpang tindih. Hasil di bawah hanya memuat nama pengujian, status, durasi dan data katalog publik. Kredensial dan token tidak disertakan.

## Demo publik

1. Buka [GET /api/health di Swagger](https://teyvat-archive-0108.vercel.app/api-docs/#/Server/get_api_health) dan klik **Execute**. Respons `200` dengan `status` bernilai `online` membuktikan Express merespons.
2. Buka [pencarian Anastasya](https://teyvat-archive-0108.vercel.app/api/characters?source_id=10000149) untuk memeriksa pembacaan PostgreSQL. Gunakan ID dari `data[0].id` untuk permintaan berikutnya.
3. Bandingkan [skill](https://teyvat-archive-0108.vercel.app/api/characters/6/skills), [material](https://teyvat-archive-0108.vercel.app/api/characters/6/materials) dan [farming](https://teyvat-archive-0108.vercel.app/api/characters/6/farming). Hasil farming menyertakan lokasi dan jadwal untuk material yang memiliki data sumber.
4. Buka [profil tanpa token](https://teyvat-archive-0108.vercel.app/api/auth/me) di tab baru. Pada langkah ini server harus menolak akses dengan HTTP `401`.

| Dokumentasi produksi | Respons dari tombol Execute |
| :---: | :---: |
| [![Tampilan Swagger UI](screenshots/14-swagger-production.jpg)](screenshots/14-swagger-production.jpg) | [![HTTP 200 dari GET /api/health](screenshots/15-health-production.jpg)](screenshots/15-health-production.jpg) |

### Pembacaan data

Untuk memeriksa ulang aplikasi tanpa mengubah data, jalankan perintah berikut dari folder proyek setelah `npm ci`. [Skrip verifikasi](../src/scripts/verify-api.js) memeriksa 14 respons, termasuk aset Swagger dan isi kalkulasi farming.

```cmd
npm run verify:api -- https://teyvat-archive-0108.vercel.app
```

<details>
<summary>Hasil verifikasi URL dan aset Swagger</summary>

```text
PASS 200 /api/health
PASS 200 /api-docs/
PASS 200 /openapi.json
PASS 200 /api-docs/swagger-ui-init.js
PASS 200 /api-docs/swagger-ui-bundle.js
PASS 200 /api-docs/swagger-ui-standalone-preset.js
PASS 200 /api-docs/swagger-ui.css
PASS 200 /api-docs/favicon-16x16.png
PASS 200 /api-docs/favicon-32x32.png
PASS 200 /api-docs/docs.css
PASS 200 /api-docs/moon.webp
PASS 401 /api/auth/me
PASS 200 /api/characters?source_id=10000149
PASS 200 /api/characters/6/farming
PASS https://teyvat-archive-0108.vercel.app Anastasya 2072500 Mora
```

</details>

Dalam pemeriksaan terpisah, setiap operasi GET tanpa syarat autentikasi pada [spesifikasi OpenAPI](https://teyvat-archive-0108.vercel.app/openapi.json) dipanggil melalui HTTPS. ID contoh berasal dari spesifikasi atau hasil pencarian katalog. Pemeriksaan mengikuti [skenario GET dalam tes dokumentasi](../tests/docs.test.js).

<details>
<summary>Semua 27 operasi GET publik</summary>

```text
PASS 200 GET /
PASS 200 GET /api/artifacts
PASS 200 GET /api/artifacts/1
PASS 200 GET /api/characters
PASS 200 GET /api/characters/6
PASS 200 GET /api/characters/6/farming
PASS 200 GET /api/characters/6/materials
PASS 200 GET /api/characters/6/skills
PASS 200 GET /api/domains
PASS 200 GET /api/domains/2074
PASS 200 GET /api/elements
PASS 200 GET /api/elements/1
PASS 200 GET /api/enemies
PASS 200 GET /api/enemies/25134601
PASS 200 GET /api/foods
PASS 200 GET /api/foods/1
PASS 200 GET /api/health
PASS 200 GET /api/materials
PASS 200 GET /api/materials/104365
PASS 200 GET /api/materials/104365/domains
PASS 200 GET /api/materials/113093/enemies
PASS 200 GET /api/regions
PASS 200 GET /api/regions/1
PASS 200 GET /api/weapons
PASS 200 GET /api/weapons/1
PASS 200 GET /api/weekly-bosses
PASS 200 GET /api/weekly-bosses/29170101
Public GET: 27 / 27 | OpenAPI 3.0.3
```

</details>

### Hak akses dan perubahan data

Login pengguna biasa berhasil, tetapi pembuatan wilayah menghasilkan `403`. Pendaftaran yang meminta peran admin menghasilkan `400`. Saat token diperbarui, token lama tidak dapat dipakai kembali. Setelah logout, profil dan refresh ditolak dengan `401`.

<details>
<summary>Registrasi, login, rotasi dan logout pada a140fb8</summary>

```text
PASS 400 POST auth/register
PASS 201 POST auth/register
PASS 409 POST auth/register
PASS 401 POST auth/login
PASS 200 POST auth/login
PASS 401 GET auth/me
PASS 200 GET auth/me
PASS 403 POST regions
PASS 200 POST auth/refresh
PASS 401 POST auth/refresh
PASS 401 GET auth/me
PASS 200 GET auth/me
PASS 200 POST auth/logout
PASS 401 GET auth/me
PASS 401 POST auth/refresh
PASS auth, RBAC, rotasi sesi dan logout
```

</details>

Admin membuat wilayah, elemen, dan karakter sementara. Penghapusan wilayah yang masih dipakai menghasilkan `409`. Setelah karakter dihapus, detailnya menghasilkan `404` dan kedua data induk dapat dihapus. ID pada log adalah ID uji saat itu. Gunakan ID baru dari respons pembuatan saat mengulang skenario.

<details>
<summary>CRUD admin dan pembersihan data pada c574918</summary>

```text
PASS 200 POST auth/login
PASS 201 POST regions
PASS 201 POST elements
PASS 201 POST characters
PASS 200 GET characters
PASS 200 GET characters/121
PASS 409 DELETE regions/9
PASS 200 PATCH characters/121
PASS 200 PUT characters/121
PASS 200 DELETE characters/121
PASS 404 GET characters/121
PASS 200 DELETE elements/8
PASS 200 DELETE regions/9
PASS 200 POST auth/logout
PASS 401 GET auth/me
PASS catalog and cleanup
```

</details>

Setelah kedua pengujian selesai, akun dan sesi uji sudah dihapus. Pemeriksaan langsung di Supabase menemukan 8 wilayah, 7 elemen, 120 karakter, 259 senjata, 413 makanan, dan 65 set artefak. Totalnya **872 baris** pada enam katalog. Delapan karakter di snapshot masih menunggu data wilayah.

## Postman dan Newman

Kedua koleksi dijalankan satu kali secara berurutan terhadap `http://localhost:3000`. Koleksi [autentikasi](postman/Teyvat-Auth.postman_collection.json) memakai akun uji. Koleksi [katalog](postman/Teyvat-Catalog.postman_collection.json) memakai admin lokal untuk menguji enam resource. Jalankan ulang dengan [panduan Postman](../README.md#koleksi-postman).

<details>
<summary>Keluaran Newman untuk 11 permintaan auth dan 46 permintaan katalog</summary>

```text
Newman 6.2.3 | Teyvat Archive · Batch 5 Auth
201 Register 1 assertions
409 Email duplikat 1 assertions
401 Password salah 1 assertions
200 Login 1 assertions
401 Profil tanpa token 1 assertions
200 Profil aktif 2 assertions
200 Rotasi sesi 1 assertions
401 Refresh lama ditolak 1 assertions
200 Logout 1 assertions
401 Profil setelah logout 1 assertions
401 Refresh setelah logout 1 assertions
Requests: 11 | Assertions: 12 | Failed: 0
Newman 6.2.3 | Teyvat Archive · Katalog lokal
200 Login admin 1 assertions
201 regions · tambah 1 assertions
200 regions · cari 1 assertions
200 regions · detail 1 assertions
200 regions · sebagian 1 assertions
200 regions · ganti 1 assertions
201 elements · tambah 1 assertions
200 elements · cari 1 assertions
200 elements · detail 1 assertions
200 elements · sebagian 1 assertions
200 elements · ganti 1 assertions
201 characters · tambah 1 assertions
200 characters · cari 1 assertions
200 characters · detail 1 assertions
200 characters · sebagian 1 assertions
200 characters · ganti 1 assertions
201 weapons · tambah 1 assertions
200 weapons · cari 1 assertions
200 weapons · detail 1 assertions
200 weapons · sebagian 1 assertions
200 weapons · ganti 1 assertions
201 foods · tambah 1 assertions
200 foods · cari 1 assertions
200 foods · detail 1 assertions
200 foods · sebagian 1 assertions
200 foods · ganti 1 assertions
201 artifacts · tambah 1 assertions
200 artifacts · cari 1 assertions
200 artifacts · detail 1 assertions
200 artifacts · sebagian 1 assertions
200 artifacts · ganti 1 assertions
409 Wilayah masih dipakai 1 assertions
200 artifacts · hapus 1 assertions
404 artifacts · sudah terhapus 1 assertions
200 foods · hapus 1 assertions
404 foods · sudah terhapus 1 assertions
200 weapons · hapus 1 assertions
404 weapons · sudah terhapus 1 assertions
200 characters · hapus 1 assertions
404 characters · sudah terhapus 1 assertions
200 elements · hapus 1 assertions
404 elements · sudah terhapus 1 assertions
200 regions · hapus 1 assertions
404 regions · sudah terhapus 1 assertions
200 Logout 1 assertions
401 Sesi setelah logout 1 assertions
Requests: 46 | Assertions: 46 | Failed: 0
```

</details>

## Pengujian otomatis dan cakupan kode

Ikuti [persiapan lokal](../README.md#mulai-lokal) dahulu. Perintah pertama menjalankan tes. Perintah kedua mengulang tes dengan pengukuran cakupan bawaan Node.js.

```cmd
npm test
node --test --test-concurrency=1 --test-reporter=spec --experimental-test-coverage --test-coverage-include="src/**/*.js"
```

<details>
<summary>Nama dan hasil 86 tes Node.js, termasuk kelompok tes</summary>

```text
▶ Teyvat Archive - Batch 5 / PostgreSQL
  ✔ GET / dan /api/health tetap 200 (55.81603ms)
  ✔ 400 - tolak JSON rusak, input kosong dan password lebih dari 72 byte (107.62336ms)
  ✔ 400 - pendaftaran tidak boleh memilih role admin (8.725433ms)
  ✔ 201 - register user dan cek hash password di PostgreSQL (649.589115ms)
  ✔ 409 - email duplikat meski kapitalisasi berbeda (356.289753ms)
  ✔ 401 - password salah atau akun tidak ditemukan (595.404539ms)
  ✔ 200 - login dan cek hash refresh token (288.58115ms)
  ✔ 401 - tanpa Bearer atau token rusak (7.364061ms)
  ✔ 200 - profil terhubung ke akun yang login (13.985221ms)
  ✔ 403 - role user ditolak pada route admin khusus tes (10.497424ms)
  ✔ 200 dan 401 - dua refresh bersamaan hanya berhasil sekali (53.440446ms)
  ✔ 200 lalu 401 - logout menutup sesi dan kedua token (26.601949ms)
  ✔ 401 - sesi kedaluwarsa ditolak (365.812367ms)
✔ Teyvat Archive - Batch 5 / PostgreSQL (2643.69873ms)
▶ Batch 7 - Catalog API
  ✔ GET characters (91.078965ms)
  ✔ GET weapons (11.760645ms)
  ✔ GET foods (8.232641ms)
  ✔ GET artifacts (13.489802ms)
  ✔ GET regions (15.829393ms)
  ✔ GET elements (8.60328ms)
  ✔ Pencarian dan detail Anastasya (21.05394ms)
  ✔ Pagination (22.233989ms)
  ✔ 400 - filter dan ID salah (10.565913ms)
  ✔ 401 - tanpa token (12.26467ms)
  ✔ 403 - user biasa (631.888501ms)
  ✔ 409 - region duplikat (14.060055ms)
  ✔ CRUD admin - characters (104.304593ms)
  ✔ CRUD admin - weapons (54.24103ms)
  ✔ CRUD admin - foods (50.566681ms)
  ✔ CRUD admin - artifacts (84.132838ms)
  ✔ CRUDS admin - elements (67.903256ms)
  ✔ CRUDS admin - regions (40.611569ms)
  ✔ Logout menutup akses admin (13.288803ms)
✔ Batch 7 - Catalog API (1914.7051ms)
✔ Deployment tidak memakai kredensial localhost ketika konfigurasi cloud kosong (23.280135ms)
✔ Supabase memakai schema terpisah, TLS terverifikasi dan port sesuai tahap (0.396919ms)
✔ CA Supabase dan nama host diverifikasi hanya pada koneksi cloud (0.978966ms)
✔ Peran aplikasi hanya untuk runtime, bukan untuk sinkronisasi tabel (0.416337ms)
✔ Vercel mengabaikan parameter berbagi, filter asing tetap ditolak dan error database aman (681.068586ms)
▶ Batch 9 - Swagger UI dan OpenAPI
  ✔ Halaman Swagger dan aset dilayani dari server proyek (128.738313ms)
  ✔ Semua referensi lokal dan ID operasi unik (5.65126ms)
  ✔ Skema tulis membedakan input admin dan nilai yang dikelola server (0.597731ms)
  ✔ Route terproteksi mewajibkan JWT dan mengembalikan 401 tanpa token (54.655906ms)
  ✔ Semua GET publik merespons sesuai spesifikasi setelah seeding (173.470779ms)
✔ Batch 9 - Swagger UI dan OpenAPI (390.445181ms)
▶ Batch 8D - Domains, Weekly Bosses & Farming
  ✔ Katalog domain lengkap dan pagination konsisten (59.912044ms)
  ✔ Hadiah material dan rarity artefak pada seluruh tantangan (86.430593ms)
  ✔ Filter wilayah, nama dan kategori (3.955323ms)
  ✔ Jadwal Indonesia dan Inggris cocok untuk tujuh hari (44.600197ms)
  ✔ Jadwal null tetap tersedia tanpa filter hari (12.263277ms)
  ✔ Material dan hari harus cocok pada tantangan yang sama (7.791566ms)
  ✔ Weekly boss hanya memuat musuh mingguan beserta drop (9.640173ms)
  ✔ 400 dan 404 - filter atau ID tidak valid (72.162442ms)
  ✔ Farming Anastasya - biaya, domain, boss dan sumber lokal (32.188595ms)
  ✔ Karakter lokal tanpa data biaya mendapat total null (3.173665ms)
✔ Batch 8D - Domains, Weekly Bosses & Farming (346.717915ms)
▶ Batch 8C - Enemies & Drops
  ✔ Semua ID, material dan rarity artefak cocok dengan snapshot (2.324213ms)
  ✔ Katalog lengkap dan urutan halaman konsisten (61.677447ms)
  ✔ Filter common, elite, world_boss dan weekly_boss (17.084155ms)
  ✔ Wavebinder - material dan artefak per rarity (2.50764ms)
  ✔ Data drop yang belum tersedia berbeda dari daftar artefak kosong (5.136083ms)
  ✔ Sumber material ascension dan talent Anastasya (17.850069ms)
  ✔ Beberapa sumber, pagination dan filter material memberikan hasil yang sama (15.293856ms)
  ✔ Material yang ada tanpa drop tercatat mendapat daftar kosong (2.80607ms)
  ✔ 400 - ID, filter atau pagination tidak valid (21.123435ms)
  ✔ 404 - musuh atau material tidak ditemukan (9.868437ms)
✔ Batch 8C - Enemies & Drops (169.92955ms)
▶ Batch 8B - Materials & Ascension
  ✔ ID material unik dan semua biaya memiliki referensi (3.797354ms)
  ✔ Katalog material, halaman, pencarian, tipe dan rarity (63.9416ms)
  ✔ Detail material memakai source_id dan menampilkan sumber (28.148004ms)
  ✔ Anastasya - ascension tahap 0–6 dan satu talent level 1–10 (7.320026ms)
  ✔ Tiga talent hanya mengalikan biaya talent (4.741418ms)
  ✔ Rentang parsial hanya menghitung level setelah level awal (5.832523ms)
  ✔ Level awal sama dengan target menghasilkan biaya nol (4.279461ms)
  ✔ 400 - tolak ID, level, parameter dan set skill yang salah (34.907594ms)
  ✔ 404 - karakter tidak ditemukan (11.321768ms)
  ✔ Simulasi karakter lokal tanpa biaya tidak menghasilkan total palsu (3.257641ms)
  ✔ Simulasi Traveler - pilih satu set untuk talent, tanpa menggandakan ascension (10.139446ms)
✔ Batch 8B - Materials & Ascension (258.65715ms)
▶ Batch 8A - Character Skills
  ✔ Semua referensi skill di snapshot tersedia (0.920078ms)
  ✔ 200 - Anastasya, skill Cryo dan konstelasi C1–C6 (111.781909ms)
  ✔ 400 - ID tidak valid (17.643097ms)
  ✔ 404 - karakter tidak ditemukan (5.307164ms)
  ✔ 200 - karakter lokal tanpa source_id mendapat daftar kosong (3.736755ms)
  ✔ 200 - urutan beberapa set skill mengikuti snapshot (6.004404ms)
✔ Batch 8A - Character Skills (163.164028ms)
ℹ tests 86
ℹ suites 0
ℹ pass 86
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 12618.332246
```

</details>

Dari berkas JavaScript di `src` yang dimuat selama pengujian, **96,58% baris**, **92,74% cabang** dan **99,11% fungsi** tercakup. Laporan ini tidak mengukur berkas yang tidak dimuat, termasuk skrip persiapan database dan proses pembuka port.

<details>
<summary>Cakupan per berkas yang dilaporkan Node.js</summary>

```text
ℹ tests 86
ℹ suites 0
ℹ pass 86
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 14202.658783
ℹ start of coverage report
ℹ file                    | line % | branch % | funcs % | uncovered lines
ℹ src                     |        |          |         |
ℹ  app.js                 |  83.53 |    42.86 |   80.00 | 48-51 65-69 78-82
ℹ  config                 |        |          |         |
ℹ   database.js           | 100.00 |   100.00 |  100.00 |
ℹ   db-options.js         | 100.00 |   100.00 |  100.00 |
ℹ  controllers            |        |          |         |
ℹ   auth.controller.js    |  95.51 |    90.48 |  100.00 | 36-37 84-85
ℹ   catalog.controller.js |  89.27 |    84.81 |  100.00 | 15-16 23-24 49-50 57-58 67-68 78-82 90-91 97-101 111-112 115-124
ℹ  docs                   |        |          |         |
ℹ   index.js              | 100.00 |   100.00 |  100.00 |
ℹ   openapi.js            | 100.00 |   100.00 |  100.00 |
ℹ   schemas.js            | 100.00 |   100.00 |  100.00 |
ℹ  middlewares            |        |          |         |
ℹ   authenticate.js       | 100.00 |   100.00 |  100.00 |
ℹ   authorizeRole.js      |  81.82 |    83.33 |  100.00 | 4-5
ℹ  models                 |        |          |         |
ℹ   Artifact.js           | 100.00 |   100.00 |  100.00 |
ℹ   Character.js          | 100.00 |   100.00 |  100.00 |
ℹ   Element.js            | 100.00 |   100.00 |  100.00 |
ℹ   Food.js               | 100.00 |   100.00 |  100.00 |
ℹ   index.js              | 100.00 |   100.00 |  100.00 |
ℹ   RefreshToken.js       | 100.00 |   100.00 |  100.00 |
ℹ   Region.js             | 100.00 |   100.00 |  100.00 |
ℹ   User.js               | 100.00 |   100.00 |  100.00 |
ℹ   Weapon.js             | 100.00 |   100.00 |  100.00 |
ℹ  routes                 |        |          |         |
ℹ   auth.routes.js        | 100.00 |   100.00 |  100.00 |
ℹ   catalog.routes.js     |  88.10 |    75.00 |  100.00 | 68-72 75-79
ℹ   domains.routes.js     | 100.00 |   100.00 |  100.00 |
ℹ   enemies.routes.js     | 100.00 |   100.00 |  100.00 |
ℹ   materials.routes.js   | 100.00 |   100.00 |  100.00 |
ℹ  utils                  |        |          |         |
ℹ   farming.js            | 100.00 |    97.06 |  100.00 |
ℹ   token.js              |  94.44 |    71.43 |  100.00 | 6-7
ℹ   upgrade-costs.js      | 100.00 |    90.48 |  100.00 |
ℹ  validators             |        |          |         |
ℹ   catalog.js            | 100.00 |   100.00 |  100.00 |
ℹ all files               |  96.58 |    92.74 |   99.11 |
ℹ end of coverage report
```

</details>

## Perbaikan yang diuji ulang

- [Koneksi Supabase](https://github.com/Noryy17/0108_TeyvatArchive_PWS/commit/56a71fb141de2d86fda5d37b989ff20978f2505d) memakai CA khusus PostgreSQL dan tetap memverifikasi nama host.
- [Aset Swagger](https://github.com/Noryy17/0108_TeyvatArchive_PWS/commit/c5749181be38935c1cb6290d438820e56bb75ebe) tersedia di deployment Vercel. Browser dapat menjalankan permintaan dari halaman dokumentasi.
- [Registrasi](https://github.com/Noryy17/0108_TeyvatArchive_PWS/commit/a140fb8019707d7d3104927731b9e46436dac090) menyerahkan pembuatan ID kepada PostgreSQL tanpa memperluas izin peran aplikasi.
- [Koleksi Postman](https://github.com/Noryy17/0108_TeyvatArchive_PWS/commit/00b8fe532f201a93acc38b46c92e93954a0d0a77) memakai nama variabel `responseData` agar skrip pengujian dapat dijalankan di Newman.
