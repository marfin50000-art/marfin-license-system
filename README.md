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

## Telegram Bot — MARFIN MODZ KEY SYSTEM

Tambahan endpoint bot: `POST /api/telegram` (set sebagai webhook Telegram).

Tambahkan Environment Variables di Vercel:
- `TELEGRAM_BOT_TOKEN` — token bot dari BotFather (jangan masukkan ke HTML atau APK).
- `ADMIN_TELEGRAM_ID` — Telegram user ID admin (default kode ini `8348211996`).
- `TELEGRAM_WEBHOOK_SECRET` — string rahasia acak untuk melindungi webhook.
- Variabel lama tetap diperlukan: `DATABASE_URL`, `KEY_SECRET`, `ADMIN_TOKEN`.

Perintah bot:
- `/start` atau `/help` — bantuan.
- `/gen 1 catatan` — buat key 1 hari.
- `/gen 7 catatan` — buat key 7 hari.
- `/gen 30 catatan` — buat key 30 hari.
- `/list` — 10 key terbaru beserta status ringkas.
- `/status` — status maintenance dan jumlah key aktif.

Hanya Telegram user ID admin yang bisa menjalankan perintah admin. Pengguna lain mendapat arahan menghubungi admin untuk meminta key. Panel web dan API lama tetap dipertahankan.

Set webhook setelah deploy (ganti URL dan token dengan milik sendiri):
`https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://<DOMAIN-VERCEL>/api/telegram&secret_token=<WEBHOOK_SECRET>`

Setelah itu tes dengan mengirim `/start` dan `/gen 1 tes` ke bot. Jangan membagikan token bot, ADMIN_TOKEN, DATABASE_URL, atau KEY_SECRET.
