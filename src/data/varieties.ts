import type { Variety } from '../types';

/**
 * KATALOG BAHAN TANAM / VARIETAS SAWIT INDONESIA
 *
 * Aturan integritas data:
 * - Nama, pemilik, nomor SK, dan tanggal pelepasan diambil dari eBenih/Ditjenbun/PPKS
 *   (lihat src/data/sources.ts). Tidak ada nama varietas yang direka.
 * - Bila SK tidak tersedia pada sumber, field skNumber = null dan confidence = 'perlu-verifikasi'.
 * - Potensi produksi yang tercantum adalah POTENSI GENETIK dari publikasi resmi, bukan prediksi
 *   panen kebun pengguna. Angka yang tidak bersumber disimpan sebagai Asumsi simulasi pada `sim`.
 * - Klon (Nusaklon) tidak disamakan dengan benih DxP; jenis bahan tanam ditulis eksplisit.
 */

type Override = Partial<Omit<Variety, 'sim' | 'production' | 'growth'>> & {
  sim?: Partial<Variety['sim']>;
  production?: Partial<Variety['production']>;
  growth?: Partial<Variety['growth']>;
  releaseDate?: string;
};

const DEFAULT_SIM: Variety['sim'] = {
  yieldFactor: 0.85,
  heightFactor: 1,
  diseaseResistance: 0.5,
  droughtTolerance: 0.5,
  seedlingCost: 18500,
  earlyYieldFactor: 1,
};

const mk = (
  id: string,
  name: string,
  owner: string,
  sk: string | null,
  year: number | null,
  releaseDate: string | undefined,
  o: Override = {},
): Variety => ({
  id,
  name,
  materialType: o.materialType ?? 'DxP',
  owner,
  skNumber: sk,
  releaseYear: year,
  releaseDate,
  sourceIds: o.sourceIds ?? ['ebenih'],
  crossType: o.crossType ?? null,
  growth: { ...o.growth },
  production: { ...o.production },
  firstHarvestMonths: o.firstHarvestMonths ?? 30,
  diseaseTolerance: o.diseaseTolerance ?? [],
  environment: o.environment ?? [],
  seedAvailability: o.seedAvailability ?? 'Ketersediaan perlu dikonfirmasi ke pemilik varietas',
  confidence: o.confidence ?? (sk ? 'terverifikasi' : 'perlu-verifikasi'),
  dataNotes: o.dataNotes ?? 'Identitas dan SK tercantum pada eBenih Ditjen Perkebunan. Karakter produksi tidak dinyatakan dalam sumber tersebut.',
  strengths: o.strengths ?? [],
  limitations: o.limitations ?? [],
  sim: { ...DEFAULT_SIM, ...(o.sim ?? {}) },
});

const BSM = 'PT Bina Sawit Makmur (Sampoerna Agro)';
const PPKS = 'Pusat Penelitian Kelapa Sawit (PPKS)';
const SAIN = 'PT Sarana Inti Pratama (SAIN)';
const ASD = 'PT ASD-Bakrie Oil Palm Seed Indonesia';
const LONSUM = 'PT PP London Sumatra Indonesia Tbk';
const TUNGGAL = 'PT Tunggal Yunus Estate';
const SOCFIN = 'PT Socfin Indonesia';
const AAL = 'PT Gunung Sejahtera Ibu Pertiwi – Astra Agro Lestari';

export const VARIETIES: Variety[] = [
  // ===== PPKS: data produksi terdokumentasi dalam buku Kementan (2020) =====
  mk('ppks540', 'DxP PPKS 540', PPKS, '371/Kpts/SR.120/7/2007', 2007, '2007-07-05', {
    sourceIds: ['ebenih', 'ppks-pvt', 'ppks-buku', 'ditjenbun-psr', 'rpn'],
    crossType: 'Dura Deli (PA 131 D self / TI 221 D x GB 30 D) × Pisifera keturunan SP 540 T',
    growth: { heightAt7YearsM: 3.98, heightGrowthCmPerYear: 72, frondLengthM: 5.5, habit: 'quick starter' },
    production: { bunchesPerPalmPerYear: 14, bunchWeightKg: 15.4, tbsTonPerHaPerYear: 35, oilRecoveryPct: 27.4, cpoTonPerHaPerYear: 9.6 },
    firstHarvestMonths: 30,
    diseaseTolerance: ['Moderat tahan Ganoderma (menurut PPKS)'],
    environment: ['Dataran sampai bergelombang', 'Daya adaptasi luas', 'Ketinggian sampai ~300 mdpl untuk grup SP540'],
    seedAvailability: 'Kecambah komersial PPKS / mitra (RPN)',
    strengths: ['Quick starter', 'Mesokarp tinggi 88–90%', 'Adaptasi luas'],
    limitations: ['Produksi aktual sangat bergantung lingkungan dan pengelolaan'],
    sim: { yieldFactor: 1.0, earlyYieldFactor: 1.12, diseaseResistance: 0.65, seedlingCost: 21000 },
  }),
  mk('ppks718', 'DxP PPKS 718', PPKS, '372/Kpts/SR.120/7/2007', 2007, '2007-07-05', {
    sourceIds: ['ebenih', 'ppks-pvt', 'ppks-buku', 'gapki-718', 'ditjenbun-psr'],
    crossType: 'Dura DA 115 D self × Pisifera keturunan Yangambi (LM 718 T self)',
    growth: { heightAt7YearsM: 3.98, heightGrowthCmPerYear: 75, frondLengthM: 5.5 },
    production: { bunchesPerPalmPerYear: 9.3, bunchWeightKg: 22.8, tbsTonPerHaPerYear: 32, oilRecoveryPct: 25.2, cpoTonPerHaPerYear: 8.1 },
    firstHarvestMonths: 30,
    environment: ['Turunan Yangambi', 'Bobot tandan besar', 'Adaptasi baik pada lahan marjinal'],
    seedAvailability: 'Kecambah komersial PPKS',
    strengths: ['Big bunch (+~10% bobot tandan)', 'Cocok untuk tujuan tonase TBS'],
    limitations: ['Jumlah tandan per pohon lebih rendah'],
    sim: { yieldFactor: 0.97, seedlingCost: 21500 },
  }),
  mk('ppks239', 'DxP PPKS 239', PPKS, '1883/Kpts/SR.120/5/2010', 2010, '2010-05-17', {
    sourceIds: ['ebenih', 'ppks-pvt', 'ppks-buku', 'ditjenbun-psr'],
    crossType: 'Dura (DA 128 D × LM 270 D) × Pisifera LM 239 T self',
    growth: { heightGrowthCmPerYear: 62.5, frondLengthM: 6.5 },
    production: { bunchesPerPalmPerYear: 15, bunchWeightKg: 17, tbsTonPerHaPerYear: 38, oilRecoveryPct: 26, cpoTonPerHaPerYear: 8.4 },
    firstHarvestMonths: 28,
    environment: ['Daya adaptasi luas', 'Responsif pada lahan marjinal'],
    seedAvailability: 'Kecambah komersial PPKS',
    strengths: ['High CPO + high PKO', 'Tandan banyak dan produksi awal baik'],
    limitations: ['Memerlukan populasi ~130–136 pohon/ha sesuai rekomendasi sumber'],
    sim: { yieldFactor: 1.04, earlyYieldFactor: 1.15, seedlingCost: 22500 },
  }),
  mk('ppks540ng', 'DxP 540 NG', PPKS, '641/Kpts/KB.010/10/2017', 2017, '2017-10-11', {
    sourceIds: ['ebenih', 'ditjenbun-psr', 'rpn', 'ppks-buku'],
    crossType: 'Dura Deli (Dolok Sinumbah, Tinjuan, Gunung Bayu, Marihat) × Pisifera SP 540 T',
    growth: { heightGrowthCmPerYear: 72, frondLengthM: 5.5 },
    production: { bunchesPerPalmPerYear: 14, bunchWeightKg: 15.4, tbsTonPerHaPerYear: 35, oilRecoveryPct: 27.4, cpoTonPerHaPerYear: 9.6 },
    firstHarvestMonths: 28,
    diseaseTolerance: ['Moderat tahan Ganoderma (NG = New Generation for Ganoderma)'],
    environment: ['Adaptasi sangat baik pada lahan marjinal', 'Kepadatan 136–143 pohon/ha'],
    seedAvailability: 'Kecambah komersial PPKS',
    strengths: ['Toleransi Ganoderma', 'Rendemen tinggi', 'Adaptasi marjinal'],
    limitations: ['Harga bibit umumnya lebih tinggi'],
    sim: { yieldFactor: 1.02, diseaseResistance: 0.75, seedlingCost: 26000 },
  }),
  mk('yangambi', 'DxP Yangambi', PPKS, '317/Kpts.Tp.240/4/1985', 1985, '1985-04-25', {
    sourceIds: ['ebenih', 'ppks-pvt', 'ppks-buku', 'ditjenbun-psr', 'rpn'],
    crossType: 'Deli Dura × Pisifera keturunan L 239 T dan L 718 T',
    growth: { heightAt7YearsM: 4.2, heightGrowthCmPerYear: 70 },
    production: { bunchesPerPalmPerYear: 13, bunchWeightKg: 16, tbsTonPerHaPerYear: 28, oilRecoveryPct: 24, cpoTonPerHaPerYear: 7 },
    firstHarvestMonths: 30,
    environment: ['Ketinggian < 400 mdpl', 'Curah hujan 1.500–3.000 mm/tahun', 'Kepadatan ~130 pohon/ha'],
    seedAvailability: 'Kecambah dari produsen berlisensi',
    strengths: ['Bobot tandan besar', 'Sumber genetik pisifera yang luas dipakai'],
    limitations: ['Yangambi juga merupakan nama populasi/sumber genetik; entri ini adalah varietas DxP yang dilepas'],
    sim: { yieldFactor: 0.9 },
  }),
  mk('lame', 'DxP La Me', PPKS, '316/Kpts/Tp.240/4/1985', 1985, '1985-04-25', {
    sourceIds: ['ebenih', 'ppks-pvt', 'ditjenbun-psr'],
    crossType: 'Populasi La Me ↔ Deli Dura',
    firstHarvestMonths: 30,
    environment: ['Sumber genetik asal Afrika (La Me)', 'Daya adaptasi tergantung lokasi'],
    strengths: ['Keragaman genetik La Me'],
    limitations: ['Data produksi spesifik tidak tersedia pada sumber yang diakses'],
    confidence: 'terverifikasi',
    sim: { yieldFactor: 0.82, seedlingCost: 18000 },
  }),
  mk('avros', 'DP Avros', PPKS, '315/Kpts/Tp.240/4/1985', 1985, '1985-04-25', {
    sourceIds: ['ebenih', 'ppks-pvt', 'ppks-buku', 'ditjenbun-psr'],
    materialType: 'DP',
    crossType: 'Deli Dura × Avros Pisifera',
    firstHarvestMonths: 30,
    environment: ['Grup SP540', 'Daya adaptasi luas'],
    strengths: ['Quick starter', 'Mesokarp relatif tinggi'],
    limitations: ['Data produksi spesifik terbatas pada sumber'],
    sim: { yieldFactor: 0.88, earlyYieldFactor: 1.1 },
  }),
  mk('marihat', 'DxP Marihat', PPKS, '314/Kpts/Tp.240/4/1985', 1985, '1985-04-25', {
    sourceIds: ['ebenih', 'ppks-pvt', 'ditjenbun-psr'],
    firstHarvestMonths: 30,
    strengths: ['Populasi Marihat sebagai tetua'],
    sim: { yieldFactor: 0.86 },
  }),
  mk('dolok', 'DxP Dolok Sinumbah', PPKS, '312/Kpts/TP.240/4/1985', 1985, '1985-04-25', {
    sourceIds: ['ebenih', 'ditjenbun-psr'],
    firstHarvestMonths: 30,
    strengths: ['Tetua Deli dari Dolok Sinumbah'],
    sim: { yieldFactor: 0.85 },
  }),
  mk('bahjambi', 'DxP Bah Jambi', PPKS, '313/Kpts/Tp.240/4/1985', 1985, '1985-04-25', {
    sourceIds: ['ebenih', 'ppks-pvt', 'ditjenbun-psr'],
    firstHarvestMonths: 30,
    strengths: ['Sertifikat PVT 225/PVHP/2009'],
    sim: { yieldFactor: 0.86 },
  }),
  mk('sp540dp', 'DxP SP 540 (DP)', PPKS, '585/Kpts/TP.240/8/1984', 1984, '1984-08-11', {
    sourceIds: ['ebenih', 'ditjenbun-psr'],
    crossType: 'Deli Dura × Pisifera keturunan Tenera P 540',
    growth: { heightGrowthCmPerYear: 62, frondLengthM: 5.5 },
    production: { bunchWeightKg: 16 },
    firstHarvestMonths: 33,
    environment: ['Ketinggian sampai 300 mdpl', 'Curah hujan merata', 'Penyinaran minimal 6 jam/hari'],
    sim: { yieldFactor: 0.83 },
  }),
  mk('sp1', 'DxP Sungai Pancur 1', PPKS, '584/Kpts/TP.240/8/1984', 1984, '1984-08-11', {
    sourceIds: ['ebenih', 'ppks-pvt', 'ditjenbun-psr'],
    firstHarvestMonths: 30,
    strengths: ['Dumpy palm menurut literatur'],
    sim: { yieldFactor: 0.82, heightFactor: 0.8 },
  }),
  mk('langkat', 'DxP Langkat', PPKS, '136/Kpts/TP.240/2/2003', 2003, '2003-02-20', {
    sourceIds: ['ppks-buku', 'ditjenbun-psr', 'rpn'],
    crossType: 'Pisifera rekombinan SP540 × Yangambi × Marihat × Dura Deli terbaik',
    growth: { heightGrowthCmPerYear: 75, frondLengthM: 5.3, habit: 'pelepah pendek (compact)' },
    production: { bunchesPerPalmPerYear: 12.5, bunchWeightKg: 19, tbsTonPerHaPerYear: 30, oilRecoveryPct: 26.3, cpoTonPerHaPerYear: 8.3 },
    firstHarvestMonths: 24,
    environment: ['Cocok pada areal bergelombang dan berbukit'],
    strengths: ['Pelepah pendek', 'Mulai berbuah ~22 bulan'],
    sim: { yieldFactor: 0.94, earlyYieldFactor: 1.18, heightFactor: 0.85 },
  }),
  mk('simalungun', 'DxP Simalungun', PPKS, null, null, undefined, {
    sourceIds: ['ppks-pvt', 'ditjenbun-psr', 'ppks-buku'],
    firstHarvestMonths: 30,
    dataNotes: 'Varietas tercantum pada daftar PPKS/Ditjenbun dan memiliki PVT 230/PVHP/2009. Nomor SK pelepasan belum ditemukan pada sumber yang diakses; status perlu diverifikasi melalui eBenih.',
    strengths: ['Bagian dari grup SP540'],
    sim: { yieldFactor: 0.9 },
  }),

  // ===== Bina Sawit Makmur / Sampoerna Agro =====
  ...[1, 2, 3, 4, 5].map((n) => mk(`sriwijaya${n}`, `DxP Sriwijaya ${n}`, BSM,
    `${434 + n}/Kpts/LB.320/7/2004`, 2004, '2004-07-21', {
      sourceIds: ['ebenih', 'ppbtpi', 'ditjenbun-psr'],
      firstHarvestMonths: 30,
      environment: ['Sumatera bagian selatan', 'Lahan mineral'],
      strengths: ['Varietas komersial dengan PVT (2008)'],
      sim: { yieldFactor: 0.88 + n * 0.012, seedlingCost: 20000 },
    })),
  mk('sriwijaya6', 'DxP Sriwijaya 6', BSM, '135/Kpts/SR.120/2/2007', 2007, '2007-02-20', {
    sourceIds: ['ebenih', 'ppbtpi'],
    sim: { yieldFactor: 0.95, seedlingCost: 20000 },
  }),
  mk('sriwijayavir', 'DxP Sriwijaya VIR', BSM, null, null, undefined, {
    sourceIds: ['ditjenbun-2025'],
    confidence: 'perlu-verifikasi',
    dataNotes: 'Disetujui dilepas pada sidang TPV Semester I 2025 (17 Mei 2025). Ciri: 100% virescens, buah hijau saat mentah dan oranye saat matang. SK final belum tercantum pada eBenih saat data diakses.',
    firstHarvestMonths: 30,
    strengths: ['Kematangan buah mudah dikenali secara visual', 'Beta karoten lebih tinggi'],
    sim: { yieldFactor: 0.95, seedlingCost: 25000 },
  }),

  // ===== SAIN / Sarana Inti Pratama =====
  ...[1, 2].map((n) => mk(`sain${n}`, `DxP SAIN ${n}`, SAIN,
    `400${n}/Kpts/SR.120/9/2011`, 2011, '2011-09-23', {
      sourceIds: ['ebenih', 'ppbtpi', 'ditjenbun-psr'],
      sim: { yieldFactor: 0.9 + n * 0.01 },
    })),
  ...[3, 4].map((n) => mk(`sain${n}`, `DP SAIN ${n}`, SAIN,
    `400${n}/Kpts/SR.120/9/2011`, 2011, '2011-09-23', {
      sourceIds: ['ebenih', 'ppbtpi'], materialType: 'DP',
      sim: { yieldFactor: 0.87 + n * 0.01 },
    })),

  // ===== Topaz / Tunggal Yunus Estate =====
  ...([
    ['topaz1', 'DxP Topaz 1 Nigeria', '59/KPTS/SR.120/1/2004', 'Nigeria'],
    ['topaz2', 'DxP Topaz 2 Ghana', '58/KPTS/SR.120/1/2004', 'Ghana'],
    ['topaz3', 'DxP Topaz 3 Ekona', '57/KPTS/SR.120/1/2004', 'Ekona'],
    ['topaz4', 'DxP Topaz 4 Yangambi', '60/KPTS/SR.120/1/2004', 'Yangambi'],
  ] as const).map(([id, name, sk, origin]) => mk(id, name, TUNGGAL, sk, 2004, '2004-01-16', {
    sourceIds: ['ebenih', 'ditjenbun-psr'],
    crossType: `Populasi ${origin}`,
    environment: [`Asal populasi ${origin}`],
    sim: { yieldFactor: 0.86 },
  })),
  mk('aattopazgt', 'DxP AA Topaz GT (Topaz Gano Toleran)', TUNGGAL, '45/Kpts/KB.020/2/2019', 2019, '2019-02-01', {
    sourceIds: ['ebenih', 'ditjenbun-psr'],
    diseaseTolerance: ['Toleran Ganoderma (menurut nama/status pelepasan)'],
    strengths: ['Toleransi Ganoderma'],
    sim: { yieldFactor: 0.9, diseaseResistance: 0.7 },
  }),

  // ===== Produsen lain dengan SK eBenih =====
  mk('icalix', 'DxP iCalix', 'PT Aneka Sawit Lestari (Minamas Research Center)', '46/Kpts/KB.020/2/2019', 2019, '2019-02-01', {
    sourceIds: ['ebenih', 'ditjenbun-psr', 'ppbtpi'],
    sim: { yieldFactor: 0.94, seedlingCost: 23500 },
  }),
  mk('tania', 'DxP Tania Selatan', 'PT Tania Selatan (Wilmar)', '245-247/Kpts/SR.120/6/2005', 2005, '2005-06-01', {
    sourceIds: ['ebenih', 'ppbtpi'],
    sim: { yieldFactor: 0.88 },
  }),
  mk('aarski1', 'DxP AARI SK 1', 'PT Applied Agricultural Resources Indonesia', '154/Kpts/KB.010/2/2018', 2018, '2018-02-26', {
    sim: { yieldFactor: 0.92 },
  }),
  mk('eka1', 'DxP Eka 1', 'PT Smart Tbk', '640/Kpts/KB.010/10/2017', 2017, '2017-10-11', { sim: { yieldFactor: 0.92 } }),
  mk('eka2', 'DxP Eka 2', 'PT Smart Tbk', '639/Kpts/KB.010/10/2017', 2017, '2017-10-11', { sim: { yieldFactor: 0.92 } }),
  mk('damimasmtg', 'DxP Dami Mas MTG', 'PT Dami Mas Sejahtera', '78/Kpts/KB.020/1/2016', 2016, '2016-01-26', {
    sourceIds: ['ebenih', 'ditjenbun-psr'],
    diseaseTolerance: ['MTG = Moderat Tahan Ganoderma (sesuai nama varietas)'],
    sim: { yieldFactor: 0.9, diseaseResistance: 0.68 },
  }),
  mk('blias7', 'DxP Bah Lias 7 LGI', LONSUM, '73/Kpts/KB.020/1/2016', 2016, '2016-01-26', { sim: { yieldFactor: 0.9 } }),
  mk('blias6', 'DxP Bah Lias 6 LGI', LONSUM, '80/Kpts/KB.020/1/2016', 2016, '2016-01-26', { sim: { yieldFactor: 0.9 } }),
  mk('blias5', 'DxP Bah Lias 5 LGI', LONSUM, '79/Kpts/KB.020/1/2016', 2016, '2016-01-26', { sim: { yieldFactor: 0.9 } }),
  mk('socfindogano', 'DxP Socfindo Moderat Tahan Gano', SOCFIN, '4569/Kpts/SR.120/8/2013', 2013, '2013-08-12', {
    sourceIds: ['ebenih', 'ditjenbun-psr'],
    diseaseTolerance: ['Moderat tahan Ganoderma'],
    sim: { yieldFactor: 0.9, diseaseResistance: 0.7 },
  }),
  mk('seus', "DxP SEU'S Supreme", 'PT Sasaran Ehsan Mekarsari', '578/Kpts/SR.120/2/2012', 2012, '2012-02-20', { sim: { yieldFactor: 0.88 } }),
  mk('themba', 'DxP Themba', ASD, '449/Kpts/KB.120/7/2015', 2015, '2015-07-06', {
    sourceIds: ['ebenih', 'ditjenbun-psr'], sim: { yieldFactor: 0.92 },
  }),
  mk('spring', 'DxP Spring', ASD, '450/Kpts/KB.120/7/2015', 2015, '2015-07-06', {
    sourceIds: ['ebenih', 'ditjenbun-psr'], sim: { yieldFactor: 0.92 },
  }),
  mk('cr_ovane', 'DxP CR Ovane', ASD, '75/Kpts/KB.020/1/2016', 2016, '2016-01-26', { sim: { yieldFactor: 0.9 } }),
  mk('cr_suprime', 'DxP CR Supreme', ASD, '76/Kpts/KB.020/1/2016', 2016, '2016-01-26', { sim: { yieldFactor: 0.9 } }),
  mk('themba_mrg', 'DxP Themba MR Gano', ASD, null, null, undefined, {
    sourceIds: ['ditjenbun-2022' as string, 'ditjenbun-psr', 'ebenih'],
    confidence: 'perlu-verifikasi',
    diseaseTolerance: ['MR Gano = moderately resistant Ganoderma'],
    dataNotes: 'Disetujui dilepas pada sidang TPV Semester I 2022. Nomor SK belum tercantum pada sumber eBenih saat diakses.',
    sim: { yieldFactor: 0.94, diseaseResistance: 0.72 },
  }),
  mk('spring_mrg', 'DxP Spring MR Gano', ASD, null, null, undefined, {
    sourceIds: ['ditjenbun-psr'],
    confidence: 'perlu-verifikasi',
    diseaseTolerance: ['MR Gano'],
    dataNotes: 'Disetujui dilepas pada sidang TPV Semester I 2022; SK perlu diverifikasi.',
    sim: { yieldFactor: 0.94, diseaseResistance: 0.72 },
  }),
  mk('tanza_mrg', 'DxP Tanza MR Gano', ASD, '86/Kpts/KB.010/12/2024', 2024, '2024-12-16', {
    sourceIds: ['ebenih'],
    diseaseTolerance: ['MR Gano'],
    strengths: ['Toleransi Ganoderma', 'Pelepasan terbaru'],
    sim: { yieldFactor: 0.98, diseaseResistance: 0.75, seedlingCost: 28000 },
  }),
  mk('compact_mrg', 'DxP Compact MR Gano', ASD, '89/Kpts/KB.010/12/2024', 2024, '2024-12-16', {
    sourceIds: ['ebenih'],
    diseaseTolerance: ['MR Gano', 'Tipe kompak / pelepah pendek'],
    sim: { yieldFactor: 0.96, diseaseResistance: 0.75, heightFactor: 0.8, seedlingCost: 28500 },
  }),
  mk('felda_ml161', 'DxP Felda ML161', 'PT Felda Malaysia', '97/Kpts/KB.010/2/2017', 2017, '2017-02-14', {
    sourceIds: ['ebenih'],
    dataNotes: 'Terdaftar pada eBenih Kementan dengan pemilik PT Felda Malaysia. Ketersediaan benih di Indonesia perlu dikonfirmasi.',
    sim: { yieldFactor: 0.88 },
  }),
  mk('fr1', 'DxP FR 1', 'PT Panca Surya Garden', '598/Kpts/KB.020/8/2018', 2018, '2018-08-14', { sim: { yieldFactor: 0.88 } }),
  mk('fr2', 'DxP FR 2', 'PT Panca Surya Garden', '599/Kpts/KB.020/8/2018', 2018, '2018-08-14', { sim: { yieldFactor: 0.88 } }),
  mk('aal_lestari', 'DxP AAL LESTARI', AAL, '13/Kpts/KB.020/01/2021', 2020, '2020-10-27', {
    sourceIds: ['ebenih', 'ditjenbun-2025'],
    diseaseTolerance: ['Moderat resisten Ganoderma'],
    sim: { yieldFactor: 0.95, diseaseResistance: 0.72, seedlingCost: 27000 },
  }),
  mk('aal_sejahtera', 'DxP AAL SEJAHTERA', AAL, '16/Kpts/KB.020/01/2021', 2020, '2020-10-27', {
    sourceIds: ['ebenih', 'ditjenbun-2025'],
    diseaseTolerance: ['Moderat resisten Ganoderma'],
    sim: { yieldFactor: 0.96, diseaseResistance: 0.72, seedlingCost: 27000 },
  }),
  mk('aal_nirmala', 'DxP AAL NIRMALA', AAL, '15/Kpts/KB.020/02/2021', 2020, '2020-10-27', {
    sourceIds: ['ebenih', 'ditjenbun-2025'],
    diseaseTolerance: ['Moderat resisten Ganoderma'],
    sim: { yieldFactor: 0.95, diseaseResistance: 0.72, seedlingCost: 27000 },
  }),
  mk('aal_permata', 'DxP AAL Permata', AAL, null, null, undefined, {
    sourceIds: ['ditjenbun-2026'], confidence: 'perlu-verifikasi',
    dataNotes: 'Disetujui dilepas pada Sidang TPV Semester II 2026 (12–13 November 2026); SK final belum diterbitkan pada saat data diakses.',
    sim: { yieldFactor: 0.98, seedlingCost: 30000 },
  }),
  mk('aal_pertiwi', 'DxP AAL Pertiwi', AAL, null, null, undefined, {
    sourceIds: ['ditjenbun-2026'], confidence: 'perlu-verifikasi',
    dataNotes: 'Disetujui dilepas pada Sidang TPV Semester II 2026; SK final belum diterbitkan pada saat data diakses.',
    sim: { yieldFactor: 0.98, seedlingCost: 30000 },
  }),

  // ===== Klon PPKS/RPN (BUKAN benih DxP) =====
  mk('nusaklon1', 'Klon Nusaklon 1', `${PPKS}, PT Riset Perkebunan Nusantara`, '47/Kpts./KB.010/E/06/2025', 2025, '2025-06-12', {
    sourceIds: ['ebenih'], materialType: 'klon',
    dataNotes: 'Ini adalah KLON (bahan tanam vegetatif), bukan varietas benih DxP. Populasi dan pengelolaan berbeda dari kebun DxP.',
    strengths: ['Seragam secara genetik', 'Pelepasan resmi 2025'],
    limitations: ['Tidak dapat diperlakukan sebagai benih DxP'],
    sim: { yieldFactor: 1.05, earlyYieldFactor: 1.1, seedlingCost: 42000 },
  }),
  mk('nusaklon2', 'Klon Nusaklon 2', `${PPKS}, PT Riset Perkebunan Nusantara`, '48/Kpts./KB.010/E/06/2025', 2025, '2025-06-12', {
    sourceIds: ['ebenih'], materialType: 'klon',
    dataNotes: 'Ini adalah KLON, bukan varietas benih DxP.',
    strengths: ['Seragam secara genetik'],
    limitations: ['Tidak dapat diperlakukan sebagai benih DxP'],
    sim: { yieldFactor: 1.05, earlyYieldFactor: 1.1, seedlingCost: 42000 },
  }),

  // ===== Socfin: Lame, Yangambi, MT Gano (eBenih mencantumkan dalam satu entri) =====
  mk('socfin_lame', 'Lame (Socfin)', SOCFIN, null, 2020, '2020-09-14', {
    sourceIds: ['ebenih'], materialType: 'sumber-genetik', confidence: 'perlu-verifikasi',
    dataNotes: 'eBenih mencantumkan "Lame, Yangambi, MT Gano" dalam satu entri milik PT Socfin Indonesia tanggal 14 September 2020 tanpa nomor SK per varietas. Identitas populasi Lame dapat diverifikasi, tetapi status pelepasan per entri perlu dicek. Jangan disamakan dengan DxP La Me PPKS.',
    sim: { yieldFactor: 0.85 },
  }),
  mk('socfin_yangambi', 'Yangambi (Socfin)', SOCFIN, null, 2020, '2020-09-14', {
    sourceIds: ['ebenih'], materialType: 'sumber-genetik', confidence: 'perlu-verifikasi',
    dataNotes: 'eBenih mencantumkan "Lame, Yangambi, MT Gano" dalam satu entri milik PT Socfin Indonesia tanpa nomor SK. Yangambi adalah nama populasi/sumber genetik; jangan disamakan dengan varietas DxP Yangambi PPKS.',
    sim: { yieldFactor: 0.85 },
  }),
  mk('mt_gano', 'MT Gano', SOCFIN, null, 2020, '2020-09-14', {
    sourceIds: ['ebenih'], confidence: 'perlu-verifikasi',
    dataNotes: 'eBenih mencantumkan "Lame, Yangambi, MT Gano" milik PT Socfin Indonesia (2020-09-14) tanpa nomor SK. Status resmi per varietas perlu diverifikasi. MT = Moderat Tahan (Ganoderma) menurut konvensi penamaan produsen.',
    strengths: ['Dikenal sebagai bahan tanam tahan Ganoderma dari Socfin'],
    sim: { yieldFactor: 0.9, diseaseResistance: 0.68 },
  }),
  mk('musimmas_gs1', 'DxP Musim Mas GS1', 'PT Musim Mas', null, null, undefined, {
    sourceIds: ['ditjenbun-2023'], confidence: 'perlu-verifikasi',
    dataNotes: 'Disetujui dilepas pada Sidang TPV Semester II 2023 (6 November 2023). SK menunggu penyempurnaan dokumen; nomor SK perlu diverifikasi.',
    sim: { yieldFactor: 0.93 },
  }),
  mk('musimmas_gs2', 'DxP Musim Mas GS2', 'PT Musim Mas', null, null, undefined, {
    sourceIds: ['ditjenbun-2023'], confidence: 'perlu-verifikasi',
    dataNotes: 'Disetujui dilepas pada Sidang TPV Semester II 2023; SK perlu diverifikasi.',
    sim: { yieldFactor: 0.93 },
  }),
  mk('musimmas_gs3', 'DxP Musim Mas GS3', 'PT Musim Mas', null, null, undefined, {
    sourceIds: ['ditjenbun-2023'], confidence: 'perlu-verifikasi',
    dataNotes: 'Disetujui dilepas pada Sidang TPV Semester II 2023; SK perlu diverifikasi.',
    sim: { yieldFactor: 0.93 },
  }),
  mk('musimmas_gs4', 'DxP Musim Mas GS4', 'PT Musim Mas', null, null, undefined, {
    sourceIds: ['ditjenbun-2023'], confidence: 'perlu-verifikasi',
    dataNotes: 'Disetujui dilepas pada Sidang TPV Semester II 2023; SK perlu diverifikasi.',
    sim: { yieldFactor: 0.93 },
  }),
];

/** Varietas tambahan dari pengguna (sumber resmi) disimpan lokal di localStorage. */
const CUSTOM_KEY = 'palm-estate:custom-varieties';
const customVarieties = new Map<string, Variety>();
if (typeof window !== 'undefined') {
  try {
    const raw = window.localStorage.getItem(CUSTOM_KEY);
    if (raw) for (const v of JSON.parse(raw) as Variety[]) customVarieties.set(v.id, v);
  } catch { /* abaikan data rusak */ }
}

export function registerVariety(v: Variety): void {
  customVarieties.set(v.id, v);
  if (typeof window !== 'undefined') {
    try { window.localStorage.setItem(CUSTOM_KEY, JSON.stringify([...customVarieties.values()])); } catch { /* kuota penuh */ }
  }
}

export const allVarieties = () => [...VARIETIES, ...customVarieties.values()];
export const customVarietyList = () => [...customVarieties.values()];

export const varietyById = (id: string) => VARIETIES.find((v) => v.id === id) ?? customVarieties.get(id) ?? VARIETIES[0];

export const verifiedCount = () => allVarieties().filter((v) => v.confidence === 'terverifikasi').length;
