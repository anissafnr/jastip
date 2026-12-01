# Jastip by @anissafnr — Frontend (GitHub Pages)

Aplikasi web monitoring jasa titip (jastip) berbasis arsitektur **GAS-PRO-API** (Frontend statis vanilla HTML/CSS/JS + Google Apps Script REST API).

## Struktur Repository (Root = Folder Ini)
- `index.html` — Halaman SPA utama (Katalog Publik + Login Admin + Portal Admin)
- `css/style.css` — Design System *Atelier Peach & Bronze*
- `js/config.js` — Konfigurasi `GAS_URL` backend
- `js/api.js` — Klien REST `fetch()` CORS-safe + kompresi gambar browser
- `js/store.js` — State lokal, LocalStorage SWR, kalkulator fee & renderer nota WA
- `js/ui.js` — Komponen modal, toast, formatter, SVG icons
- `js/pages-public.js` — Katalog publik & Login Admin
- `js/pages-admin.js` — 12 modul panel admin (termasuk Impor Excel & Migrasi Database)
- `js/app.js` — Router SPA 0ms

> **Penting:** Isi `GAS_URL` di `js/config.js` sebelum menjalankan `git push` ke GitHub Pages.
