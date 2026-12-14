# MARFIN VIP — GET KEY SYSTEM

Sistem license key sederhana untuk Vercel + Neon PostgreSQL.

## Isi fitur
- Halaman publik untuk verifikasi license key.
- Admin panel dengan token rahasia.
- Generate key acak untuk durasi 1 jam, 2 jam, atau 1–30 hari.
- Daftar 100 key terakhir, cabut key, dan maintenance ON/OFF.
- Key disimpan sebagai SHA-256 hash; key asli hanya ditampilkan satu kali saat dibuat.

## 1. Siapkan database Neon
1. Buat project database PostgreSQL di Neon.
2. Buka SQL Editor.
3. Salin seluruh isi `schema.sql`, lalu jalankan.
4. Salin connection string PostgreSQL dari Neon.

## 2. Siapkan Vercel
Upload folder project ini ke Vercel sebagai project baru. Pastikan Root Directory berada di folder project ini.

Tambahkan Environment Variables untuk Production (dan Preview jika diperlukan):
- `DATABASE_URL` = connection string Neon.
- `ADMIN_TOKEN` = token admin panjang dan acak yang hanya kamu simpan.
- `KEY_SECRET` = rahasia acak lain, berbeda dari ADMIN_TOKEN.

Contoh membuat secret acak: gunakan password manager atau generator tepercaya. Jangan kirim token/secret ke siapa pun dan jangan menaruhnya di HTML.

Setelah menambah/mengubah Environment Variables, lakukan deployment baru.

## 3. Buka sistem
- Publik: `https://DOMAIN-KAMU.vercel.app/`
- Admin: `https://DOMAIN-KAMU.vercel.app/admin.html`
- Health check: `https://DOMAIN-KAMU.vercel.app/api/health`

Masuk admin dengan nilai `ADMIN_TOKEN`.

## Catatan penting
- Durasi key mulai dihitung saat key dibuat, bukan saat pertama kali dipakai.
- Key asli tidak bisa dilihat ulang setelah halaman pembuatan ditutup. Simpan/copy saat baru dibuat.
- Endpoint verifikasi ini cocok sebagai backend dasar. Aplikasi/skrip yang memakai key harus memanggil `/api/verify` melalui HTTPS dan memeriksa `valid: true`.
- Untuk produksi dengan trafik besar, tambahkan rate limiting, audit log, dan pembatasan percobaan verifikasi.
- Jangan pernah menaruh `ADMIN_TOKEN`, `KEY_SECRET`, atau `DATABASE_URL` di kode frontend.
