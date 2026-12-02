# Jastip by @anissafnr — Frontend v2.0 (GitHub Pages)

## Pembaruan v2.0
1. Perbaikan tombol coklat (`.btn-hero`) — menghilangkan artefak garis di tepi border-radius.
2. Favicon default jastip (SVG) + dapat diganti kapan saja di menu **Pengaturan → Profil, Favicon & QRIS**.
3. Pagination & urutan **DESC** (data terbaru di atas) di semua menu tabel & katalog publik.
4. Gambar katalog publik non-1:1 memakai `object-fit: contain` (tampil penuh tanpa tercrop).
5. Tombol **More ›** & modal Detail Produk pada katalog publik untuk teks keterangan yang panjang.
6. Cetak Nota & Invoice mendukung ekspor **Gambar (.png)** dan **PDF** dengan **QR Code khusus per pesanan** (fallback ke **QRIS Standar** dari Pengaturan).
7. Header mobile responsif sesuai desain `w_02` tanpa overflow layar.

> **Penting saat redeploy:** Jangan lupa isi kembali `GAS_URL` Anda di `js/config.js` sebelum menjalankan `git push`!
