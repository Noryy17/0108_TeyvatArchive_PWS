# Bukti pengujian

**Status awal, 21 Desember 2026** · Belum ada tangkapan layar hasil uji yang dilampirkan. Tabel ini berisi skenario dan hasil yang diharapkan. Ganti catatan status saat menambahkan bukti pertama.

## Pengujian lokal

Dari folder yang berisi `package.json`, jalankan `npm run dev`. Biarkan terminal tetap aktif. Buka Postman, pilih **New → HTTP**, pilih **GET**, masukkan URL, lalu klik **Send**. Gunakan `Win + Shift + S` untuk mengambil area yang relevan. Simpan sebagai PNG di folder `docs/bukti/`.

| Nama file | Langkah | Bagian yang harus terlihat |
| --- | --- | --- |
| `01-startup.png` | Jalankan server | Perintah, pesan PostgreSQL terhubung dan port Express |
| `02-health.png` | GET http://localhost:3000/api/health | Method, URL, status 200 dan JSON dengan `status: "online"` |
| `03-root.png` | GET http://localhost:3000/ | Method, URL, status 200, pesan sambutan dan versi |

Jika port di `.env` berbeda, sesuaikan URL. Dua gambar pertama cukup untuk menjelaskan proses startup dan respons HTTP. Gambar ketiga melengkapi dokumentasi kedua endpoint.

## Setelah modul berikutnya tersedia

| Skenario | Bukti yang perlu disimpan |
| --- | --- |
| Skema database | Daftar tabel di pgAdmin serta ERD yang memperlihatkan PK dan FK |
| Autentikasi | Registrasi, login, refresh, dan penolakan token lama. Tutup seluruh nilai token. |
| Otorisasi | Operasi admin tanpa token menghasilkan 401 dan user tanpa hak menghasilkan 403 |
| CRUDS | Untuk tiap modul, tunjukkan pembuatan, baca, perubahan, pencarian dan penghapusan. Pakai ID yang sama agar alurnya bisa ditelusuri. |
| Validasi | Input salah dan pesan respons yang menjelaskan field yang perlu diperbaiki |
| Deployment | URL Vercel, Swagger UI online dan hasil menjalankan satu endpoint publik |

## Cara melampirkan hasil

Setelah menyimpan gambar, buka file ini di VS Code. Salin contoh di bawah ke bagian **Hasil aktual** tanpa pagar kode. Sesuaikan hasil dengan pengamatanmu. Gunakan path `bukti/...` karena file ini berada di dalam folder `docs`.

```markdown
<details>
<summary>GET /api/health · lokal · [tanggal pengujian]</summary>

**Ekspektasi** — HTTP 200 dan nilai status online.

**Hasil aktual** — [isi status HTTP dan nilai yang diterima]

![Status HTTP dan respons JSON dari Postman](bukti/02-health.png)

</details>
```

Periksa gambar sebelum commit. Potong tab yang tidak relevan dan sembunyikan alamat email pribadi, kredensial, password, token, cookie, header Authorization, dan string koneksi. Jangan sertakan isi file `.env`.

## Hasil aktual

<!-- Tambahkan kartu bukti di bawah ini setelah pengujian. -->
