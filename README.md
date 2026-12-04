# Jastip by @anissafnr — Frontend v8.0 (Sinkron dengan Backend `Kode-v8.js`)

## Ringkasan Pembaruan v8.0
1. **Sinkronisasi Versi v8.0:** Frontend (`APP_VERSION: 8.0.0`) dan Backend (`Kode-v8.js` — API `v8.0`) kini selalu memakai nomor versi seragam.
2. **Perbaikan Menyeluruh Tampilan Gambar Katalog & Drive:** Normalisasi URL Google Drive ke `https://lh3.googleusercontent.com/d/<ID>=w1000`, pemasangan `referrerpolicy="no-referrer"` pada seluruh tag `<img>` (Katalog Publik, Modal Detail, Katalog Admin, Form Produk + Live Preview, Form Pesanan QR, Nota & Invoice QR, Pengaturan Favicon/QRIS, dan Logo Header), serta *auto-retry* 3 tahap otomatis di `js/ui.js`.
3. **Nota & Invoice Disempurnakan:** Tombol `Unduh PDF` dihapus; tersisa **`Unduh Gambar`** dan **`Cetak`** (tombol gradien coklat `btn-hero`), pilihan pesanan menggunakan **Searchable Dropdown**, dan **Pratinjau Faktur** pada mobile memakai format tetap dengan **scroll horizontal & vertikal**.
4. **Katalog Barang Admin Lebih Ringkas:** Kolom **Kategori** digabungkan ke dalam kolom **Produk** (tepat di antara nama produk `.col-prod-name` dan kode `.field-hint`).

> **Penting saat redeploy:** Jangan timpa `js/config.js` Anda (atau isi kembali `GAS_URL` sebelum `git push`).
