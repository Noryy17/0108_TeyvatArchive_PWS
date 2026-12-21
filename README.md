![Teyvat Archive — REST API untuk katalog Genshin Impact](docs/assets/teyvat-archive.svg)

# Teyvat Archive

REST API untuk mencari data karakter, wilayah, makanan, senjata, dan artefak Genshin Impact. Salah satu pencarian yang direncanakan adalah menampilkan karakter berelemen Geo dari Inazuma.

**Proyek akhir Pengembangan Web Service · 2026**  
Tahap saat ini — server lokal, konfigurasi PostgreSQL dan dua endpoint awal.

[Menjalankan API](#menjalankan-api) · [Endpoint](#endpoint) · [Progres mingguan](#progres-mingguan) · [Bukti pengujian](docs/BUKTI.md) · [Design system](docs/DESIGN-SYSTEM.md)

## Endpoint

Kedua endpoint berikut dapat dipanggil tanpa token setelah server berjalan. Contoh hasil mengikuti implementasi di [src/app.js](src/app.js).

| Method | Path | Hasil yang diharapkan |
| --- | --- | --- |
| `GET` | `/` | HTTP 200, pesan sambutan dan versi API |
| `GET` | `/api/health` | HTTP 200, status server Express |

```http
GET /api/health HTTP/1.1
Host: localhost:3000
```

```json
{
  "success": true,
  "status": "online"
}
```

## Menjalankan API

Lingkungan pengembangan menggunakan Node.js 22, npm, Express 5, Sequelize 6 dan PostgreSQL. Perintah berikut untuk Windows CMD.

**1. Siapkan proyek.** Jika repository sudah ada di laptop, buka terminal di folder yang berisi `package.json` dan langsung jalankan `npm ci`.

```cmd
git clone https://github.com/Noryy17/0108_TeyvatArchive_PWS.git
cd 0108_TeyvatArchive_PWS
npm ci
```

**2. Siapkan database.** Di pgAdmin, buka **Databases → Create → Database**, lalu buat `teyvat_archive` jika belum tersedia.

**3. Atur koneksi lokal.** Salin template jika file konfigurasi lokal belum ada.

```cmd
if not exist .env copy .env.example .env
```

Isi `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, dan `DB_PASSWORD` sesuai PostgreSQL lokal. Gunakan `PORT=3000` untuk mengikuti contoh di bawah. Simpan kredensial hanya di `.env`.

**4. Jalankan server.**

```cmd
npm run dev
```

Biarkan terminal aktif. Buka terminal kedua untuk memeriksa status HTTP dan isi respons.

```cmd
curl.exe -i http://localhost:3000/
curl.exe -i http://localhost:3000/api/health
```

## Alur backend

```mermaid
flowchart TD
    A["npm run dev"] --> B["server.js memuat konfigurasi"]
    B --> C{"Sequelize berhasil terhubung ke PostgreSQL?"}
    C -->|Ya| D["Express mulai menerima request"]
    C -->|Tidak| E["Catat error dan hentikan proses"]
    D --> F["GET /"]
    D --> G["GET /api/health"]
    F --> H["JSON berisi pesan dan versi"]
    G --> I["JSON berisi status online"]
```

[server.js](src/server.js) menjalankan `sequelize.authenticate()` saat startup menggunakan [konfigurasi database](src/config/database.js). Respons `/api/health` hanya menunjukkan Express bisa menjawab request. Jika koneksi database terputus setelah startup, endpoint ini masih bisa mengembalikan HTTP 200.

## Progres mingguan

| Minggu | Tanggal | Perubahan | Commit |
| --- | --- | --- | --- |
| 14–20 Des | 16 Des 2026 | Membuat repository, README awal dan aturan Git | [`4ef4b63`](https://github.com/Noryy17/0108_TeyvatArchive_PWS/commit/4ef4b63ad38a4257ecc20397c5385dbf7b762e77) |
| 21–27 Des | 21 Des 2026 | Menambahkan dependensi backend dan Nodemon | [`1d5218d`](https://github.com/Noryy17/0108_TeyvatArchive_PWS/commit/1d5218df5fe28d2f610112cc791ae818f968bc37) |
| 21–27 Des | 21 Des 2026 | Menyiapkan Express, endpoint utama dan health check | [`db86485`](https://github.com/Noryy17/0108_TeyvatArchive_PWS/commit/db86485da402c0f865c7e77cfe7f6f394eb54fe6) |
| 21–27 Des | 21 Des 2026 | Menambahkan konfigurasi Sequelize, pengecekan koneksi saat startup dan template environment | [`f38774d`](https://github.com/Noryy17/0108_TeyvatArchive_PWS/commit/f38774db8478ffddad6da1da73149c3ad675d9d3) |
| 21–27 Des | 21 Des 2026 | Mendokumentasikan cara menjalankan API, alur backend, panduan bukti dan sistem visual | [Dokumentasi](docs/DESIGN-SYSTEM.md) |

Gunakan [panduan pengujian](docs/BUKTI.md) untuk mencatat hasil yang benar-benar terlihat saat API dijalankan.

## Rencana pengembangan

- [ ] Menyusun SRS, ERD dan Use Case Diagram.
- [ ] Membuat model dan relasi untuk katalog, pengguna dan sesi.
- [ ] Menambahkan register, login, JWT, refresh token serta otorisasi User dan Admin.
- [ ] Menyediakan Create, Read, Update, Delete dan Search pada Regions, Characters, Foods, Weapons dan Artifacts.
- [ ] Menguji validasi input, penanganan error dan pembatasan akses.
- [ ] Mendokumentasikan endpoint di Swagger UI dan menguji deployment Vercel dengan PostgreSQL Supabase.
