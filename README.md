# Jastip by @anissafnr — Frontend v6.0 (Security Hardened: High F-02..F-05)

## Pembaruan Keamanan v6.0 (Wajib Pasang Bersama `Kode-v6.js`)
1. **F-02 (XSS Atribut HTML):** Seluruh interpolasi ID, berat, harga, dan atribut HTML pada `app.js`, `pages-public.js`, dan `pages-admin.js` kini melewati `UI.esc()` (termasuk backtick) atau konversi `Number()`.
2. **F-03 (Pemisahan PII & Key Stretching):** `localStorage` hanya menyimpan katalog publik (zero PII pelanggan / transaksi). Data Member, Pesanan, dan Link Bukti hanya hidup sementara di `sessionStorage` selama tab Admin aktif dan langsung dibersihkan saat logout/idle. Password backend ditingkatkan ke HMAC-SHA256 iteratif (500 putaran) dengan *lazy upgrade* otomatis saat login dan perbandingan waktu-konstan.
3. **F-04 (Manajemen Sesi Ketat):** Token sesi dipindah dari `localStorage` ke `sessionStorage`, memakai token bertanda tangan HMAC (`SESSION_SECRET` di Script Properties) berumur ketat **2 jam**, *idle auto-logout* **30 menit**, revokasi token saat logout, serta revokasi lintas perangkat saat ganti/reset sandi.
4. **F-05 (Rollback Optimistic UI & Anti-Bot Login):** Seluruh mutasi optimistik di panel Admin kini memiliki snapshot & *auto-rollback* saat sinkronisasi server gagal. Form `#login` dilengkapi Honeypot, timing guard, progressive throttling, lockout persisten, global rate limit, serta dukungan opsional **Cloudflare Turnstile** yang dapat diatur langsung dari `Pengaturan → Kelola Admin & Sandi`.

> **Penting saat redeploy:** Jangan timpa `js/config.js` Anda (atau isi kembali `GAS_URL` sebelum `git push`).
