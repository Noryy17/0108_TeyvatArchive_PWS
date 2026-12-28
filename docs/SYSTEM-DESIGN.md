[← Teyvat Archive](../README.md) · [Design system](DESIGN-SYSTEM.md)

# System Design

**Teyvat Archive** menggunakan PostgreSQL untuk akun, sesi, dan enam koleksi katalog. Express menyajikan [Swagger UI](https://teyvat-archive-0108.vercel.app/api-docs/) dan menghubungkan karakter di database ke skill, biaya, serta sumber material di snapshot JSON 7.3.

[Arsitektur](#arsitektur-saat-ini) · [ERD](#model-dan-relasi) · [Impor](#impor-katalog) · [Autentikasi](#rancangan-autentikasi) · [Deployment](#deployment)

[Kebutuhan dan diagram use case](SRS.md) · [Gambar ERD](diagrams/erd.svg) · [Kamus data di Google Docs](https://docs.google.com/document/d/1RZY7anecTFpVUr5v9a234m8MSuI6DBDnCIODPl6aUBk/edit?usp=sharing)

## Arsitektur saat ini

```mermaid
flowchart TD
    S["npm run dev / npm start"] --> B["server.js"]
    B --> C{"Koneksi PostgreSQL berhasil?"}
    C -->|Ya| E["Express mendengarkan di PORT"]
    C -->|Tidak| X["Catat error dan keluar"]
    U["Browser atau Postman"] --> E
    E --> W["Swagger UI · /api-docs/"]
    W --> O["GET /openapi.json"]
    E --> R["GET /"]
    E --> H["GET /api/health"]
    E --> A["Auth routes · /api/auth"]
    A --> T["Validasi dan pemeriksaan sesi sesuai route"]
    T --> K["Auth controller"]
    K --> M
    K --> J
    R --> J["Respons JSON"]
    H --> J
    D["npm run db:sync"] --> M["Delapan model Sequelize"]
    M --> P[("PostgreSQL")]
    F["Snapshot JSON 7.3"] --> V["npm run db:seed"]
    V --> M
    E --> L["Katalog · /api"]
    L --> Q["Controller katalog"]
    Q --> M
    F --> I["Skill, biaya, musuh dan domain"]
    L --> I
    L --> J
    classDef navy fill:#07152E,stroke:#B9E5FF,color:#F0F7FF
    classDef blue fill:#DEEFFD,stroke:#3B709B,color:#07152E
    class E,P,F navy
    class R,H,J,V blue
```

Pembagian tanggung jawab pada kode saat ini ditunjukkan di bawah ini.

| Proses | Tanggung jawab | Batas |
| --- | --- | --- |
| [Startup](../src/server.js) | Memuat konfigurasi, menjalankan `sequelize.authenticate()`, lalu membuka port. | Jika autentikasi database gagal, proses berhenti dengan kode 1. |
| [HTTP](../src/app.js) | Menjalankan CORS, membaca body JSON, merespons dua route dasar, dan meneruskan permintaan autentikasi dan katalog. | Health check tidak melakukan query baru. |
| [Sinkronisasi](../src/scripts/sync-database.js) | Memuat relasi, menguji koneksi, memanggil `sequelize.sync()`, lalu menutup koneksi. | Tidak mengisi tabel dengan data katalog. |

[Validasi snapshot](../README.md#catatan-petualang) dapat dijalankan tanpa PostgreSQL. Pengujian ini memeriksa data di file, terpisah dari pengujian HTTP.

## Model dan relasi

Diagram berikut merangkum delapan [model Sequelize](../src/models/index.js). Kolom difokuskan pada identitas, relasi, dan kebutuhan bisnis. Semua model memiliki timestamp.

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : memiliki
    REGIONS ||--o{ CHARACTERS : menaungi
    ELEMENTS ||--o{ CHARACTERS : mengelompokkan
    REGIONS |o--o{ FOODS : asal
    REGIONS |o--o{ WEAPONS : asal
    REGIONS |o--o{ ARTIFACTS : asal

    USERS {
        int id PK
        string username
        string email UK
        string password_hash
        string role
    }
    REFRESH_TOKENS {
        int id PK
        int user_id FK
        string token_hash UK
        datetime expires_at
        datetime revoked_at
    }
    REGIONS {
        int id PK
        string name UK
    }
    ELEMENTS {
        int id PK
        string name UK
    }
    CHARACTERS {
        int id PK
        string name
        int region_id FK
        int element_id FK
        string weapon_type
        int rarity
        boolean is_playable
    }
    FOODS {
        int id PK
        string name
        int region_id FK
        int rarity
    }
    WEAPONS {
        int id PK
        string name
        int origin_region_id FK
        string weapon_type
        int rarity
    }
    ARTIFACTS {
        int id PK
        string name
        int origin_region_id FK
        int rarity
        text two_piece_effect
        text four_piece_effect
        string domain_location
    }
```

| Relasi | Jika induk dihapus |
| --- | --- |
| User → RefreshToken | `CASCADE` menghapus token terkait. |
| Region atau Element → Character | `RESTRICT` menjaga referensi karakter tetap valid. |
| Region → Food, Weapon, Artifact | `SET NULL` mempertahankan entri katalog tanpa wilayah. |

Nama wilayah dan elemen unik. Empat model katalog dengan atribut `rarity` memvalidasi nilai 1–5. Nama senjata tidak unik, sehingga proses impor perlu membedakan entri bernama sama.

## Impor katalog

[Seeder katalog](../src/scripts/seed-catalog.js) membaca [teyvat-archive-7.3.json](../src/data/teyvat-archive-7.3.json) saat menjalankan `npm run db:seed` di PostgreSQL lokal.

```mermaid
flowchart LR
    A["JSON 7.3"] --> B["Validasi koleksi dan referensi"]
    B --> C{"Relasi wajib lengkap?"}
    C -->|Tidak| D["Laporan per entri"]
    C -->|Ya| E["Petakan ID lokal"]
    E --> F["Transaksi Sequelize"]
    F --> G[("PostgreSQL")]
    F -->|Gagal| H["Rollback"]
```

Seeder memeriksa versi dan jumlah entri, lalu menyimpan wilayah serta elemen berdasarkan nama. Dalam transaksi yang sama, seeder mencocokkan relasi dan mengimpor karakter, senjata, makanan, serta artefak berdasarkan `source_id` unik per tabel. Karakter tanpa wilayah atau elemen masuk daftar tertunda. Untuk menguji impor ulang dengan sumber dan data yang sama, pastikan `added` dan `changed` bernilai nol.

### Skill dan konstelasi

[Controller katalog](../src/controllers/catalog.controller.js) membangun dua indeks saat modul dimuat. Untuk `GET /api/characters/:id/skills`, server mencari karakter dengan ID lokal di PostgreSQL. Nilai `source_id` karakter menunjuk ke daftar `skill_set_ids` di snapshot. Setiap ID dalam daftar itu menunjuk ke satu entri `skill_sets`. Urutan set mengikuti urutan pada karakter.

Contohnya, Anastasya memiliki `source_id` karakter `10000149` dan set skill `14901`. Nama di respons mengikuti nama karakter di PostgreSQL. Karakter lokal tanpa pasangan di snapshot mendapat `skill_sets: []`. Setelah mengganti snapshot, mulai ulang aplikasi agar indeks dimuat kembali.

### Pemetaan dan kualitas data

| Kondisi snapshot | Keputusan desain yang diusulkan |
| --- | --- |
| 8 karakter tidak memiliki wilayah. Empat di antaranya juga tidak memiliki elemen tetap. | Tunda entri tersebut selama kedua foreign key masih wajib. Jangan menciptakan wilayah atau elemen fiktif. |
| Aether dan Lumine berbagi set skill per elemen. | Indeks mempertahankan beberapa set per karakter. Keduanya masih menunggu kelengkapan relasi untuk impor. |
| Manekin dan Manekina tidak memiliki data skill atau biaya lengkap. | Kembalikan status data belum tersedia dan hindari hasil kalkulasi palsu. |
| 31 musuh memiliki `drops: null`. | Pertahankan perbedaan antara data belum diketahui dan daftar drop kosong. |
| 39 pintu masuk memuat 288 tantangan. | Simpan jadwal dan hadiah pada tingkat tantangan. |
| Sebuah artefak bisa memiliki beberapa rarity dan lokasi. | Gunakan nilai tertinggi untuk ringkasan. Pertahankan variasi dan hubungan ke tantangan saat memperluas skema. |

### Dari biaya ke sumber material

1. [Route material](../src/routes/materials.routes.js) mengambil karakter dengan ID lokal. [Validator](../src/validators/catalog.js) memeriksa rentang ascension, level talent, jumlah talent, dan pilihan set skill.
2. [Kalkulator](../src/utils/upgrade-costs.js) menjumlahkan biaya setelah level awal sampai level tujuan. Mora dihitung terpisah dari daftar material. Jika data tidak tersedia, API mengembalikan `available: false` dan `total: null`.
3. [Pemetaan farming](../src/utils/farming.js) memperkaya total yang sama dengan sumber lokal, tantangan domain, dan musuh. Jadwal yang tidak tercantum tetap `null`. Filter hari dan hadiah harus cocok pada tantangan yang sama.
4. [Route musuh](../src/routes/enemies.routes.js) memakai daftar musuh yang sama untuk pencarian drop dan boss mingguan. [Route domain](../src/routes/domains.routes.js) mengelompokkan 288 tantangan pada 39 pintu masuk.

### Dokumentasi interaktif

[Swagger UI](../src/docs/index.js) memuat [spesifikasi OpenAPI](../src/docs/openapi.js) dari `/openapi.json`. [Skema](../src/docs/schemas.js) memisahkan field input dari ID dan relasi hasil baca. Formulir setiap endpoint langsung terbuka, dan permintaan dari **Execute** menuju server yang sedang dibuka. Swagger UI tidak menyimpan token setelah halaman dimuat ulang. Jalankan `npm run test:docs` untuk menguji aset, referensi skema, akses tanpa JWT, dan endpoint baca publik.

### Chatbot

```mermaid
sequenceDiagram
    actor P as Pengunjung
    participant S as Server
    participant A as OpenRouter
    P->>S: POST /api/chat
    S->>A: Pertanyaan dan daftar endpoint
    A-->>S: Minta /api/characters/Xiao/farming
    S->>S: Baca endpoint sendiri
    S->>A: Data karakter dan materialnya
    A-->>S: Jawaban
    S-->>P: reply dan sources
```

1. [Controller](../src/controllers/chat.controller.js) memeriksa pertanyaan, lalu mengulang permintaan data paling banyak lima langkah dalam 80 detik.
2. [Pembaca arsip](../src/utils/archive-reader.js) hanya menerima endpoint baca katalog. Nama seperti `Xiao` dicocokkan dengan ID sebelum endpoint dipanggil. Akun dan perubahan data tidak dapat dibuka.
3. [Penghubung OpenRouter](../src/utils/openrouter.js) menyimpan API key di server. Browser tidak pernah menerimanya. Jika tiga model pertama gagal atau tidak menjawab dalam 22 detik, tiga model cadangan dipakai.
4. [Pembatas](../src/middlewares/limitChat.js) menerima enam pertanyaan per menit dari satu alamat IP. Hitungannya ada di memori setiap instance server, sehingga bukan batas mutlak di Vercel.

Riwayat obrolan hanya ada di halaman dan tidak disimpan di database.

### Contoh penelusuran

```mermaid
flowchart TD
    A["Amber · 10000021"] --> B["Skill set · 2101"]
    A --> C["Ascension tahap 1 sampai 6"]
    B --> D["Guide to Freedom · 21"]
    B --> E["Dvalin's Sigh · 6"]
    C --> F["Everflame Seed · 46"]
    D --> G["Forsaken Rift · Senin, Kamis, Minggu"]
    E --> H["Stormterror"]
    F --> I["Pyro Regisvine"]
    classDef star fill:#07152E,stroke:#B9E5FF,color:#F0F7FF
    class A,G,H,I star
```

Untuk satu talent dari level 1 ke 10, jumlahkan biaya level tujuan 2 sampai 10. Untuk ascension, jumlahkan tahap yang belum dilewati. Kelompokkan berdasarkan `material_id` dan cocokkan dengan `materials.source_id`. Total tersebut tidak mencakup EXP untuk menaikkan level karakter atau senjata.

## Rancangan autentikasi

Lima [route autentikasi](AUTH.md) sudah terpasang. Middleware membaca sesi dan peran dari PostgreSQL pada setiap permintaan yang dilindungi.

- Registrasi memvalidasi input, menyimpan hash bcrypt, dan menetapkan peran awal `user` di server.
- Login memeriksa kredensial dan menghasilkan access token JWT serta refresh token. Server hanya menyimpan hash refresh token dan metadata sesi. JWT berisi ID pengguna dan ID sesi.
- Refresh memeriksa masa berlaku dan pencabutan, lalu merotasi token. Rotasi mencabut sesi lama dan membuat pengganti dengan batas kedaluwarsa semula dalam satu transaksi. Logout mencabut sesi aktif sehingga kedua token terkait ditolak.
- Middleware membatasi operasi tulis katalog ke peran `admin`. Jangan mengirim hash atau rahasia melalui respons maupun dokumentasi.

### Akses endpoint katalog

Semua operasi baca katalog bersifat publik. Berikut alur pembuatan karakter oleh admin.

```mermaid
sequenceDiagram
    participant C as Client
    participant R as Route Express
    participant M as Middleware
    participant A as Handler katalog
    participant P as PostgreSQL
    C->>R: POST /api/characters
    R->>M: Periksa access token dan peran
    alt Token tidak valid atau kedaluwarsa
        M-->>C: 401 Unauthorized
    else Peran tidak diizinkan
        M-->>C: 403 Forbidden
    else Input tidak valid
        M-->>C: 400 Bad Request
    else Permintaan valid
        M->>A: Teruskan data tervalidasi
        A->>P: Simpan melalui Sequelize
        P-->>A: Karakter baru
        A-->>C: 201 Created
    end
```

## Deployment

Vercel memuat [aplikasi Express](../src/app.js) langsung dari branch `main`. Alur awal melalui `src/server.js` pada diagram pertama berlaku untuk server lokal. Build menyiapkan sembilan aset di `public/api-docs`, termasuk [data lengkap dalam Excel](data-teyvat-archive.xlsx) yang bisa diunduh dari Swagger UI. [Router dokumentasi](../src/docs/index.js) melayani berkas yang sama jika permintaan diteruskan ke Express.

Sequelize membuka maksimal dua koneksi per proses ke transaction pooler Supabase pada port 6543. Driver memverifikasi sertifikat TLS dan nama host. Peran aplikasi mengakses delapan tabel di skema `teyvat`. PostgreSQL menghasilkan ID pengguna, sedangkan controller pendaftaran hanya menulis nama, email, hash kata sandi dan peran `user`.

```mermaid
flowchart LR
    G["GitHub"] -->|Deploy| V["Vercel · Express"]
    C["Client"] -->|HTTPS| V
    V -->|Sequelize| S[("Supabase PostgreSQL")]
```

Pada 25 Desember 2026, [pencarian Anastasya](https://teyvat-archive-0108.vercel.app/api/characters?source_id=10000149), operasi admin, autentikasi dan rotasi sesi berhasil diuji di server publik. Lihat [panduan deployment](DEPLOYMENT.md) dan [bukti pengujian](TEST-RESULTS.md).

[← Kembali ke progres proyek](../README.md#progres)
