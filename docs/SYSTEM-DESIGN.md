[← Teyvat Archive](../README.md) · [Panduan visual](DESIGN-SYSTEM.md)

# System Design

**Teyvat Archive** menyimpan katalog Genshin Impact dalam satu snapshot JSON. Aplikasi Express menyediakan dua endpoint dasar dan lima endpoint autentikasi. PostgreSQL menyimpan akun dan sesi. Katalog masih menunggu implementasi seeder.

[Arsitektur](#arsitektur-saat-ini) · [ERD](#model-dan-relasi) · [Impor](#impor-katalog) · [Autentikasi](#rancangan-autentikasi) · [Deployment](#deployment)

## Arsitektur saat ini

```mermaid
flowchart TD
    S["npm run dev / npm start"] --> B["server.js"]
    B --> C{"Koneksi PostgreSQL berhasil?"}
    C -->|Ya| E["Express mendengarkan di PORT"]
    C -->|Tidak| X["Catat error dan keluar"]
    U["Browser atau Postman"] --> E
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
    F["Snapshot JSON 7.3"] --> V["Validasi lokal dengan Node.js"]
    classDef navy fill:#07152E,stroke:#B9E5FF,color:#F0F7FF
    classDef blue fill:#DEEFFD,stroke:#3B709B,color:#07152E
    class E,P,F navy
    class R,H,J,V blue
```

Pembagian tanggung jawab pada kode saat ini ditunjukkan di bawah ini.

| Proses | Tanggung jawab | Batas |
| --- | --- | --- |
| [Startup](../src/server.js) | Memuat konfigurasi, menjalankan `sequelize.authenticate()`, lalu membuka port. | Jika autentikasi database gagal, proses berhenti dengan kode 1. |
| [HTTP](../src/app.js) | Menjalankan CORS, membaca body JSON, merespons dua route dasar, dan meneruskan permintaan autentikasi. | Health check tidak melakukan query baru. |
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

**Rancangan seeder.** File [teyvat-archive-7.3.json](../src/data/teyvat-archive-7.3.json) sudah tersedia. Langkah setelah validasi berikut belum diimplementasikan.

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

1. Baca snapshot sebagai data. Cocokkan versi, ukuran koleksi, dan referensi ID sebelum menulis ke database.
2. Tambahkan identitas sumber unik per koleksi melalui migrasi atau tabel pemetaan. Gunakan pasangan koleksi dan `source_id` agar impor ulang dapat memperbarui entri yang sama tanpa menduplikasi data.
3. Masukkan wilayah dan elemen lebih dahulu, lalu cocokkan nama dengan ID lokal. Jangan menyalin ID dari JSON ke primary key otomatis.
4. Pisahkan entri dengan relasi wajib yang belum lengkap dan tampilkan alasannya. Jalankan penulisan entri valid dalam transaksi, lalu laporkan jumlah yang masuk, berubah, dan tertunda.
5. Sebelum mengaktifkan API katalog, uji impor dua kali dan pastikan jumlah baris tidak bertambah pada impor kedua.

### Pemetaan dan kualitas data

| Kondisi snapshot | Keputusan desain yang diusulkan |
| --- | --- |
| 8 karakter tidak memiliki wilayah. Empat di antaranya juga tidak memiliki elemen tetap. | Tunda entri tersebut selama kedua foreign key masih wajib. Jangan menciptakan wilayah atau elemen fiktif. |
| Aether dan Lumine berbagi set skill per elemen. | Hubungkan Character dan SkillSet melalui tabel penghubung. |
| Manekin dan Manekina tidak memiliki data skill atau biaya lengkap. | Kembalikan status data belum tersedia dan hindari hasil kalkulasi palsu. |
| 31 musuh memiliki `drops: null`. | Pertahankan perbedaan antara data belum diketahui dan daftar drop kosong. |
| 39 pintu masuk memuat 288 tantangan. | Simpan jadwal dan hadiah pada tingkat tantangan. |
| Sebuah artefak bisa memiliki beberapa rarity dan lokasi. | Gunakan nilai tertinggi untuk ringkasan. Pertahankan variasi dan hubungan ke tantangan saat memperluas skema. |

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
- Untuk mutasi katalog, usulan awal membatasi akses ke peran `admin`. Jangan mengirim hash atau rahasia melalui respons maupun dokumentasi.

### Rancangan endpoint katalog

Contoh berikut menunjukkan penggunaan middleware kelak pada route karakter yang belum diimplementasikan.

```mermaid
sequenceDiagram
    participant C as Client
    participant R as Route Express
    participant M as Middleware
    participant A as Controller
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

**Target** · Klien mengakses Express melalui HTTPS di Vercel. Sequelize terhubung ke PostgreSQL di Supabase. Konfigurasi deployment, pengelolaan koneksi, dan pengujian produksi masih perlu dikerjakan.

```mermaid
flowchart LR
    G["GitHub"] -->|Deploy| V["Vercel · Express"]
    C["Client"] -->|HTTPS| V
    V -->|Sequelize| S[("Supabase PostgreSQL")]
```

Sesudah konfigurasi, uji koneksi dan endpoint pada URL deployment. Verifikasi operasi katalog terhadap database dan simpan bukti pengujian tanpa kredensial.

[← Kembali ke progres proyek](../README.md#progres)
