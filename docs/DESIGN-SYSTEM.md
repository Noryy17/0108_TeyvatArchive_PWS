[← Teyvat Archive](../README.md) · [Arsitektur & ERD](SYSTEM-DESIGN.md)

# Design System

Panduan visual dokumentasi Teyvat Archive. Cahaya bulan di atas hamparan bunga biru menjadi acuan palet. Motif bintang menghubungkan judul arsip, navigasi, dan panel statistik.

![Sampul statis Teyvat Archive di bawah cahaya bulan](assets/teyvat-moon.webp)

## Palet

| Warna | Nilai | Pemakaian |
| --- | --- | --- |
| Midnight | `#07152E` | Latar gelap panel statistik |
| Atlas Blue | `#123971` | Bagian tengah panel dan latar diagram |
| Starlight | `#B9E5FF` | Aksen, label di atas latar gelap, dan bintang |
| Moonlight | `#F0F7FF` | Angka dan judul di atas latar gelap |
| Frost | `#DEEFFD` | Latar node diagram dengan teks Midnight |

## Tipografi dan komponen

- **Sampul** — Pertahankan komposisi gambar 735 × 415 piksel. Letakkan judul di bawah gambar agar tidak menutupi bulan atau siluet karakter.
- **Gerak** — GIF 8 detik pada 20 fps berulang dengan riak di air, kelopak yang melayang, dan bintang berpendar. Versi WebP statis disediakan melalui elemen `<picture>` untuk tampilan yang mendukung `prefers-reduced-motion`.
- **Navigasi** — Tautan teks yang tetap bisa diklik. Batasi hingga lima tujuan utama. Gunakan bintang sebagai pemisah.
- **Indeks** — Angka serif Liberation Serif, label Lato Bold. Gunakan empat metrik dan simpan padanan teks di atribut alt. Hitung domain berdasarkan pintu masuk.
- **Isi** — Gunakan tipografi bawaan GitHub. Judul tingkat dua untuk bagian utama dan tingkat tiga untuk contoh. Gunakan monospace untuk perintah, endpoint, nama file, dan atribut.
- **Status** — Checkbox menandai pekerjaan yang sudah selesai. Pisahkan diagram rancangan dari fitur aktif dengan label tertulis.
- **Galeri** — Dua kolom, caption pendek, dan tautan ke berkas asli. Pastikan hasil terbaca saat gambar dibuka. Hindari menampilkan token, password, atau isi berkas konfigurasi privat.

![128 karakter, 259 senjata, 535 material, dan 39 domain](assets/teyvat-index.png)

## Swagger UI

[Contoh produksi](screenshots/14-swagger-production.jpg) · [Respons server](screenshots/15-health-production.jpg) · [Stylesheet](../src/docs/docs.css)

Di layar lebar, judul Georgia dan petunjuk penggunaan berada di sisi kiri. Foto bulan mengisi sisi kanan. Pada lebar 760 piksel ke bawah, foto berada di atas teks, judul berukuran 34 piksel, dan path panjang dapat berpindah baris. Pertahankan nama metode HTTP dan kode status dalam teks agar hasil tetap terbaca tanpa bergantung pada warna.

## Saat memperbarui arsip

1. Jalankan validasi di bagian [Catatan petualang](../README.md#catatan-petualang). Cocokkan hasilnya dengan panel, teks alternatif, dan tabel indeks sebelum memperbarui gambar.
2. Simpan gambar presentasi di `docs/assets/` dan bukti aktual di `docs/screenshots/`. Gunakan huruf kecil dan tanda hubung. Gunakan nomor urut baru untuk bukti tambahan agar riwayat sebelumnya tetap tersedia.
3. Tambahkan tautan screenshot setelah berkas tersedia. Periksa huruf besar-kecil setiap path dan buka setiap gambar dari README.
4. Periksa ulang tampilan terang dan gelap, termasuk saat layar sempit. Pertahankan informasi utama dalam teks agar tetap terbaca tanpa gambar.
