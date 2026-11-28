# 22 Pemeriksaan Alur Permainan

Seluruh pemeriksaan ini dijalankan oleh `npm test` melalui `src/tests/gameplay.test.ts`. Setiap pemeriksaan memanggil **engine nyata** (`src/engine/*`), bukan hanya memeriksa keberadaan elemen tampilan.

| No | Pemeriksaan | Yang diverifikasi | Hasil yang diharapkan |
|---|---|---|---|
| 01 | Wizard luas kebun | `AREA_OPTIONS` | Tepat 10 pilihan: 0,25; 0,5; 1; 2; 3; 5; 7,5; 10; 15; 20 ha; maksimal 20 ha |
| 02 | Jarak tanam segitiga | `plantedGame` 1 ha tanpa potongan | 143 pohon (≈ 143 pohon/ha pada 9 × 9 m) |
| 03 | Potongan lahan | Perbandingan dengan/ tanpa jalan, parit, bangunan, konservasi | Populasi berkurang bila ada potongan; blok konservasi tidak ditanam |
| 04 | Delapan tanah + gambut | `SOIL_TYPES` | 8 entitas; organosol/gambut memuat catatan konservasi & peringatan |
| 05 | Katalog varietas | `allVarieties()`, `verifiedCount()` | ≥ 30 entitas, ≥ 30 terverifikasi; SK tidak direkayasa untuk yang belum terverifikasi |
| 06 | Integritas bahan tanam | `materialType` | Klon/sumber genetik tidak disebut DxP; nama DxP tidak mengandung “klon” |
| 07 | Sumber data | `SOURCES` | ≥ 5 sumber, setiap sumber punya nama/status/cakupan parameter |
| 08 | Pembibitan dua fase | `startNursery`, `tendNursery` | Enam tindakan berurutan; batch siap tanam sebelum `plantSeedlings` |
| 09 | Identitas tanaman | `GameState.palms` | Setiap pohon punya ID unik, blok, varietas, generasi = 1 |
| 10 | Tahap tumbuh | `advanceMonth` × 301 | Tanaman mencapai status `replanting`; riwayat umur tercatat |
| 11 | Sembilan pupuk | `DEFAULT_SETTINGS.fertilizerDoses` | 9 dosis & 9 harga; dosis tidak semuanya sama |
| 12 | Enam OPT | Simulasi 36 bulan, tekanan hama tinggi | ≥ 1 hama muncul; severity dalam (0, 1] |
| 13 | Delapan wilayah iklim | `CLIMATE_REGIONS` | 8 wilayah unik |
| 14 | Tiga metode panen | `harvestBlockNow` | Biaya per kg: sendiri < borongan < tenaga kerja |
| 15 | Tiga pembeli & mode harga | `currentPrice`, `sellTBS` | Harga tetap/manual/dinamis; pabrik > pengepul > independen |
| 16 | ≥ 16 metrik finansial | `summarizeFinance` | Objek ringkasan memuat ≥ 16 field; NPV awal = −modal |
| 17 | Pinjaman | `takeLoan`, `advanceMonth` | Pencairan tercatat; bunga & angsuran muncul; kas cocok dengan ringkasan |
| 18 | Akselerasi waktu | `advanceDays` 365 hari | 12 bulan diproses; 12 entri riwayat unik; tidak ada bulan ganda |
| 19 | Replanting | `replant` | Generasi naik; pohon kembali `bibit`; catatan siklus & biaya dibuat |
| 20 | Navigasi 17+ halaman | `NAV_ITEMS` | ≥ 17 halaman unik, beberapa grup; sidebar dapat dilipat |
| 21 | Pencapaian | `ACHIEVEMENTS` vs state | Pencapaian hanya dari ID resmi dan tanggal pembukaan tercatat |
| 22 | Backup JSON | `buildBackup`, `parseBackup` | Save dipulihkan dengan jumlah pohon & transaksi sama; JSON rusak ditolak |

## Pemeriksaan pendukung di berkas lain

Berkas | Fokus | Jumlah test
---|---|---
`src/tests/population.test.ts` | Populasi 9 × 9 m, potongan lahan, bibit cadangan 5%, batas 60%, 10 pilihan luas | 9
`src/tests/suitability.test.ts` | S1/S2/S3/N, 13 faktor, peringatan gambut/erosi, konfirmasi pengguna | 9
`src/tests/growth.test.ts` | Urutan tahap, kurva umur, tinggi, kesehatan, potensi genetik, indeks musim | 9
`src/tests/finance.test.ts` | NPV, IRR, payback, BEP, rekonsiliasi ledger, arus kas | 6
`src/tests/simulation.test.ts` | Determinism, akselerasi 100×, transaksi sekali, pinjaman, event, OPT, replanting, validasi | 19

**Total: 74 test.** Jalankan dengan `npm test`.

### Catatan penting tentang akuntansi

- `charge()` dan `income()` adalah satu-satunya titik perubahan kas. Keduanya membulatkan nilai yang sama untuk ledger dan saldo.
- Aksi otomatis di `advanceMonth()` harus menetapkan kembali draft yang dikembalikan (`s = applyFertilizer(...)` dll.), jika tidak transaksi akan hilang.
- `takeLoan()` mencatat pencairan pokok di kategori `pinjaman` dan biaya admin di `lainnya`; pokok pinjaman tidak dihitung sebagai pendapatan.
- Tes “kas = ringkasan keuangan” dan “satu penjualan = satu transaksi” menjaga tidak ada transaksi dobel/terlewat saat percepatan 100×.
