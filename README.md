# Jastip by @anissafnr — Frontend v4.0 (GitHub Pages)

## Pembaruan v4.0
1. Perbaikan bug checkbox **Select All** (`#chkAllItems`) di header tabel Katalog Barang (kini sinkron `checked` & `indeterminate`, ditambah tombol **Batal Pilih**).
2. Posisi **Toast Notification** dinaikkan otomatis saat floating cart bar tampil di Katalog Publik agar tidak lagi saling tumpang tindih.
3. Upgrade halaman **Manajemen Event / Trip Belanja** mengacu ke desain `w_05` (3 KPI cards, filter pill status + pencarian, monogram event, progress bagasi, omzet) + aksi **Hapus** dengan **validasi relasi** (katalog barang, pesanan, rincian item, file Drive) dan **cascade delete** aman.

> **Penting saat redeploy:** Jangan timpa `js/config.js` Anda (atau isi kembali `GAS_URL` sebelum `git push`).
