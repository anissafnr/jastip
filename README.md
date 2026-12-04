# Jastip by @anissafnr — Frontend v7.3 (Security Patch Complete: Critical + High + Medium)

## Pembaruan Keamanan v7.0 (Pasang Bersama `Kode-v7.js`)
1. **F-06 (Formula Injection):** Ekspor `.xlsx` (`UI.sanitizeSheetRow`) dan penulisan ke Google Sheets (`safeSheetValue_`) otomatis menetralkan awalan formula (`=`, `+`, `-`, `@`).
2. **F-07 (Supply Chain SheetJS):** Versi SheetJS diperbarui dari `0.18.5` (rentan CVE-2023-30533 & CVE-2024-22363) ke **SheetJS CE `0.20.3`** resmi, disertai batas unggah Excel (maks. 5 MB / 500 baris, `cellFormula: false`).
3. **F-08 (CSP Ketat Tanpa `unsafe-inline` Script):** Seluruh inline `onclick="..."` dan `onerror="..."` telah dihapus dan diganti event listener JS + `<meta http-equiv="Content-Security-Policy">` ketat di `index.html`.
4. **F-09 (Integritas Harga/Fee Server):** `saveOrder` di `Kode-v7.js` memverifikasi harga, berat, dan add-on barang katalog langsung dari database server serta membatasi diskon fee (`0 <= Fee_Final <= Fee_Hitung`).
5. **F-10 (Audit Trail, Lock Safety & Safe Errors):** Aksi sensitif/destruktif dicatat ke sheet `Audit_Logs` (dengan redaksi rahasia otomatis), pembersihan Drive dipindah keluar `ScriptLock` memakai `tryLock`, dan error internal server tidak dibocorkan mentah ke UI.

## Opsional: Vendoring Lokal Library Eksternal (Zero CDN Dependency)
Jika ingin meng-host sendiri seluruh library di repositori GitHub Pages:
```bash
mkdir -p js/vendor
curl -sL https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js -o js/vendor/chart-4.4.3.umd.min.js
curl -sL https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js -o js/vendor/xlsx-0.20.3.full.min.js
curl -sL https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js -o js/vendor/html2canvas-1.4.1.min.js
```
Lalu ubah 3 tag `<script defer src="...">` di `index.html` menjadi `./js/vendor/...` dan hapus `https://cdn.jsdelivr.net https://cdn.sheetjs.com` dari directive `script-src` di `<meta http-equiv="Content-Security-Policy">`.

> **Penting saat redeploy:** Jangan timpa `js/config.js` Anda (atau isi kembali `GAS_URL` sebelum `git push`).

## Pembaruan v7.2 (Console DevTools Clean — 0 Errors, 0 Warnings, 0 Improvements)
- Seluruh elemen `<input>`, `<select>`, dan `<textarea>` di halaman publik maupun seluruh halaman Admin dilengkapi atribut `id` & `name` unik.
- Seluruh elemen `<label>` ditautkan penuh via `for="..."` atau *wrapping*, dan judul grup non-input diubah ke `<div class="field-label">`.

## Pembaruan v7.3 (Session Redirect, Mobile Responsiveness & Unified Invoice Format)
- **Session Guard `#login`:** Jika Admin masih memiliki sesi aktif valid (`API.hasValidSession()`), membuka `#login` otomatis diarahkan ke `#dashboard` tanpa menampilkan form login.
- **Mobile Responsif Penuh:** Perbaikan overflow horizontal pada **Input/Edit Pesanan**, **Nota & Invoice** (bubble WA + tabel faktur), dan transformasi **Tiering Fee** menjadi kartu responsif rapi pada layar mobile.
- **Format Nota Seragam 100%:** Pratinjau, Unduh Gambar (PNG offscreen 680px), Unduh PDF (`Kode-v7.2.js`), dan Cetak (`@media print`) kini memakai satu desain seragam sesuai versi Pratinjau Gold Theme.
