# Backend BALAP

This guide is for the optional legacy PHP/MySQL backend. The current Supabase setup uses email invitations; follow [the Supabase guide](../supabase/README.md) instead.

Backend ini memakai PHP, PDO MySQL, dan database `balap`.

## Konfigurasi lokal

1. Pastikan MySQL Laragon aktif dan database `balap` sudah dibuat dari `database.sql`.
2. Salin `config.example.php` menjadi `config.local.php` di folder `api`.
3. Sesuaikan host, port, username, dan password MySQL di `config.local.php`.
4. Buka situs melalui server PHP/Apache Laragon. Jangan membukanya sebagai `file://` atau melalui Live Server.
5. Buka tombol **Masuk panitia**. Jika tabel `pengguna` masih kosong, formulir akan membuat admin pertama (username awal `adminbalap01`). Pembuatan admin awal dibatasi untuk permintaan dari komputer lokal.
6. Setelah masuk sebagai admin, buka **Pengaturan → Akun panitia** untuk membuat akun panitia, misalnya `panitiabalap`.

Kata sandi dimasukkan langsung melalui formulir dan disimpan sebagai hash. Jangan menaruh kata sandi di `database.sql`, kode, atau repositori. Gunakan kata sandi yang lebih kuat sebelum situs dipublikasikan.
Jangan unggah `config.local.php` ke repositori atau server publik.

## Pratinjau lokal tanpa backend

Buka `index.html` sebagai file lokal, pilih **Masuk panitia**, lalu **Masuk pratinjau Panitia**. Mode ini hanya membuka tampilan tanpa memeriksa kata sandi atau menyimpan perubahan ke server. Nilai operasional awal kosong; data lokal yang pernah disimpan di browser tetap dapat muncul. Mode ini bukan autentikasi aman dan hanya untuk pratinjau lokal.

## Modul yang sudah terhubung

- Login dan sesi admin/panitia
- Berita: baca dan tambah
- Stok karung: baca dan tambah karung
- Kas: baca dan catat pemasukan/pengeluaran
- Penyaluran: baca dan tambah penerima

Panduan ini hanya menjelaskan backend PHP/MySQL lama. Untuk website yang terhubung ke Supabase, ikuti [panduan Supabase](../supabase/README.md).
