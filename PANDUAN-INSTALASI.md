# Panduan Instalasi — Jastip by @anissafnr

## Bagian 1: Setup Backend (Google Apps Script)
1. Buka https://script.google.com → **Proyek Baru** → beri nama `Jastip by @anissafnr API`.
2. Hapus isi `Code.gs`, ganti nama menjadi `Kode.gs`, lalu **salin-tempel seluruh isi file `Kode.js`**.
3. (Opsional) Aktifkan tampilan `appsscript.json` di *Project Settings*, lalu salin isi `appsscript.json`.
4. Jalankan fungsi **`setupAppEnvironment`** **HANYA SEKALI**:
   - Pilih `setupAppEnvironment` di dropdown toolbar → klik **Run**.
   - Klik **Review permissions** → pilih akun Google Anda → **Advanced** → **Go to ... (unsafe)** → **Allow**.
   - Cek **Execution Log**: pastikan muncul `✅ SETUP BERHASIL!` beserta link Spreadsheet, Drive Folder, dan akun Admin awal (`anissa@jastip.id` / `Admin123!`).
5. Deploy Web App:
   - Klik **Deploy → New deployment → Web app**.
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
   - Klik **Deploy** → salin URL yang berakhiran `/exec`.

## Bagian 2: Konfigurasi & Deploy Frontend ke GitHub Pages
1. Ekstrak file `jastip-anissafnr-frontend.zip` ke sebuah folder (misal `jastip-anissafnr`).
2. Pastikan saat folder dibuka, Anda langsung melihat `index.html`, folder `css/`, dan folder `js/` di baris teratas (bukan terbungkus folder tambahan).
3. Buka `js/config.js`, ganti `'PASTE_URL_WEB_APP_GAS_DI_SINI'` dengan URL `/exec` dari Bagian 1, lalu simpan.
4. Buka terminal (PowerShell / Git Bash) tepat di folder hasil ekstrak tersebut (`dir` harus menampilkan `index.html`), lalu jalankan:
   ```bash
   git init
   git add .
   git commit -m "Upload pertama Jastip by @anissafnr"
   git branch -M main
   git remote add origin https://github.com/USERNAME/NAMA-REPO.git
   git push -u origin main
   ```
5. Di GitHub → **Settings → Pages** → Source: **Deploy from a branch** → Branch: `main` `/ (root)` → centang **Enforce HTTPS** → **Save**.

## Bagian 3: Import Data dari App Lama & Cutover
1. Login ke Portal Admin → **Pengaturan → Migrasi Database**.
2. Tempel URL/ID Spreadsheet app lama (hanya dibaca, tidak pernah diubah).
3. Klik **Pindai (Dry-Run)** untuk memeriksa jumlah baris yang akan ditambah/diperbarui tanpa menulis apa pun.
4. Jika sudah sesuai, klik **Jalankan Import**.
5. Tepat sebelum pindah (cutover), jalankan **Import** sekali lagi (*delta sync*) agar transaksi terakhir ikut masuk.
   - *Catatan:* Akun Admin & sesi login lama tidak ikut dimigrasi demi keamanan; gunakan akun Google yang sama agar ID gambar Drive tetap terbaca.
