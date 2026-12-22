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

**Status pengembangan** · API menyediakan [autentikasi](docs/AUTH.md), enam koleksi katalog di PostgreSQL, serta [skill dan konstelasi karakter](#skill-dan-konstelasi). Server membaca detail skill dari [dataset lokal versi 7.3](src/data/teyvat-archive-7.3.json).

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
npm run dev
```

Skrip inisialisasi menambahkan `JWT_SECRET` ke `.env` lokal jika belum ada. Sinkronisasi menyiapkan tabel dari model Sequelize. Jalankan `db:seed` hanya di PostgreSQL lokal. Skrip mengisi enam koleksi dan memperbarui entri yang cocok dengan sumber. Sebanyak 120 dari 128 karakter memiliki wilayah dan elemen yang dibutuhkan untuk impor. Gunakan `npm start` untuk menjalankan server tanpa nodemon.

## Endpoint

Buka alamat berikut di browser atau Postman setelah server menampilkan pesan koneksi berhasil.

| Metode | Alamat lokal | Respons sukses |
| --- | --- | --- |
| GET | [`/`](http://localhost:3000/) | `200` · Pesan sambutan dan versi API `1.0.0` |
| GET | [`/api/health`](http://localhost:3000/api/health) | `200` · `{"success":true,"status":"online"}` |

Health check menunjukkan bahwa Express merespons. Server memeriksa koneksi PostgreSQL saat mulai berjalan, tanpa mengulang pemeriksaan itu pada setiap panggilan health check.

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

Setelah mengisi katalog, jalankan `npm run test:skills` untuk melihat tabel skill dan konstelasi Anastasya. Tes membuka server sementara dan hanya membaca database. Jalankan `npm run test:catalog` untuk menguji operasi katalog dengan data sementara.

Untuk menguji login, profil, rotasi token, dan logout, nyalakan PostgreSQL lokal lalu jalankan `npm run test:auth` dari folder proyek. [Cara menyimpan screenshot hasil tes](docs/AUTH.md#uji-otomatis-di-cmd).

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
- [ ] Menghubungkan material, drop musuh, jadwal domain, dan kalkulator kebutuhan upgrade.
- [ ] Melengkapi SRS, diagram use case, dokumentasi Swagger, dan pengujian Postman.
- [ ] Menguji deployment aplikasi di Vercel dengan PostgreSQL di Supabase.

<details>
<summary><b>Jurnal pengembangan</b></summary>

| Tanggal | Perubahan |
| --- | --- |
| 16 Desember 2026 | Inisialisasi repository. |
| 21 Desember 2026 | Setup backend, konfigurasi database, root dan health check, dokumentasi arsitektur, serta bukti pengujian awal. |
| 21 Desember 2026 | Penambahan model dan relasi, sinkronisasi tabel, dataset 7.3, autentikasi, dan tes integrasi. |
| 22 Desember 2026 | Impor katalog, pengujian CRUD, serta endpoint skill dan konstelasi karakter. |

</details>

## Sumber dan kredit

Data komunitas diolah dari [theBowja/genshin-db](https://github.com/theBowja/genshin-db/tree/9388a11633b8a1d286b78742f4c93635cf7d8b89) dan [genshin-db-dist](https://github.com/theBowja/genshin-db-dist/tree/005ae9d5174620f2dc82da2aeed4a5d3fce64ef1/data/gzips) rilis `v5.2.17`. Versi game mengikuti label sumber. Rincian asal dan lisensi tersedia pada bagian `metadata` dan `credits` di JSON.

Proyek akademik independen. Genshin Impact dan materi game terkait merupakan milik pemegang hak masing-masing. Banner menggunakan gambar pilihan pengelola proyek dengan animasi tambahan pada langit, bunga, dan air.

---

<div align="center">
  <b>Pengembangan Web Service</b> · Universitas Muhammadiyah Yogyakarta<br>
  <a href="https://github.com/Noryy17">Noryy17</a>　✦　<a href="docs/DESIGN-SYSTEM.md">Panduan visual</a>　✦　<a href="#mulai-lokal">Mulai lokal</a>
</div>
