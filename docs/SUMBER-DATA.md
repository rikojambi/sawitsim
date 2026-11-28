# Sumber Data & Aturan Integritas

## 1. Prinsip

Aplikasi membedakan tiga lapisan data dan tidak mencampurnya:

1. **Data resmi / publikasi** — nama varietas, pemilik, nomor SK, tanggal pelepasan, potensi genetik, karakter pertumbuhan. Disimpan pada field `name`, `owner`, `skNumber`, `releaseDate`, `production`, `growth`, dan `sourceIds`.
2. **Data produsen / perlu verifikasi** — varietas yang tersedia secara komersial tetapi SK-nya belum diverifikasi. `skNumber = null`, `confidence` sesuai status, dan jumlahnya ditampilkan terpisah.
3. **Asumsi simulasi** — harga TBS, upah, biaya angkut, dosis pupuk, koefisien produksi, mortalitas, tekanan OPT, suku bunga, inflasi. Disimpan di `SimulationSettings` dan `Variety.sim`, serta diberi label “asumsi simulasi” di antarmuka.

Potensi produksi pada katalog adalah **potensi genetik** dari literatur, bukan prediksi panen kebun pengguna. Di engine, potensi tersebut dimodifikasi oleh umur, cuaca, kesehatan, hara, kepadatan, dan kehilangan panen.

## 2. Daftar sumber

Metadata lengkap (URL, tanggal akses, cakupan parameter, status) ada di `src/data/sources.ts` dan ditampilkan di halaman **Varietas** / **Ensiklopedia**. Ringkasannya:

| Sumber | Status | Cakupan utama |
|---|---|---|
| eBenih – Ditjen Perkebunan | resmi | Nama varietas, SK, tanggal pelepasan, pemilik |
| Ditjen Perkebunan – BABE BUN PSR | resmi | Sumber benih, karakteristik, potensi produksi, umur panen |
| PPKS – PVT & SK Menteri Pertanian | resmi | Status hukum, nomor PVT/SK |
| BPTP Sulbar – Buku Budidaya & Varietas Sawit (2020) | publikasi | Potensi TBS, rendemen, tandan/pohon, berat tandan, pertumbuhan |
| Riset Perkebunan Nusantara | resmi | Karakter unggul, SK, toleransi Ganoderma |
| PPBTPI | produsen | Daftar produsen benih, ketersediaan |
| Ditjen Perkebunan 2022 / 2025 | resmi | Pelepasan varietas tambahan |

## 3. Aturan varietas

- Nama dan SK **tidak direkayasa**. Jika SK tidak ditemukan pada sumber, field dibiarkan `null` dan status menjadi `perlu-verifikasi` / `produsen`.
- Bahan tanam dinyatakan eksplisit: `DxP`, `DP`, `klon`, `semi-klon`, atau `sumber-genetik`. Klon Nusaklon tidak disamakan dengan benih DxP.
- Sumber genetik (misalnya materials untuk pemuliaan) tidak dianggap sebagai varietas siap edar.
- Pengguna dapat menambah varietas resmi melalui halaman **Varietas**. Entri pengguna hanya dihitung sebagai “terverifikasi” bila pengguna menandainya demikian dan mencantumkan sumber.
- Jumlah terverifikasi ditampilkan apa adanya; apabila lebih sedikit dari target, aplikasi menampilkan angka tersebut, bukan angka palsu.

## 4. Kesesuaian lahan

`src/engine/suitability.ts` mengevaluasi 13 faktor: curah hujan tahunan, suhu, bulan kering, kualitas drainase, tekstur, kedalaman efektif, pH, C-organik, hara N/P/K/Mg/B, kemiringan, salinitas, kedalaman gambut, dan risiko banjir.

- Kelas: **S1** (sangat sesuai), **S2** (cukup sesuai), **S3** (sesuai marginal), **N** (tidak sesuai).
- Faktor pembatas paling lemah diberi penalti, tetapi lahan baik tidak serta-merta gugur karena satu hara mikro.
- Gambut, kemiringan > 15°, salinitas tinggi, dan banjir selalu memunculkan peringatan. Penanaman pada S3/N memerlukan pengakuan eksplisit pengguna (`acknowledgedSuitability`).
- Blok konservasi tidak pernah menerima tanaman, berapapun luasnya.

## 5. Ekonomi & simulasi

Semua angka ekonomi awal berada di `src/data/defaults.ts` dan dinyatakan sebagai asumsi:

- Harga TBS Rp/kg, mode harga tetap/dinamis/manual, tiga pembeli dengan potongan berbeda.
- Upah tenaga kerja, biaya transport per km, biaya pemeliharaan, inflasi, suku bunga.
- Dosis 9 jenis pupuk (dalam kg/ha/tahun) yang disesuaikan umur dan tanah—bukan dosis universal.
- Biaya pembukaan lahan, pembibitan, peremajaan.

Perhitungan finansial (`src/engine/finance.ts`) mencakup investasi, operasional, pendapatan, penyusutan, pajak, bunga, angsuran, laba kotor/bersih, ROI, NPV, IRR, payback, BEP harga, BEP produksi, biaya per kg, biaya per ha, pendapatan per ha, dan saldo kas. Kas dan buku besar diverifikasi konsisten oleh unit test.

## 6. Cara memperbarui data

1. Tambah/memperbaiki entri di `src/data/*.ts` atau `src/data/sources.ts`.
2. Jika menambah varietas, sertakan `sourceIds` yang ada dan jangan mengisi SK tanpa bukti.
3. Jalankan `npm test`—pemeriksaan katalog dan 22 pemeriksaan alur permainan akan menolak data yang melanggar aturan di atas.
4. Jalankan `npm run build` agar perubahan masuk ke bundle PWA.
