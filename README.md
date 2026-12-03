# Jastip by @anissafnr — Frontend v3.0 (GitHub Pages)

## Pembaruan v3.0
1. Perbaikan tampilan **QR Code** pada Pratinjau Nota, Ekspor PNG, dan PDF (menghapus blokir CORS `crossorigin` pada tautan Drive + fallback base64 otomatis dari server).
2. **Auto-hapus gambar lama di Google Drive** (`setTrashed`) saat foto Katalog Barang, QR Pesanan, Bukti Transfer, QRIS Standar, atau Favicon diganti/dihapus agar tidak menumpuk menjadi sampah.
3. Perbaikan **header mobile** (`w_02`): teks kursif `Jastip by @anissafnr` tidak lagi tercrop di sisi kiri, warna tombol sesuai desain `w_02`, dan posisi header kembali **sticky** (`overflow-x: clip`).
4. Halaman khusus **Form Tambah & Edit Produk Titipan (`#item-form`)** sesuai desain `w_07` dengan pratinjau foto, **Live Card Preview**, dan **Ringkasan Margin & Trip**.

> **Penting saat redeploy:** Jangan timpa `js/config.js` Anda (atau isi kembali `GAS_URL` sebelum `git push`).
