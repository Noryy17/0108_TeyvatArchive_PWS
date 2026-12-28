# Spesifikasi kebutuhan Teyvat Archive

SRS   /   Pengembangan Web Service · UMY · 24 Desember 2026

## Tujuan dan cakupan

Pemain dapat menentukan bahan yang perlu dikumpulkan, musuh yang harus dikalahkan, dan jadwal domain untuk meningkatkan karakter. Admin memelihara katalog melalui REST API. Data pendukung berasal dari snapshot komunitas berlabel 7.3 dan tidak diperbarui otomatis.

## Kebutuhan fungsional dan kriteria penerimaan

F01   Katalog. Pengunjung dapat mencari, memfilter, dan membuka detail karakter, senjata, makanan, artefak, wilayah, serta elemen. ID tidak valid menghasilkan 400. ID yang tidak ditemukan menghasilkan 404.

F02   Akun. Pengguna dapat mendaftar, masuk, melihat profil, memperbarui sesi, dan keluar. Email duplikat menghasilkan 409. Refresh token yang sudah dipakai dan token dari sesi yang dicabut ditolak dengan 401.

F03   Pengelolaan. Hanya admin dapat menambah, mengganti, mengubah sebagian, dan menghapus entri. Setelah entri dibuat, pencarian harus menemukannya. Setelah dihapus, detail mengembalikan 404. Pengguna biasa menerima 403 saat menulis.

F04   Perencanaan. Pemain dapat melihat skill, konstelasi, biaya ascension dan talent, sumber drop, serta jadwal domain. Untuk Anastasya, ascension tahap 0–6 dan satu talent level 1–10 memerlukan 2.072.500 Mora. Biaya yang tidak tersedia harus dibedakan dari nol.

F05   Chatbot. Pengunjung dapat bertanya dengan bahasa sehari-hari melalui halaman `/chat`. Jawaban disusun dari data arsip dan menyertakan endpoint yang dibaca. Chatbot tidak dapat membuka akun atau mengubah data. Jika layanan AI gagal, pengguna menerima pesan yang jelas dan dapat mencoba lagi.

## Keamanan dan verifikasi

Kata sandi disimpan dengan bcrypt. JWT berlaku maksimal 15 menit dan sesi maksimal tujuh hari. API mengembalikan JSON tanpa membocorkan hash, rahasia server, atau detail error database.

Uji lokal menggunakan PostgreSQL dan npm test. Untuk penerimaan produksi, periksa Swagger UI melalui HTTPS di Vercel, pembacaan katalog Supabase, penolakan akses tanpa token, dan perubahan data uji oleh admin. Hapus entri uji setelah demo.

## Diagram dan skenario

![Diagram use case](diagrams/use-case.svg)

[Daftar use case dan skenario di Google Docs](https://docs.google.com/document/d/1iBDVqg7GX5lt_GFWRtpP0tY3OOMilStMXLbn19-en9s/edit?usp=sharing)

![Relasi antartabel](diagrams/erd.svg)

[Kamus data di Google Docs](https://docs.google.com/document/d/1RZY7anecTFpVUr5v9a234m8MSuI6DBDnCIODPl6aUBk/edit?usp=sharing)

[Detail relasi dan rancangan sistem](SYSTEM-DESIGN.md) · [Pengujian dan progres](../README.md#bukti-pengujian)
