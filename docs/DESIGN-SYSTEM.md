# Design system dokumentasi

![Teyvat Archive dengan peta kontur dan kompas](assets/teyvat-archive.svg)

Tujuan dokumentasi ini sederhana. Pengembang bisa menjalankan API dari awal, dan penguji bisa membedakan apa yang sudah ditulis, apa yang sudah diuji, dan apa yang masih direncanakan.

## Dari keputusan desain ke komponen

Misalnya, warna emas pada judul kecil di banner disimpan sebagai `accent/compass`. Saat membuat sampul presentasi di Figma, gunakan token yang sama untuk garis penunjuk. Jika warnanya perlu diganti, ubah tokennya sekali. Warna sukses dan gagal punya fungsi sendiri agar aksen dekoratif tidak terbaca sebagai hasil tes.

### Warna

| Nama token Figma | Nilai | Dipakai untuk |
| --- | --- | --- |
| `surface/atlas` | `#0B3234` | Latar banner dan sampul gelap |
| `text/on-atlas` | `#F3EBD7` | Judul di atas latar atlas |
| `text/secondary` | `#B8DCD1` | Keterangan di atas latar atlas |
| `accent/compass` | `#E8C584` | Penanda arah, garis dan label pada latar atlas |
| `surface/paper` | `#FAF8F1` | Latar terang untuk diagram atau laporan |
| `text/on-paper` | `#163631` | Isi teks pada latar terang |
| `status/pass` | `#16634E` | Teks “Lulus” pada latar terang |
| `status/fail` | `#9B3232` | Teks “Gagal” pada latar terang |

Gunakan label tertulis di samping warna status. Pada Markdown, ikuti tema terang atau gelap GitHub. Warna dan tipografi khusus berlaku pada aset yang kita desain sendiri.

### Tipografi dan jarak

| Gaya | Pengaturan di Figma | Contoh |
| --- | --- | --- |
| Display | Georgia Regular, 78/90 px | Teyvat Archive |
| Heading | Inter Semibold, 28/36 px | Pengujian API |
| Body | Inter Regular, 16/24 px | Penjelasan hasil |
| Code | JetBrains Mono Medium, 14/22 px | GET /api/health |
| Label | Inter Semibold, 12/16 px | Bukti lokal |

Gunakan jarak 8 px antara label dan nilai, 16 px antara isi dan gambar, 24 px untuk padding kartu, serta 32 px antarbagian. Banner sumber memakai font sistem agar SVG dapat dibaca tanpa mengunduh font.

## Komponen yang dipakai ulang

| Komponen | Isi | Aturan |
| --- | --- | --- |
| `Cover/Atlas` | Nama, konteks, teknologi | Rasio 4:1, satu kali di awal README. Kompas dan garis kontur hanya berfungsi sebagai ilustrasi. |
| `Endpoint/Row` | Method, path, akses, hasil | Tulis method dan path sebagai kode. Nyatakan jika hasil masih berupa ekspektasi. |
| `Evidence/Card` | Skenario, ekspektasi, hasil aktual, gambar | Satu pengujian per kartu. Tampilkan detail dengan elemen Markdown/HTML `details`. |
| `Progress/Entry` | Tanggal, perubahan, tautan commit | Tambah baris setelah pekerjaan masuk Git. Pisahkan rencana dari hasil. |

## Latihan di Figma

1. Buat koleksi **Teyvat** di **Local variables**. Masukkan warna di atas sebagai variabel Color.
2. Buat frame **Evidence/Card** selebar 800 px, gunakan Auto Layout vertikal, padding 24 px, dan gap 16 px. Pilih `surface/paper` untuk fill.
3. Tambahkan judul skenario, method dan path, area screenshot, lalu hasil aktual. Atur teks ke **Fill container** dan tinggi kartu ke **Hug contents**.
4. Jadikan komponen, lalu buat tiga varian `State = Belum diuji / Lulus / Gagal`. Kaitkan warna teks status dengan variabelnya.
5. Uji dengan judul panjang dan lebar 360 px. Jika teks pada gambar mengecil, gunakan potongan yang lebih fokus dan sediakan tautan ke ukuran asli.

Contoh penilaian yang sering terlewat: jika pengujian bertujuan memastikan user biasa tidak bisa menghapus data dan server mengembalikan `403` sesuai harapan, hasil tesnya **Lulus**. Status HTTP menjelaskan respons server. Status tes menjelaskan apakah respons itu memenuhi ekspektasi.
