# PALM ESTATE Simulator – Indonesia Edition

Simulasi perkebunan kelapa sawit Indonesia yang **berjalan sepenuhnya offline** di browser (PWA). Aplikasi ini bukan sekadar tampilan: seluruh pertumbuhan, produksi, cuaca, keuangan, dan keputusan dijalankan oleh mesin simulasi deterministik yang sama dengan yang diuji otomatis.

> **Prinsip integritas data:** nama varietas, nomor SK, dan potensi genetik bersumber dari eBenih/Ditjenbun/PPKS. Angka ekonomi, harga, dosis pupuk, dan respons tanaman yang tidak bersumber diberi label **Asumsi simulasi**. Aplikasi tidak menyajikan asumsi sebagai rekomendasi resmi atau harga pasar aktual.

---

## 1. Ringkasan fitur

| Sistem | Yang tersedia |
|---|---|
| Wizard kebun | 10 pilihan luas (0,25–20 ha), 8 wilayah iklim, 8 jenis tanah, jarak tanam segitiga 9 × 9 m ≈ 143 pohon/ha, potongan jalan/parit/bangunan/konservasi |
| Kesesuaian lahan | Kelas S1/S2/S3/N dari 13 faktor (curah hujan, suhu, bulan kering, drainase, tekstur, kedalaman, pH, C-organik, hara, lereng, salinitas, gambut, banjir). Peringatan gambut/konservasi wajib diakui sebelum menanam |
| Varietas | 66 entitas bawaan (53 terverifikasi) dengan SK/sumber/klasifikasi bahan tanam. Klon tidak dilabel ulang sebagai DxP. Bandingkan maksimal 4, rekomendasi beralasan, tambah	data resmi pengguna |
| Pembibitan | Dua fase (pre-nursery & main nursery), 6 tindakan berurutan, seleksi dan bibit afkir |
| Lahan & tanaman | Peta blok, status konservasi, identitas per pohon, 6+ tahap fenologis hingga siap replanting, animasi Canvas kebun |
| Pemeliharaan & OPT | 9 jenis pupuk dengan dosis spesifik tanah/umur, 6 hama/penyakit, biaya dan pemulihan kesehatan |
| Iklim | 8 wilayah dengan cuaca bulanan dinamis deterministik; kekeringan/banjir memengaruhi produksi |
| Panen & jual | 3 metode panen, 3 pembeli, 3 mode harga, stok TBS, animasi panen |
| Keuangan | Buku besar transaksi, 16+ metrik termasuk NPV, IRR, payback, BEP, ROI, kas, laba, biaya/kg, pinjaman + bunga + angsuran |
| Kontrol waktu | Jeda, 1×–100×, loncat bulan, **Lewati ke Panen**—setiap bulan diproses tepat satu kali |
| Generasi | Replanting dengan perbandingan generasi lama/baru dan animasi peremajaan |
| Navigasi | 20 halaman dengan sidebar dapat dilipat, pencapaian, ensiklopedia, eksperimen skenario |
| Penanda tahap | Popup notifikasi + riwayat permanen untuk wizard, persiapan lahan, pembibitan, penanaman, perpindahan fase tanaman, panen, penjualan, pencapaian, dan replanting; dapat dimatikan di Pengaturan |
| Penyimpanan | Autosave IndexedDB (24 entitas modular), beberapa slot manual, backup/pulihkan JSON, ekspor Excel/PDF/CSV |
| PWA | Manifest, ikon, service worker Workbox; offline setelah kunjungan pertama |

---

## 2. Menjalankan aplikasi

### Cara tercepat di Windows
1. Pasang **Node.js LTS** (https://nodejs.org/), centang *Add to PATH*.
2. Klik dua kali **`JALANKAN.bat`**.
3. Browser membuka `http://localhost:4173`. Kunjungan pertama memerlukan instalasi dependensi & build; berikutnya langsung cepat.

Panduan lengkap: [`docs/INSTALASI-WINDOWS.md`](docs/INSTALASI-WINDOWS.md).

### Pengembangan
```bat
npm install
npm run dev        :: membuka http://localhost:5173
```

### Produksi / build offline
```bat
npm run build      :: tsc --noEmit + vite build, hasil di folder dist/
npm run preview    :: http://localhost:4173
```

> Service worker hanya aktif di `localhost` atau HTTPS. Membuka `dist/index.html` lewat `file:///` **tidak** mengaktifkan PWA/offline.

### Android
Host `dist/` pada layanan HTTPS statis, buka dengan Chrome, lalu pilih **Menu ⋮ → Tambahkan ke Layar Utama / Install app**. Setelah aset ter-cache, aplikasi dapat dibuka tanpa internet. Progres tersimpan di IndexedDB perangkat.

---

## 3. Verifikasi (wajib)

```bat
npx tsc --noEmit     :: pemeriksaan tipe
npm test             :: 8 berkas, 83 pengujian
npm run build        :: build produksi + PWA
```

`npm test` mencakup:

- **22 pemeriksaan alur permainan** (`src/tests/gameplay.test.ts`) — daftar dan pemetaannya ada di [`docs/22-PEMERIKSAAN.md`](docs/22-PEMERIKSAAN.md).
- Unit test populasi & jarak tanam, kesesuaian lahan, pertumbuhan/produksi, finansial (NPV/IRR/payback/BEP).
- Test determinisme, akselerasi 100×, **tanpa transaksi dobel/terlewat**, rekonsiliasi kas–ledger, pinjaman, event, OPT, replanting, dan backup.
- Test penanda tahap (popup/riwayat, tanpa duplikat saat aksi diulang) dan ID unik slot manual.

Hasil terakhir: **8 berkas uji, 83 test lulus**.

### Catatan beta test (UI)
Alur berikut sudah dijalankan di browser: wizard → persiapan lahan → 6 tahap pembibitan → penanaman → pemupukan → akselerasi/loncat ke panen → keputusan kejadian → panen manual → penjualan → pinjaman & pelunasan → loncat 23 tahun → replanting generasi 2 → slot manual ganda → backup JSON & pulihkan → ekspor Excel/PDF/CSV. Tidak ada error console. Perbaikan yang ditemukan saat beta: berat tandan rata-rata kini tertimbang per tandan, tombol loncat memakai bahasa Indonesia konsisten, format kg di buku besar penjualan, dan slot manual tidak lagi saling menimpa.

---

## 4. Arsitektur

```
src/
  data/        sumber, tanah, iklim, varietas, asumsi/default, pencapaian
  engine/      utils, population, suitability, growth, weather, finance,
               simulation, validation, recommend, scenario   (murni, tanpa React)
  types/       model domain kanonik (24+ entitas)
  state/       gameStore.tsx – reducer, ticker, speed, autosave
  storage/     db.ts (IndexedDB + 24 tabel), schema.ts, persistence.ts, export.ts
  components/  Layout, Wizard, FarmCanvas, Charts, common
  pages/       20 halaman sesuai navigasi
  tests/       6 berkas Vitest
examples/      contoh backup save & konfigurasi skenario
scripts/       generator ikon/contoh serta patch historis
docs/          panduan instalasi, 22 pemeriksaan, sumber data
```

Mesin simulasi **`src/engine/simulation.ts`** adalah satu-satunya jalur perubahan state untuk aksi bermain. Semua mutasi kas melewati `charge()`/`income()` agar buku besar dan saldo kas tidak pernah diverge. RNG memakai `mulberry32` dengan seed dari profil (`gameSeed`), sehingga dua permainan dengan profil + seed sama menghasilkan riwayat identik.

### Penyimpanan
`IndexedDB` versi 2 berisi 24 tabel entitas (`games`, `profiles`, `blocks`, `palms`, `cycles`, `nurseryBatches`, `ledger`, `loans`, `assets`, `weather`, `harvests`, `sales`, `fertilizers`, `pests`, `maintenances`, `events`, `replantings`, `history`, `achievements`, `saveSlots`, `scenarios`, `settings`, `varieties`, `sources`) plus store `saves` untuk kompatibilitas. Data awal varietas, sumber, pengaturan, dan skenario di-seed saat tabel dibuat. Preferensi UI ada di LocalStorage.

---

## 5. Contoh data

- `examples/contoh-simulasi.json` — backup valid (62 pohon, 101 transaksi, 6 panen) yang bisa dipulihkan lewat halaman **Simpan**.
- `examples/contoh-skenario.json` — 3 konfigurasi skenario untuk halaman **Eksperimen**.

---

## 6. Batasan & kejujuran data

- Aplikasi adalah **simulator**, bukan alat penunjuk keputusan investasi nyata. Harga, upah, dosis, dan koefisien respons adalah asumsi yang dapat diubah pengguna.
- Potensi produksi varietas adalah **potensi genetik** dari literatur, bukan jaminan hasil kebun. Curah hujan, kesehatan, hara, dan umur memodifikasi hasil di engine.
- Varietas berlabel `produsen`/`perlu-verifikasi` sengaja tidak diberi nomor SK rekaan; hitungan terverifikasi ditampilkan apa adanya di UI.
- Ekspor PDF menggunakan font standar agar tetap berfungsi offline; karakter di luar ASCII dapat tampil berbeda.

Lihat lebih lanjut: [`docs/SUMBER-DATA.md`](docs/SUMBER-DATA.md).

---

## 7. Lisensi

Kode dibuat untuk penggunaan lokal/edukasi. Data pihak ketiga tetap menjadi milik sumber masing-masing; rujukan lengkap ada di `src/data/sources.ts`.
