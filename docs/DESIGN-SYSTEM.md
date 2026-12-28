[← Teyvat Archive](../README.md) · [Rancangan sistem](SYSTEM-DESIGN.md)

# Design system

Panduan ini menjaga README, dokumen, diagram, dan Swagger UI tetap seragam. Gunakan saat menambah atau mengubah halaman dokumentasi.

[Prinsip](#prinsip) · [Susunan README](#susunan-readme) · [Warna](#warna) · [Tipografi](#tipografi) · [Komponen](#komponen) · [Gaya bahasa](#gaya-bahasa) · [Pemeriksaan](#pemeriksaan)

![Lembar ringkas berisi delapan warna, empat tingkat tipografi, dan contoh komponen](assets/design-system.svg)

## Prinsip

1. **Yang paling dicari berada paling atas.** Tautan project muncul sebelum penjelasan teknis.
2. **Satu bagian menjawab satu pertanyaan.** Jika jawabannya sudah ada di halaman lain, beri tautan.
3. **Informasi penting ditulis sebagai teks.** Gambar dan warna hanya membantu, sehingga halaman tetap dapat dipahami tanpa keduanya.
4. **Tulis yang sudah ada.** Fitur yang belum dibuat diberi keterangan "Belum dibuat".

## Susunan README

Urutan ini mengikuti pertanyaan pembaca. Pertahankan saat menambah isi.

| Urutan | Bagian | Pertanyaan yang dijawab |
| ---: | --- | --- |
| 1 | Sampul dan ringkasan | Project apa ini? |
| 2 | Tautan project | Di mana saya membukanya? |
| 3 | Fitur | Apa yang bisa dilakukan, dan apakah ketentuannya terpenuhi? |
| 4 | Rancangan | Bagaimana sistemnya disusun? |
| 5 | Mulai lokal | Bagaimana menjalankannya? |
| 6 | Endpoint | Bagaimana memakainya? |
| 7 | Bukti pengujian | Apa buktinya berfungsi? |
| 8 | Progres | Kapan dikerjakan? |
| 9 | Catatan petualang dan kredit | Dari mana datanya? |

## Warna

Palet diambil dari gambar sampul, yaitu cahaya bulan di atas hamparan bunga biru. Teal dan Amber menandai hak akses.

| Nama | Nilai | Dipakai untuk | Warna teks di atasnya |
| --- | --- | --- | --- |
| Midnight | `#07152E` | Teks utama dan panel gelap | Moonlight |
| Atlas Blue | `#123971` | Judul, kepala tabel, dan katalog | Moonlight |
| Teal | `#126157` | Akun, sesi, dan akses pengguna | Moonlight |
| Amber | `#8A5A00` | Akses admin | Putih |
| Starlight | `#B9E5FF` | Bintang dan aksen di latar gelap | Midnight |
| Frost | `#DEEFFD` | Baris yang disorot dan node diagram alur | Midnight |
| Moonlight | `#F0F7FF` | Latar lembar ringkas | Midnight |
| Slate | `#47627F` | Keterangan dan teks pendukung | Putih |

Semua pasangan di atas memiliki kontras minimal 4,5 : 1. Pasangan baru harus memenuhi batas yang sama.

## Tipografi

| Tingkat | Markdown | Aturan |
| --- | --- | --- |
| Judul halaman | `#` | Satu kali per halaman |
| Judul bagian | `##` | 1 sampai 4 kata |
| Subjudul | `###` | Hanya untuk bagian yang panjang |
| Isi | Paragraf | Maksimal 3 kalimat |
| Kode | `` `kode` `` | Perintah, endpoint, nama berkas, kolom, dan nilai |

Halaman GitHub memakai font bawaan GitHub. ERD dan use case diagram memakai Arial. Judul dan nama grup di Swagger UI memakai Georgia.

## Komponen

### Sampul

Gambar berada di atas, disusul judul, satu baris teknologi, dan navigasi. Judul diletakkan di luar gambar agar bulan dan siluet karakter tetap terlihat. Versi WebP yang tidak bergerak tampil untuk pembaca yang mengurangi animasi di perangkatnya.

### Navigasi

Maksimal lima tautan, dipisahkan bintang. Tautan terpenting ditulis tebal di posisi pertama.

```html
<p><a href="#tautan-project"><b>Tautan project</b></a>　✦　<a href="#fitur">Fitur</a></p>
```

### Tabel

Gunakan untuk data yang memiliki pola sama. Pakai dua sampai empat kolom, dengan kata kunci di kolom pertama. Angka dibuat rata kanan.

```markdown
| Metode | Alamat | Kegunaan | Akses |
| --- | --- | --- | --- |
| GET | `/api/characters` | Mencari karakter | Publik |
```

### Langkah

Gunakan daftar bernomor jika urutannya penting. Setiap langkah berisi satu tindakan dan diawali kata kerja. Perintah yang perlu disalin ditulis dalam blok kode dengan nama bahasanya.

### Catatan

Gunakan `NOTE` untuk informasi yang mudah terlewat dan `IMPORTANT` untuk hal yang berisiko. Paling banyak satu catatan per bagian.

```markdown
> [!IMPORTANT]
> Jangan mengunggah `.env`.
```

### Bagian lipat

Simpan rincian yang jarang dibaca, seperti log, screenshot tambahan, dan perintah pemeriksaan. Judulnya harus menjelaskan isi di dalamnya.

```html
<details>
<summary><b>Rincian per tanggal</b></summary>

Isi ditulis setelah satu baris kosong.

</details>
```

### Gambar

Simpan gambar presentasi di `docs/assets`, diagram di `docs/diagrams`, dan bukti pengujian di `docs/screenshots`. Nama berkas memakai huruf kecil dan tanda hubung. Setiap gambar memiliki teks alternatif dan dapat diklik untuk ukuran penuh.

### Diagram

ERD dan use case diagram memakai garis dan teks hitam di atas latar putih. Setiap diagram memiliki kotak "Cara membaca". Garis relasi tidak boleh saling bertumpuk.

### Swagger UI

Tampilan diatur di [docs.css](../src/docs/docs.css) dengan tema malam: latar `#141a2e`, panel `#1d2540`, garis emas `#d3bc8e`, dan teks krem `#ece5d8`. Warna lain hanya menandai metode HTTP dan pesan kesalahan. Di layar lebar, judul berada di kiri dan gambar bulan di kanan. Pada lebar 760 piksel ke bawah, gambar berpindah ke atas judul. Setiap endpoint menjelaskan apa yang diisi dan tombol yang diklik, sehingga bisa dicoba tanpa membaca dokumen lain. [Lihat contohnya](screenshots/14-swagger-production.jpg).

### Chatbot

Halaman [chat.css](../src/chat/chat.css) memakai warna dan huruf yang sama dengan Swagger UI. Pertanyaan berada di kanan, sedangkan jawaban di kiri tanpa kotak supaya nyaman dibaca. Di bawah jawaban selalu ada endpoint sumbernya. Halaman awal menampilkan empat contoh pertanyaan yang bisa langsung diklik.

## Gaya bahasa

| Aturan | Tulis | Hindari |
| --- | --- | --- |
| Mulai dari tindakan | Buka Swagger UI, lalu klik **Authorize** | Untuk dapat melakukan otorisasi, pengguna diharapkan membuka Swagger UI |
| Pakai istilah yang sama | Selalu "karakter" | Berganti antara "karakter", "tokoh", dan "hero" |
| Sebut angka dan bukti | 100 dari 100 tes lulus | Sudah diuji dengan sangat baik |
| Jelaskan arti status | `409` berarti data masih dipakai | Muncul error `409` |

Istilah teknis seperti endpoint, token, dan deployment tetap ditulis dalam bahasa Inggris.

## Pemeriksaan

Lakukan sebelum mengunggah perubahan dokumentasi.

- [ ] Semua tautan dan gambar terbuka.
- [ ] Halaman terbaca di mode terang, mode gelap, dan layar ponsel.
- [ ] Jumlah data cocok dengan [hasil validasi dataset](../README.md#catatan-petualang).
- [ ] Tidak ada password, token, atau isi `.env` di teks dan screenshot.
- [ ] Tabel progres sudah memuat minggu ini.
