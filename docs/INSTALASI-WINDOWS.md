# Panduan Instalasi di Windows (Offline)

Panduan ini untuk menjalankan **PALM ESTATE Simulator – Indonesia Edition** di Windows 10/11 tanpa bergantung pada internet setelah instalasi pertama.

## A. Instalasi sekali (perlu internet)

1. **Pasang Node.js LTS**
   - Unduh dari https://nodejs.org/ (pilih tombol *LTS*).
   - Saat instalasi, pastikan **Add Node.js to PATH** dicentang.
   - Verifikasi di *Command Prompt*:
     ```bat
     node --version
     npm --version
     ```
     Contoh hasil: `v24.x.x` dan `10.x.x` atau lebih baru.

2. **Ekstrak folder proyek**
   - Misalnya ke `C:\PalmEstate\palm-estate-simulator`.
   - Pastikan path tidak terlalu panjang dan bukan folder yang dilindungi seperti `C:\Program Files`.

3. **Instal dependensi**
   ```bat
   cd /d C:\PalmEstate\palm-estate-simulator
   npm install
   ```
   - Tunggu hingga selesai. Folder `node_modules` akan dibuat.
   - Jika ada peringatan *vulnerabilities*, aplikasi tetap dapat dijalankan; peringatan tersebut berasal dari paket pendukung build/ekspor.

4. **Buat build produksi**
   ```bat
   npm run build
   ```
   - Perintah ini menjalankan pemeriksaan TypeScript lalu Vite build.
   - Hasil berada di folder `dist\`. Jangan menghapus folder ini saat pakai mode offline.

## B. Menjalankan aplikasi

### Cara paling mudah
Klik dua kali **`JALANKAN.bat`**. File ini otomatis:

1. Memeriksa Node.js.
2. Menginstal dependensi bila `node_modules` belum ada.
3. Membangun aplikasi bila `dist\index.html` belum ada.
4. Membuka browser di `http://localhost:4173` dan menjalankan server lokal.

Untuk menghentikan server, kembali ke jendela Command Prompt lalu tekan `Ctrl+C`.

### Manual
```bat
cd /d C:\PalmEstate\palm-estate-simulator
npm run preview
```
Lalu buka `http://localhost:4173`.

### Mode pengembangan
```bat
npm run dev
```
Buka `http://localhost:5173`. Mode ini untuk mengubah kode, bukan untuk pemakaian harian.

## C. Memasang sebagai aplikasi (PWA)

1. Buka `http://localhost:4173` dengan **Chrome** atau **Edge**.
2. Tunggu hingga halaman dimuat penuh (service worker terdaftar saat build produksi).
3. Klik ikon **Install app** di bilah alamat, atau **Menu ⋮ → Apps/Settings → Install this site as an app**.
4. Setelah terpasang, aplikasi dapat dibuka dari Start Menu tanpa membuka browser.

> Catatan: PWA tidak aktif jika file dibuka langsung dengan `file:///.../dist/index.html`. Selalu gunakan `localhost` atau HTTPS.

## D. Pemakaian offline sehari-hari

- Server `npm run preview` berjalan di komputer sendiri; koneksi internet tidak diperlukan.
- Progres disimpan otomatis di **IndexedDB** browser (nama database `palm-estate-simulator`).
- Gunakan halaman **Simpan** untuk:
  - membuat slot manual sebelum keputusan besar;
  - mengunduh backup JSON;
  - memulihkan backup dari komputer lain.
- Jika menghapus data browser, backup JSON adalah satu-satunya cara pemulihan—unduh secara berkala.

## E. Android (ringkas)

1. Host folder `dist\` di server HTTPS statis (atau jalankan `npm run dev -- --host` di jaringan lokal untuk pengujian).
2. Buka alamat tersebut di Chrome Android.
3. Pilih **Menu ⋮ → Tambahkan ke Layar Utama / Install app**.
4. Setelah dibuka sekali dengan internet, aplikasi dapat dipakai offline; data tersimpan di perangkat.

## F. Pemecahan masalah

| Gejala | Penyelesaian |
|---|---|
| `node` tidak dikenal | Pasang ulang Node.js dengan centang *Add to PATH*, lalu buka Command Prompt baru. |
| `npm install` gagal | Periksa koneksi internet; hapus `node_modules` dan `package-lock.json` hanya bila diperlukan, lalu ulangi. |
| Halaman kosong / service worker tidak aktif | Pastikan membuka `http://localhost:4173`, bukan `file:///...`. Hapus cache browser lalu muat ulang. |
| Port 4173 dipakai aplikasi lain | Jalankan `npm run preview -- --port 4174` dan buka `http://localhost:4174`. |
| Build gagal pada langkah `tsc` | Jalankan `npm test` untuk melihat detail dan perbaiki sesuai pesan error. |
| Slot hilang | Data browser mungkin terhapus. Pulihkan dari file backup JSON di halaman **Simpan**. |

## G. Verifikasi instalasi

```bat
npx tsc --noEmit
npm test
npm run build
```

`npm test` harus menampilkan **6 test files / 74 tests passed**, termasuk 22 pemeriksaan alur permainan.
