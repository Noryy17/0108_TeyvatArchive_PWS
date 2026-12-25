<div align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/assets/teyvat-moon.webp">
    <img src="docs/assets/teyvat-moon.gif" width="100%" alt="Seorang pengembara di bawah bulan purnama, di tengah hamparan bunga biru Teyvat">
  </picture>
  <h1>✦ Teyvat Archive ✦</h1>
  <p><b>Genshin Impact REST API</b> · Node.js · Express · Sequelize · PostgreSQL</p>
  <p><a href="#mulai-lokal"><b>Mulai lokal</b></a>　✦　<a href="#endpoint">Endpoint</a>　✦　<a href="docs/SYSTEM-DESIGN.md">Arsitektur & ERD</a>　✦　<a href="#bukti-pengujian">Bukti pengujian</a>　✦　<a href="#progres">Progres</a></p>
</div>

Dari karakter hingga lokasi farming, **Teyvat Archive** menghubungkan setiap kebutuhan upgrade dengan sumber materialnya. Proyek ini dikembangkan untuk mata kuliah Pengembangan Web Service di Universitas Muhammadiyah Yogyakarta.

<img src="docs/assets/teyvat-index.png" width="100%" alt="Arsip 7.3 berisi 128 karakter, 259 senjata, 535 material, dan 39 domain.">

**[Buka Swagger UI](https://teyvat-archive-0108.vercel.app/api-docs/)** · [OpenAPI JSON](https://teyvat-archive-0108.vercel.app/openapi.json) · [Hasil pengujian](docs/TEST-RESULTS.md)

### Demo dari HP atau laptop

Tanpa instalasi atau login, buka [profil Anastasya](https://teyvat-archive-0108.vercel.app/api/characters?source_id=10000149), [skill dan konstelasi](https://teyvat-archive-0108.vercel.app/api/characters/6/skills), lalu [rencana farming](https://teyvat-archive-0108.vercel.app/api/characters/6/farming). Cari `total.mora` di dalam `data`. Enam tahap ascension dan satu talent level 1–10 membutuhkan **2.072.500 Mora**. ID `6` berlaku di database demo saat pengujian.

Untuk menjalankan permintaan sendiri, buka [GET /api/health di Swagger](https://teyvat-archive-0108.vercel.app/api-docs/#/Server/get_api_health) → **Try it out** → **Execute**. Hasil yang diharapkan adalah HTTP `200` dan status `online`.

PostgreSQL menyimpan akun, sesi, dan enam koleksi katalog. API menghubungkan karakter dengan skill, biaya upgrade, drop musuh, serta jadwal domain dari [dataset 7.3](src/data/teyvat-archive-7.3.json). Dari 128 entri karakter, 120 memenuhi syarat impor. Delapan lainnya masih menunggu data wilayah.

[SRS dan use case](docs/SRS.md) · [ERD](docs/diagrams/erd.svg) · [Deployment dan verifikasi](docs/DEPLOYMENT.md)

## Catatan petualang

### Amber · Mondstadt

**Pyro** · Bow · ★★★★　|　**Elemental Skill** · Explosive Puppet　|　**Elemental Burst** · Fiery Rain

Ingin menaikkan Amber? Ini contoh cara membaca arsip, dari kebutuhan karakter sampai lokasi farming. Jumlah di bawah adalah sebagian dari kebutuhan untuk enam tahap ascension atau satu talent dari level 1 ke 10.

| Kebutuhan | Material | Jumlah | Sumber |
| --- | --- | ---: | --- |
| Ascension | Small Lamp Grass | 168 | Wolvendom dan Whispering Woods |
| Ascension | Everflame Seed | 46 | Pyro Regisvine |
| Ascension | Firm Arrowhead | 18 | Hilichurl Shooter |
| Talent | Guide to Freedom | 21 | Forsaken Rift · Senin, Kamis, Minggu |
| Talent | Dvalin's Sigh | 6 | Stormterror · Weekly Boss |

<details>
<summary><b>Telusuri skill Amber langsung dari JSON</b></summary>

Dari root proyek, jalankan perintah berikut. Cukup gunakan Node.js tanpa menyalakan server.

```cmd
node -e "const d=require('./src/data/teyvat-archive-7.3.json'); const c=d.characters.find(x=>x.name==='Amber'); console.log(c.name, c.element_name); console.table(d.skill_sets.find(s=>c.skill_set_ids.includes(s.source_id)).skills)"
```

Perintah ini mengikuti relasi dari `characters.skill_set_ids` ke `skill_sets.source_id`. Hasilnya memuat **Sharpshooter**, **Explosive Puppet**, **Fiery Rain**, dan tiga talent pasif.

</details>

<details>
<summary><b>Buka indeks lengkap dan validasi dataset 7.3</b></summary>

| Koleksi | Isi |
| --- | --- |
| Dunia | 8 wilayah dan 7 elemen |
| Karakter | 128 entri dan 131 set skill beserta konstelasi |
| Perlengkapan | 259 senjata dan 65 set artefak |
| Persediaan | 413 makanan dan 535 material |
| Musuh | 210 biasa, 78 elite, 50 world boss, 15 weekly boss |
| Domain | 39 pintu masuk dengan 288 tantangan |

**Cek jumlah data di CMD.** Perintah ini menghitung isi setiap koleksi dan membandingkannya dengan metadata. Hasil `PASS` menandakan versi dan jumlah cocok. Akurasi isi game perlu diperiksa terpisah.

```cmd
node -e "const d=require('./src/data/teyvat-archive-7.3.json'), a=require('node:assert/strict'), rows={}; for(const [k,v] of Object.entries(d)){if(Array.isArray(v)) rows[k]=v.length} rows.challenges=d.domains.flatMap(x=>x.challenges).length; for(const k of Object.keys(rows)) a.equal(rows[k],d.metadata.counts[k],k); a.equal(d.metadata.game_version,'7.3'); console.table(rows); console.log('PASS - Teyvat Archive 7.3 - Dataset counts verified')"
```

Delapan karakter belum memiliki wilayah di sumber dan 31 musuh belum memiliki data drop. Lihat [batasan data dan aturan impor](docs/SYSTEM-DESIGN.md#impor-katalog) sebelum menjalankan seeder.

</details>

## Mulai lokal

Siapkan Node.js, npm, Git, dan PostgreSQL. Lingkungan pengembangan awal menggunakan Node.js 22.18.0 dan npm 10.9.3.

**1. Siapkan proyek** di Windows CMD. Jika sudah punya salinan lokal, buka folder yang berisi `package.json` dan lewati dua baris pertama.

```cmd
git clone https://github.com/Noryy17/0108_TeyvatArchive_PWS.git
cd 0108_TeyvatArchive_PWS
npm ci
if not exist .env copy .env.example .env
```

**2. Siapkan database.** Buat database berikut sekali melalui pgAdmin atau psql jika belum ada.

```sql
CREATE DATABASE teyvat_archive;
```

Isi `DB_USER` dan `DB_PASSWORD` di `.env` sesuai akun PostgreSQL lokal. [Contoh konfigurasi](.env.example) menggunakan host `localhost`, port database `5432`, dan port aplikasi `3000`. Simpan kredensial hanya di komputer lokal.

**3. Sinkronkan tabel dan jalankan server.**

```cmd
node src/scripts/init-auth.js
npm run db:sync
npm run db:seed
npm run admin:create
npm test
npm run dev
```

Skrip inisialisasi menambahkan `JWT_SECRET` ke `.env` lokal jika belum ada. Sinkronisasi menyiapkan tabel dari model Sequelize. Jalankan `db:seed` hanya di PostgreSQL lokal. Skrip mengisi enam koleksi dan memperbarui entri yang cocok dengan sumber. Sebanyak 120 dari 128 karakter memiliki wilayah dan elemen yang dibutuhkan untuk impor. Gunakan `npm start` untuk menjalankan server tanpa nodemon.

Simpan kredensial admin lokal di `.env.admin.local` secara privat. Perintah pembuatan admin bisa dijalankan lagi tanpa mengganti akun yang sama.

## Endpoint

Gunakan **[Swagger UI online](https://teyvat-archive-0108.vercel.app/api-docs/)**. Untuk pengembangan di laptop, jalankan `npm run dev`, lalu buka [Swagger UI lokal](http://localhost:3000/api-docs/) atau [OpenAPI JSON lokal](http://localhost:3000/openapi.json). Dokumentasi memuat 56 operasi pada 32 path. Jika kamu mengubah `PORT`, sesuaikan alamat lokalnya.

### Coba API di Swagger UI

1. Buka **Server** → **GET /api/health** → **Try it out** → **Execute**. Pastikan status HTTP `200` dan `status` bernilai `online`.
2. Di **Karakter**, buka **GET /api/characters**, isi `source_id` dengan `10000149`, lalu jalankan permintaan. Catat `data[0].id` untuk Anastasya.
3. Jalankan **GET /api/characters/{id}/farming** dengan ID lokal tersebut. Untuk menghitung tiga talent sekaligus, isi `talent_count` dengan `3`. Lihat `data.total.mora` dan `data.total.materials`.
4. Untuk mencoba akses akun, gunakan **Autentikasi** → **register** lalu **login** dengan akun uji. Tempel hanya `data.accessToken` ke **Authorize** tanpa awalan `Bearer`. Jalankan **GET /api/auth/me**. Setelah selesai, jalankan **POST /api/auth/logout** dan bersihkan token di **Authorize**.

Operasi tulis katalog memerlukan admin dan benar-benar mengubah database. Gunakan data uji. Jangan masukkan password, access token, refresh token atau isi header Authorization ke screenshot.

### Katalog dan farming

| Tujuan | Permintaan GET |
| --- | --- |
| Cari karakter, senjata, makanan, artefak, wilayah atau elemen | `/api/characters`, `/api/weapons`, `/api/foods`, `/api/artifacts`, `/api/regions`, `/api/elements` |
| Hitung biaya sebagian | `/api/characters/{id}/materials?ascension_from=4&ascension_to=6&talent_from=8&talent_to=10` |
| Lihat asal material dan biaya upgrade | `/api/characters/{id}/farming` |
| Cari material | [Fairy Wormwood](http://localhost:3000/api/materials?search=Fairy%20Wormwood) |
| Temukan musuh berdasarkan drop | [Shattered Stability Anchor](http://localhost:3000/api/materials/113093/enemies) |
| Lihat hadiah boss mingguan | [Matrix of Eternally Transcendent Algorithms](http://localhost:3000/api/weekly-bosses/29170101) |
| Temukan domain berdasarkan material dan hari | [Teachings of Charity pada Senin](http://localhost:3000/api/materials/104365/domains?day=Senin) |

Enam koleksi PostgreSQL memakai `id` lokal. Material, musuh, boss mingguan, dan domain memakai `source_id` dataset. Perhitungan awal mencakup ascension tahap 0–6 dan satu talent level 1–10. EXP karakter dan senjata tidak termasuk. Nilai `null` pada jadwal atau drop berarti data belum tersedia.

### Status server

| Metode | Alamat lokal | Respons sukses |
| --- | --- | --- |
| GET | [`/`](http://localhost:3000/) | `200` · Pesan sambutan dan versi API `1.0.0` |
| GET | [`/api/health`](http://localhost:3000/api/health) | `200` · `{"success":true,"status":"online"}` |

Health check menunjukkan bahwa Express merespons. Saat dijalankan secara lokal, `src/server.js` memeriksa koneksi PostgreSQL sebelum membuka port. Di Vercel, gunakan [pencarian karakter](https://teyvat-archive-0108.vercel.app/api/characters?source_id=10000149) untuk menguji koneksi database.

### Skill dan konstelasi

`GET /api/characters/:id/skills` bisa dibuka tanpa token. Contoh untuk **Anastasya · Cryo** di dataset 7.3.

1. Buka [pencarian Anastasya](http://localhost:3000/api/characters?source_id=10000149). Salin nilai `data[0].id` dari hasil pencarian.
2. Ganti `:id` pada `http://localhost:3000/api/characters/:id/skills` dengan ID lokal tadi. ID ini bisa berbeda di setiap database.
3. Baca `data.skill_sets[0].skills` untuk melihat serangan dan talent pasif. Buka `data.skill_sets[0].constellations` untuk melihat C1–C6.

| Status | Arti |
| --- | --- |
| `200` | Respons memuat `id`, `name`, dan `skill_sets`. Karakter lokal tanpa pasangan di dataset mendapat daftar kosong. |
| `400` | ID harus berupa bilangan bulat positif hingga 2147483647. |
| `404` | Karakter belum ada di PostgreSQL. |

### Autentikasi

| Metode | Route | Akses |
| --- | --- | --- |
| POST | `/api/auth/register` | Publik · username, email, password |
| POST | `/api/auth/login` | Publik · email, password |
| GET | `/api/auth/me` | Bearer access token |
| POST | `/api/auth/refresh` | Refresh token di body JSON |
| POST | `/api/auth/logout` | Bearer access token |

[Panduan autentikasi dan pengujian](docs/AUTH.md) · [Koleksi Postman](docs/postman/Teyvat-Auth.postman_collection.json)

## Bukti pengujian

**25 Desember 2026** · 86/86 tes Node.js lulus. Newman menjalankan 57 permintaan Postman dengan 58 pemeriksaan yang lulus. Seluruh 27 operasi GET publik pada spesifikasi OpenAPI merespons HTTP `200` di Vercel. [Buka laporan tes, cakupan kode dan hasil uji akses](docs/TEST-RESULTS.md).

| Swagger UI di Vercel | Hasil Execute untuk GET /api/health |
| :---: | :---: |
| [![Halaman dokumentasi Teyvat Archive](docs/screenshots/14-swagger-production.jpg)](docs/screenshots/14-swagger-production.jpg) | [![Respons 200 dan status online dari deployment publik](docs/screenshots/15-health-production.jpg)](docs/screenshots/15-health-production.jpg) |

Jalankan `npm test` dari folder proyek setelah menyiapkan PostgreSQL lokal, konfigurasi autentikasi, dan data seed. Tes membuka server sementara sendiri. Tes autentikasi dan katalog memakai akun serta entri uji sementara.

| Perintah | Fokus |
| --- | --- |
| `npm run test:auth` | Login, JWT, sesi dan logout |
| `npm run test:catalog` | CRUD, hak akses, pencarian dan pagination |
| `npm run test:skills` | Skill dan konstelasi |
| `npm run test:materials` | Biaya ascension dan talent |
| `npm run test:enemies` | Musuh dan drop |
| `npm run test:domains` | Jadwal, boss mingguan dan farming |
| `npm run test:docs` | OpenAPI, aset Swagger UI, GET publik dan akses tanpa token |
| `npm run verify:api -- https://teyvat-archive-0108.vercel.app` | Periksa deployment publik, akses tanpa token dan kalkulasi farming tanpa mengubah data |

[Panduan bukti tes autentikasi](docs/AUTH.md#uji-otomatis-di-cmd)

### Koleksi Postman

- [Autentikasi](docs/postman/Teyvat-Auth.postman_collection.json) menguji 11 permintaan dengan akun contoh.
- [Katalog lokal](docs/postman/Teyvat-Catalog.postman_collection.json) menguji 46 permintaan terhadap localhost port 3000. Setelah impor, masukkan `adminEmail` dan `adminPassword` sebagai nilai environment lokal Postman dari `.env.admin.local`. Jangan bagikan atau sinkronkan rahasia. Jalankan koleksi lengkap berurutan, satu iterasi, dengan penyimpanan respons dinonaktifkan. Entri sementara berawalan TA dihapus pada akhir alur. Jika proses berhenti, periksa entri uji sebelum menghapusnya.

### Bukti tersimpan

[Validasi](docs/screenshots/05-dataset-validation.png) · [Karakter](docs/screenshots/06-character-data.png) · [Skill](docs/screenshots/07-character-skills.png) · [Material](docs/screenshots/08-ascension-materials.png) · [Musuh dan domain](docs/screenshots/09-enemies-domains.png)

[Tes auth](docs/screenshots/10-auth-integration.png) · [Postman 1](docs/screenshots/11-auth-postman1.png) · [Postman 2](docs/screenshots/11-auth-postman2.png) · [Impor](docs/screenshots/12-database-seeding.png) · [Impor ulang](docs/screenshots/13-seeder-idempotency.png)

Klik gambar untuk membaca hasil pengujian dalam ukuran penuh.

| Server dan koneksi PostgreSQL | Tabel database |
| :---: | :---: |
| [![Terminal menampilkan koneksi PostgreSQL dan server aktif](docs/screenshots/01-server-startup.png)](docs/screenshots/01-server-startup.png) | [![Daftar tabel PostgreSQL hasil sinkronisasi](docs/screenshots/04-database-tables.png)](docs/screenshots/04-database-tables.png) |
| **GET /** | **GET /api/health** |
| [![Pesan sambutan API](docs/screenshots/02-root-endpoint.png)](docs/screenshots/02-root-endpoint.png) | [![Status online dari health check](docs/screenshots/03-health-check.png)](docs/screenshots/03-health-check.png) |

## Progres

- [x] Menyiapkan Express, koneksi PostgreSQL, dan dua endpoint dasar.
- [x] Mendefinisikan delapan model beserta relasi dan skrip sinkronisasi.
- [x] Menyusun [desain sistem dan ERD](docs/SYSTEM-DESIGN.md), mengarsipkan dataset 7.3, serta mendokumentasikan pengujian awal.
- [x] Register, login, profil, JWT, rotasi refresh token, logout, middleware peran, dan tes integrasi lokal.
- [x] Membatasi perubahan katalog ke akun admin.
- [x] Menyusun seeder, validasi input, penanganan error, serta operasi tambah, baca, ubah, hapus, dan pencarian untuk wilayah, elemen, karakter, makanan, senjata, dan artefak.
- [x] Menampilkan skill dan konstelasi karakter melalui API dan menguji responsnya.
- [x] Menghubungkan material, drop musuh, jadwal domain, dan kalkulator kebutuhan upgrade.
- [x] Menyediakan Swagger UI, OpenAPI 3.0.3 dan pengujian dokumentasi melalui HTTP.
- [x] Menyiapkan SRS, diagram use case dan ERD.
- [x] Mengisi enam katalog di Supabase dan menyediakan koleksi Postman untuk pengujian admin.
- [x] Menjalankan kedua koleksi Postman melalui Newman dan menyimpan [hasilnya](docs/TEST-RESULTS.md#postman-dan-newman).
- [x] Menguji deployment Vercel dengan PostgreSQL Supabase, termasuk login, rotasi sesi, pembatasan akses dan CRUD admin.

<details>
<summary><b>Jurnal pengembangan</b></summary>

| Tanggal | Perubahan |
| --- | --- |
| 16 Desember 2026 | Inisialisasi repository. |
| 21 Desember 2026 | Setup backend, konfigurasi database, root dan health check, dokumentasi arsitektur, serta bukti pengujian awal. |
| 21 Desember 2026 | Penambahan model dan relasi, sinkronisasi tabel, dataset 7.3, autentikasi, dan tes integrasi. |
| 22 Desember 2026 | Impor katalog, pengujian CRUD, serta endpoint skill dan konstelasi karakter. |
| 22 Desember 2026 | Kalkulator material, drop musuh, domain, boss mingguan, farming, dan Swagger UI. |
| 24 Desember 2026 | Pemisahan controller, pengujian enam katalog, konfigurasi Vercel, Supabase, diagram dan SRS. Tes lokal lulus 84/84. |
| 25 Desember 2026 | Verifikasi TLS Supabase, perbaikan aset Swagger dan registrasi, pengujian Vercel, perbaikan kompatibilitas Newman, serta laporan tes. |

</details>

## Sumber dan kredit

Data komunitas diolah dari [theBowja/genshin-db](https://github.com/theBowja/genshin-db/tree/9388a11633b8a1d286b78742f4c93635cf7d8b89) dan [genshin-db-dist](https://github.com/theBowja/genshin-db-dist/tree/005ae9d5174620f2dc82da2aeed4a5d3fce64ef1/data/gzips) rilis `v5.2.17`. Versi game mengikuti label sumber. Rincian asal dan lisensi tersedia pada bagian `metadata` dan `credits` di JSON.

Proyek akademik independen. Genshin Impact dan materi game terkait merupakan milik pemegang hak masing-masing. Banner menggunakan gambar pilihan pengelola proyek dengan animasi tambahan pada langit, bunga, dan air.

---

<div align="center">
  <b>Pengembangan Web Service</b> · Universitas Muhammadiyah Yogyakarta<br>
  <a href="https://github.com/Noryy17">Noryy17</a>　✦　<a href="docs/DESIGN-SYSTEM.md">Panduan visual</a>　✦　<a href="#mulai-lokal">Mulai lokal</a>
</div>
