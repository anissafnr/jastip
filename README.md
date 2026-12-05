# Jastip by @anissafnr — Frontend v8.1 (Sinkron dengan Backend `Kode-v8.1.js`)

## Ringkasan Pembaruan v8.0
1. **Sinkronisasi Versi v8.0:** Frontend (`APP_VERSION: 8.0.0`) dan Backend (`Kode-v8.js` — API `v8.0`) kini selalu memakai nomor versi seragam.
2. **Perbaikan Menyeluruh Tampilan Gambar Katalog & Drive:** Normalisasi URL Google Drive ke `https://lh3.googleusercontent.com/d/<ID>=w1000`, pemasangan `referrerpolicy="no-referrer"` pada seluruh tag `<img>` (Katalog Publik, Modal Detail, Katalog Admin, Form Produk + Live Preview, Form Pesanan QR, Nota & Invoice QR, Pengaturan Favicon/QRIS, dan Logo Header), serta *auto-retry* 3 tahap otomatis di `js/ui.js`.
3. **Nota & Invoice Disempurnakan:** Tombol `Unduh PDF` dihapus; tersisa **`Unduh Gambar`** dan **`Cetak`** (tombol gradien coklat `btn-hero`), pilihan pesanan menggunakan **Searchable Dropdown**, dan **Pratinjau Faktur** pada mobile memakai format tetap dengan **scroll horizontal & vertikal**.
4. **Katalog Barang Admin Lebih Ringkas:** Kolom **Kategori** digabungkan ke dalam kolom **Produk** (tepat di antara nama produk `.col-prod-name` dan kode `.field-hint`).

> **Penting saat redeploy:** Jangan timpa `js/config.js` Anda (atau isi kembali `GAS_URL` sebelum `git push`).

## Pembaruan v8.1 (UI Polish & Turnstile Lifecycle Fix)
1. **Tiering Fee Scrollable:** Dibungkus `.fee-tier-scroll` (`overflow-x: auto`) agar tidak pernah keluar dari kartu saat jendela dipersempit di desktop/tablet, dan tetap menjadi kartu bertumpuk rapi di mobile (`≤ 768px`).
2. **Event / Trip Mobile Sejajar Penuh:** `.kpi-grid-3` diubah ke `minmax(0, 1fr)` dengan `min-width: 0` sehingga lebar seluruh kartu KPI sejajar presisi dengan toolbar & tabel di bawahnya.
3. **Favicon, QRIS & QR Upload Adaptif:** Kolom input URL menempati lebar 100% di atas tombol aksi agar tautan selalu terbaca jelas di mobile maupun desktop.
4. **Cloudflare Turnstile Lifecycle Clean:** Widget Turnstile dibersihkan (`turnstile.remove()`) saat keluar dari `#login` dan dicegah agar tidak ter-render ganda saat background sync, sehingga menghilangkan error `postMessage` & *widget hung* di Console.
