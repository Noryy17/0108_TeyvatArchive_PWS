<div align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/assets/teyvat-moon.webp">
    <img src="docs/assets/teyvat-moon.gif" width="100%" alt="Seorang pengembara di bawah bulan purnama, di tengah hamparan bunga biru Teyvat">
  </picture>
  <h1>✦ Teyvat Archive ✦</h1>
  <p><b>Genshin Impact REST API</b> · Node.js · Express · Sequelize · PostgreSQL</p>
  <p><a href="#tautan-project"><b>Tautan project</b></a>　✦　<a href="#fitur">Fitur</a>　✦　<a href="#mulai-lokal">Mulai lokal</a>　✦　<a href="#endpoint">Endpoint</a>　✦　<a href="#progres">Progres</a></p>
</div>

**Teyvat Archive** adalah REST API untuk mencari data Genshin Impact dan menyusun rencana farming. Pilih satu karakter, lalu API menghitung material upgrade yang dibutuhkan, musuh yang menjatuhkannya, dan jadwal domainnya.

Project ini dibuat untuk mata kuliah Pengembangan Web Service, Universitas Muhammadiyah Yogyakarta.

<img src="docs/assets/teyvat-index.png" width="100%" alt="Arsip 7.3 berisi 128 karakter, 259 senjata, 535 material, dan 39 domain.">

## Tautan project

| Berkas | Tautan |
| --- | --- |
| Repository | [Noryy17/0108_TeyvatArchive_PWS](https://github.com/Noryy17/0108_TeyvatArchive_PWS) |
| API di Vercel | [teyvat-archive-0108.vercel.app](https://teyvat-archive-0108.vercel.app) |
| Swagger UI | [Buka /api-docs](https://teyvat-archive-0108.vercel.app/api-docs/) · [OpenAPI JSON](https://teyvat-archive-0108.vercel.app/openapi.json) |
| ERD | [Google Docs](https://docs.google.com/document/d/1RZY7anecTFpVUr5v9a234m8MSuI6DBDnCIODPl6aUBk/edit?usp=sharing) · [Gambar](docs/diagrams/erd.svg) |
| Use case diagram |.[Google Dock] [(https://docs.google.com/document/d/1iBDVqg7GX5lt_GFWRtpP0tY3OOMilStMXLbn19-en9s/edit?usp=sharing) · [Gambar](docs/diagrams/use-case.svg) |
| Dokumen pendukung | [SRS](docs/SRS.md) · [Rancangan sistem](docs/SYSTEM-DESIGN.md) · [Hasil pengujian](docs/TEST-RESULTS.md) |

### Coba tanpa instalasi

Buka tiga tautan ini secara berurutan. Tidak perlu login.

1. [Cari karakter Anastasya](https://teyvat-archive-0108.vercel.app/api/characters?source_id=10000149).
2. [Lihat skill dan konstelasinya](https://teyvat-archive-0108.vercel.app/api/characters/6/skills).
3. [Lihat rencana farming-nya](https://teyvat-archive-0108.vercel.app/api/characters/6/farming). Nilai `data.total.mora` adalah **2.072.500**, yaitu biaya enam tahap ascension dan satu talent dari level 1 ke 10.

## Fitur

| Fitur | Yang bisa dilakukan | Akses |
| --- | --- | --- |
| Enam katalog | Mencari, memfilter, dan melihat detail karakter, senjata, makanan, artefak, wilayah, dan elemen | Publik |
| Pengelolaan katalog | Menambah, mengubah, dan menghapus entri di keenam katalog | Admin |
| Skill dan konstelasi | Melihat serangan, talent pasif, dan C1 sampai C6 | Publik |
| Kalkulator upgrade | Menghitung Mora dan material untuk rentang ascension dan talent | Publik |
| Rencana farming | Menampilkan musuh, domain, dan jadwal untuk setiap material | Publik |
| Akun dan sesi | Mendaftar, login, melihat profil, memperbarui sesi, dan logout | Pengguna |

### Pemenuhan ketentuan

| Ketentuan | Implementasi |
| --- | --- |
| Authentication | Register, login, JWT access token, dan refresh token yang diganti setiap kali dipakai |
| Authorization | Dua peran, `user` dan `admin` |
| Minimal 4 entitas utama berelasi | 6 entitas: `regions`, `elements`, `characters`, `weapons`, `foods`, `artifacts` |
| Minimal 5 fitur CRUDS | 6 katalog dengan create, read, update, delete, dan search |
| Validasi dan error handling | Respons JSON dengan status `400`, `401`, `403`, `404`, `409`, `413`, `500`, dan `503` |
| Dokumentasi API | OpenAPI 3.0.3 dengan 56 operasi pada 32 path |
| Deployment | Vercel untuk Express dan Supabase untuk PostgreSQL |
| File storage (opsional) | Belum dibuat. Alamat gambar dapat disimpan di kolom `image_url` |

## Rancangan

```mermaid
flowchart LR
    C["Client<br>Swagger, Postman"] --> R["Routes"]
    R --> M["Middleware<br>JWT dan peran"]
    M --> K["Controller"]
    R --> K
    K --> O["Model Sequelize"]
    O --> P[("PostgreSQL")]
    R --> J["JSON 7.3<br>skill, material, musuh, domain"]
    classDef navy fill:#123971,stroke:#B9E5FF,color:#F0F7FF
    classDef frost fill:#DEEFFD,stroke:#3B709B,color:#07152E
    class P,J navy
    class C,R,M,K,O frost
```

Akun, sesi, dan enam katalog disimpan di PostgreSQL. Data skill, material, musuh, dan domain hanya dibaca, sehingga disimpan di [dataset JSON 7.3](src/data/teyvat-archive-7.3.json).

| Folder | Isi |
| --- | --- |
| `src/routes` | Alamat endpoint |
| `src/middlewares` | Pemeriksaan access token dan peran |
| `src/controllers` | Logika autentikasi dan katalog |
| `src/models` | Delapan model Sequelize dan relasinya |
| `src/validators`, `src/utils` | Validasi input, token, kalkulator upgrade, dan pencarian farming |
| `src/docs` | Spesifikasi OpenAPI dan tampilan Swagger UI |
| `src/scripts` | Persiapan database, admin, dan deployment |
| `tests` | Tes integrasi |

### ERD

[![ERD berisi delapan tabel. regions dan elements terhubung ke characters. regions juga terhubung ke weapons, foods, dan artifacts. users terhubung ke refresh_tokens.](docs/diagrams/erd.svg)](docs/diagrams/erd.svg)

[Baca kamus data dan alasan rancangan di Google Docs](https://docs.google.com/document/d/1yzHCXlc-2gdKsCPWLJeHG6ZSCI5PTrtYMrFp7FVOxKo/edit?usp=sharing)

### Use case diagram

[![Use case diagram berisi tiga aktor. Pengunjung memakai fitur publik, Pengguna mengelola sesi, dan Admin mengelola katalog.](docs/diagrams/use-case.svg)](docs/diagrams/use-case.svg)

[Baca daftar use case dan skenarionya di Google Docs](https://docs.google.com/document/d/1H7pMfgJsTXHKEcew1fBDOtqelDdRu2rY8nICjOPZwe4/edit?usp=sharing)

## Mulai lokal

Siapkan Node.js 22, npm, Git, dan PostgreSQL. Perintah di bawah ditulis untuk Windows CMD.

**1. Ambil project dan pasang dependensi.**

```cmd
git clone https://github.com/Noryy17/0108_TeyvatArchive_PWS.git
cd 0108_TeyvatArchive_PWS
npm ci
if not exist .env copy .env.example .env
```

**2. Buat database** melalui pgAdmin atau psql, lalu isi `DB_USER` dan `DB_PASSWORD` di berkas `.env`.

```sql
CREATE DATABASE teyvat_archive;
```

**3. Siapkan tabel, data, dan akun admin.**

```cmd
node src/scripts/init-auth.js
npm run db:sync
npm run db:seed
npm run admin:create
```

| Perintah | Kegunaan |
| --- | --- |
| `init-auth.js` | Mengisi `JWT_SECRET` di `.env` jika masih kosong |
| `db:sync` | Membuat tabel dari model Sequelize |
| `db:seed` | Mengisi enam katalog dari dataset 7.3. Aman dijalankan ulang |
| `admin:create` | Membuat admin lokal dan menyimpan kredensialnya di `.env.admin.local` |

**4. Jalankan server**, lalu buka [localhost:3000/api-docs](http://localhost:3000/api-docs/).

```cmd
npm run dev
```

> [!IMPORTANT]
> Jangan mengunggah `.env` dan `.env.admin.local`. Keduanya berisi kredensial dan sudah dikecualikan dari Git.

Untuk menjalankan API di Vercel dan Supabase, ikuti [panduan deployment](docs/DEPLOYMENT.md).

## Endpoint

Daftar lengkap beserta contoh request dan response tersedia di [Swagger UI](https://teyvat-archive-0108.vercel.app/api-docs/).

### Katalog

Ganti `{koleksi}` dengan `characters`, `weapons`, `foods`, `artifacts`, `regions`, atau `elements`.

| Metode | Alamat | Kegunaan | Akses |
| --- | --- | --- | --- |
| GET | `/api/{koleksi}` | Mencari entri dengan `search`, `page`, `limit`, dan filter | Publik |
| GET | `/api/{koleksi}/{id}` | Melihat detail | Publik |
| POST | `/api/{koleksi}` | Menambah entri | Admin |
| PUT | `/api/{koleksi}/{id}` | Mengganti seluruh isi entri | Admin |
| PATCH | `/api/{koleksi}/{id}` | Mengubah sebagian isi entri | Admin |
| DELETE | `/api/{koleksi}/{id}` | Menghapus entri | Admin |

### Farming

| Metode | Alamat | Kegunaan |
| --- | --- | --- |
| GET | `/api/characters/{id}/skills` | Skill dan konstelasi karakter |
| GET | `/api/characters/{id}/materials` | Biaya ascension dan talent |
| GET | `/api/characters/{id}/farming` | Biaya beserta sumber setiap material |
| GET | `/api/materials`, `/api/materials/{id}` | Daftar dan detail material |
| GET | `/api/materials/{id}/enemies` | [Musuh yang menjatuhkan material](https://teyvat-archive-0108.vercel.app/api/materials/113093/enemies) |
| GET | `/api/materials/{id}/domains` | [Domain untuk material pada hari tertentu](https://teyvat-archive-0108.vercel.app/api/materials/104365/domains?day=Senin) |
| GET | `/api/enemies`, `/api/enemies/{id}` | Musuh dan hadiahnya |
| GET | `/api/weekly-bosses`, `/api/weekly-bosses/{id}` | [Boss mingguan dan hadiahnya](https://teyvat-archive-0108.vercel.app/api/weekly-bosses/29170101) |
| GET | `/api/domains`, `/api/domains/{id}` | Domain, jadwal, dan tantangannya |

Rentang upgrade dapat diatur. Contoh ini menghitung ascension tahap 4 ke 6 dan tiga talent dari level 8 ke 10. Biaya EXP karakter dan senjata tidak dihitung.

```http
GET /api/characters/6/farming?ascension_from=4&ascension_to=6&talent_from=8&talent_to=10&talent_count=3
```

> [!NOTE]
> Karakter dan lima katalog lain memakai `id` dari PostgreSQL. Material, musuh, boss mingguan, dan domain memakai `source_id` dari dataset. Nilai `null` pada jadwal atau hadiah berarti datanya belum tersedia.

### Autentikasi

| Metode | Alamat | Yang dikirim |
| --- | --- | --- |
| POST | `/api/auth/register` | `username`, `email`, `password` |
| POST | `/api/auth/login` | `email`, `password` |
| GET | `/api/auth/me` | Bearer access token |
| POST | `/api/auth/refresh` | `refreshToken` |
| POST | `/api/auth/logout` | Bearer access token |

Untuk mencobanya di Swagger UI:

1. Jalankan **register**, lalu **login** dengan akun uji.
2. Salin nilai `data.accessToken`.
3. Klik **Authorize**, lalu tempel token tanpa kata `Bearer`.
4. Jalankan **GET /api/auth/me**. Profil akun akan muncul.

Access token berlaku paling lama 15 menit dan sesi berlaku 7 hari. Aturan lengkapnya ada di [panduan autentikasi](docs/AUTH.md).

### Status server

| Metode | Alamat | Kegunaan |
| --- | --- | --- |
| GET | [`/`](https://teyvat-archive-0108.vercel.app/) | Pesan sambutan dan versi API |
| GET | [`/api/health`](https://teyvat-archive-0108.vercel.app/api/health) | Memeriksa apakah Express merespons, tanpa memeriksa database |

## Bukti pengujian

| Pengujian pada 25 Desember 2026 | Hasil |
| --- | --- |
| Tes otomatis Node.js dengan PostgreSQL lokal | 86 dari 86 lulus |
| Koleksi Postman melalui Newman | 57 permintaan, 58 pemeriksaan lulus |
| Seluruh GET publik di Vercel | 27 dari 27 merespons `200` |

[Buka laporan lengkap](docs/TEST-RESULTS.md)

| Swagger UI di Vercel | Respons GET /api/health |
| :---: | :---: |
| [![Halaman Swagger UI Teyvat Archive](docs/screenshots/14-swagger-production.jpg)](docs/screenshots/14-swagger-production.jpg) | [![Respons 200 dengan status online](docs/screenshots/15-health-production.jpg)](docs/screenshots/15-health-production.jpg) |

Jalankan semua tes setelah menyelesaikan langkah [Mulai lokal](#mulai-lokal).

```cmd
npm test
```

<details>
<summary><b>Jalankan satu kelompok tes</b></summary>

| Perintah | Yang diuji |
| --- | --- |
| `npm run test:auth` | Login, JWT, sesi, dan logout |
| `npm run test:catalog` | CRUDS, hak akses, dan pagination |
| `npm run test:skills` | Skill dan konstelasi |
| `npm run test:materials` | Biaya ascension dan talent |
| `npm run test:enemies` | Musuh dan hadiahnya |
| `npm run test:domains` | Jadwal domain, boss mingguan, dan farming |
| `npm run test:docs` | OpenAPI, Swagger UI, dan akses tanpa token |
| `npm run verify:api -- https://teyvat-archive-0108.vercel.app` | Deployment publik, tanpa mengubah data |

</details>

<details>
<summary><b>Lihat screenshot lainnya</b></summary>

| Tahap | Bukti |
| --- | --- |
| Server dan database | [Server aktif](docs/screenshots/01-server-startup.png) · [Endpoint utama](docs/screenshots/02-root-endpoint.png) · [Health check](docs/screenshots/03-health-check.png) · [Tabel PostgreSQL](docs/screenshots/04-database-tables.png) |
| Dataset | [Validasi](docs/screenshots/05-dataset-validation.png) · [Karakter](docs/screenshots/06-character-data.png) · [Skill](docs/screenshots/07-character-skills.png) · [Material](docs/screenshots/08-ascension-materials.png) · [Musuh dan domain](docs/screenshots/09-enemies-domains.png) |
| Autentikasi | [Tes integrasi](docs/screenshots/10-auth-integration.png) · [Postman 1](docs/screenshots/11-auth-postman1.png) · [Postman 2](docs/screenshots/11-auth-postman2.png) |
| Impor data | [Impor pertama](docs/screenshots/12-database-seeding.png) · [Impor ulang](docs/screenshots/13-seeder-idempotency.png) |

</details>

### Koleksi Postman

| Koleksi | Isi | Persiapan |
| --- | --- | --- |
| [Autentikasi](docs/postman/Teyvat-Auth.postman_collection.json) | 11 permintaan | Server lokal aktif |
| [Katalog](docs/postman/Teyvat-Catalog.postman_collection.json) | 46 permintaan | Isi `adminEmail` dan `adminPassword` di environment lokal Postman dari `.env.admin.local` |

Jalankan setiap koleksi secara berurutan, satu iterasi, dengan penyimpanan respons dinonaktifkan. Koleksi katalog membuat entri uji berawalan `TA` dan menghapusnya di akhir. Jika proses terhenti, periksa dan hapus sisa entri tersebut.

## Progres

| Minggu | Yang dikerjakan |
| --- | --- |
| 1 · 14–20 Desember 2026 | Menyiapkan repository |
| 2 · 21–27 Desember 2026 | Membangun backend, database, autentikasi, katalog, farming, Swagger, pengujian, deployment, dan dokumen rancangan |

<details>
<summary><b>Rincian per tanggal</b></summary>

| Tanggal | Perubahan |
| --- | --- |
| 16 Desember 2026 | Inisialisasi repository. |
| 21 Desember 2026 | Setup Express dan PostgreSQL, delapan model dan relasinya, dataset 7.3, autentikasi, serta tes integrasi. |
| 22 Desember 2026 | Impor katalog, CRUDS, skill dan konstelasi, kalkulator material, musuh, domain, farming, dan Swagger UI. |
| 23 Desember 2026 | Tampilan terminal saat server siap. |
| 24 Desember 2026 | Pemisahan controller, pengujian enam katalog, konfigurasi Vercel dan Supabase, serta SRS. |
| 25 Desember 2026 | Verifikasi TLS Supabase, perbaikan aset Swagger dan registrasi, pengujian di Vercel, dan laporan tes. |
| 26 Desember 2026 | ERD dan use case diagram di Google Docs, design system, dan penataan ulang README. |

</details>

## Catatan petualang

Contoh membaca arsip untuk menaikkan **Amber** (Pyro, Bow, ★★★★) dari Mondstadt. Tabel ini memuat sebagian kebutuhan untuk enam tahap ascension atau satu talent dari level 1 ke 10.

| Kebutuhan | Material | Jumlah | Sumber |
| --- | --- | ---: | --- |
| Ascension | Small Lamp Grass | 168 | Wolvendom dan Whispering Woods |
| Ascension | Everflame Seed | 46 | Pyro Regisvine |
| Ascension | Firm Arrowhead | 18 | Hilichurl Shooter |
| Talent | Guide to Freedom | 21 | Forsaken Rift · Senin, Kamis, Minggu |
| Talent | Dvalin's Sigh | 6 | Stormterror · Weekly Boss |

<details>
<summary><b>Isi dan batasan dataset 7.3</b></summary>

| Koleksi | Isi |
| --- | --- |
| Dunia | 8 wilayah dan 7 elemen |
| Karakter | 128 entri dan 131 set skill beserta konstelasi |
| Perlengkapan | 259 senjata dan 65 set artefak |
| Persediaan | 413 makanan dan 535 material |
| Musuh | 210 biasa, 78 elite, 50 world boss, 15 weekly boss |
| Domain | 39 pintu masuk dengan 288 tantangan |

- Dari 128 karakter, 120 diimpor ke PostgreSQL. Delapan lainnya belum memiliki wilayah di dataset sumber.
- Dataset sumber tidak mencantumkan wilayah untuk senjata, makanan, dan artefak. Kolom wilayahnya kosong setelah impor dan dapat diisi admin.
- Sebanyak 31 musuh belum memiliki data hadiah.

Aturan impor dijelaskan di [rancangan sistem](docs/SYSTEM-DESIGN.md#impor-katalog).

</details>

<details>
<summary><b>Periksa dataset lewat CMD</b></summary>

Kedua perintah ini dijalankan dari folder project tanpa menyalakan server.

Hitung isi setiap koleksi dan cocokkan dengan metadata. Hasil `PASS` berarti versi dan jumlahnya cocok.

```cmd
node -e "const d=require('./src/data/teyvat-archive-7.3.json'), a=require('node:assert/strict'), rows={}; for(const [k,v] of Object.entries(d)){if(Array.isArray(v)) rows[k]=v.length} rows.challenges=d.domains.flatMap(x=>x.challenges).length; for(const k of Object.keys(rows)) a.equal(rows[k],d.metadata.counts[k],k); a.equal(d.metadata.game_version,'7.3'); console.table(rows); console.log('PASS - Teyvat Archive 7.3 - Dataset counts verified')"
```

Tampilkan skill Amber.

```cmd
node -e "const d=require('./src/data/teyvat-archive-7.3.json'); const c=d.characters.find(x=>x.name==='Amber'); console.log(c.name, c.element_name); console.table(d.skill_sets.find(s=>c.skill_set_ids.includes(s.source_id)).skills)"
```

</details>

## Sumber dan kredit

Data komunitas diolah dari [theBowja/genshin-db](https://github.com/theBowja/genshin-db/tree/9388a11633b8a1d286b78742f4c93635cf7d8b89) dan [genshin-db-dist](https://github.com/theBowja/genshin-db-dist/tree/005ae9d5174620f2dc82da2aeed4a5d3fce64ef1/data/gzips) rilis `v5.2.17`. Versi game mengikuti label sumber. Rincian asal dan lisensi tersedia pada bagian `metadata` dan `credits` di JSON.

Proyek akademik independen. Genshin Impact dan materi game terkait merupakan milik pemegang hak masing-masing. Banner menggunakan gambar pilihan pengelola proyek dengan animasi tambahan pada langit, bunga, dan air.

---

<div align="center">
  <b>Pengembangan Web Service</b> · Universitas Muhammadiyah Yogyakarta<br>
  <a href="https://github.com/Noryy17">Noryy17</a>　✦　<a href="docs/DESIGN-SYSTEM.md">Design system</a>　✦　<a href="#tautan-project">Tautan project</a>
</div>
