import type { SourceRef } from '../types';

/**
 * Metadata sumber data. Seluruh angka produksi pada varietas yang bersumber dari
 * dokumen resmi/PPKS dicantumkan sebagai "potensi genetik", bukan hasil aktual kebun.
 * Parameter hasil simulasi selain itu diberi label "asumsi simulasi".
 */
export const SOURCES: SourceRef[] = [
  {
    id: 'ebenih',
    name: 'eBenih – Direktorat Jenderal Perkebunan, Kementerian Pertanian',
    url: 'https://ebenih.id/varietasBenihs',
    accessedAt: '2026-11-28',
    supports: ['nama varietas', 'nomor SK pelepasan', 'tanggal pelepasan', 'pemilik varietas'],
    status: 'resmi',
  },
  {
    id: 'ditjenbun-psr',
    name: 'Ditjen Perkebunan – Sumber Benih dan Varietas Unggul (BABE BUN PSR)',
    url: 'https://babebun.ditjenbun.pertanian.go.id/psr/sumber',
    accessedAt: '2026-11-28',
    supports: ['nama varietas', 'karakteristik pertumbuhan', 'potensi produksi', 'umur panen'],
    status: 'resmi',
  },
  {
    id: 'ppks-pvt',
    name: 'PPKS – Sertifikat Perlindungan Varietas Tanaman dan Keputusan Menteri Pertanian',
    url: 'https://iopri.co.id/award/detail/perlindungan-varietas-tanaman-pvt-dan-keputusan-menteri-pertanian',
    accessedAt: '2026-11-28',
    supports: ['nomor PVT', 'nomor SK', '_status hukum varietas'],
    status: 'resmi',
  },
  {
    id: 'ppks-buku',
    name: 'Kementerian Pertanian – Buku Budidaya Kelapa Sawit dan Varietas Kelapa Sawit (BPTP Sulbar, 2020)',
    url: 'https://repository.pertanian.go.id/server/api/core/bitstreams/5314fefe-5bbe-4ad8-8e6a-4934d6d74f8d/content',
    accessedAt: '2026-11-28',
    publishedAt: '2020',
    supports: ['potensi TBS', 'rendemen', 'tandan/pohon', 'berat tandan', 'pertumbuhan meninggi', 'umur panen'],
    status: 'publikasi',
  },
  {
    id: 'rpn',
    name: 'Riset Perkebunan Nusantara – Bahan Tanam Unggul',
    url: 'https://rpn.co.id/bahan-tanam-unggul/',
    accessedAt: '2026-11-28',
    supports: ['karakter varietas', 'SK pelepasan', 'toleransi Ganoderma'],
    status: 'resmi',
  },
  {
    id: 'ppbtpi',
    name: 'PPBTPI – Daftar Produsen Benih Kelapa Sawit',
    url: 'https://www.ppbtpi.or.id/produsen-benih-kelapa-sawit/',
    accessedAt: '2026-11-28',
    supports: ['pemilik varietas', 'ketersediaan benih'],
    status: 'produsen',
  },
  {
    id: 'ditjenbun-2025',
    name: 'Ditjen Perkebunan – Pelepasan enam varietas unggul, 17 Mei 2025',
    url: 'https://ditjenbun.pertanian.go.id/dorong-produktivitas-perkebunan-enam-varietas-unggul-kelapa-sawit-dan-kakao-resmi-dilepas/',
    accessedAt: '2026-11-28',
    publishedAt: '2025-05-17',
    supports: ['pelepasan varietas', 'toleransi Ganoderma'],
    status: 'resmi',
  },
  {
    id: 'ditjenbun-2022',
    name: 'Ditjen Perkebunan – Hasil Sidang Pelepasan Varietas Semester I 2022',
    url: 'https://ditjenbun.pertanian.go.id/dua-belas-varietas-unggul-tanaman-perkebunan-dinyatakan-lulus-pada-sidang-pelepasan-varietas-tanaman-perkebunan-semester-i-tahun-2022/',
    accessedAt: '2026-11-28',
    publishedAt: '2022-08-24',
    supports: ['pelepasan DxP Spring MR Gano', 'pelepasan DxP Themba MR Gano'],
    status: 'resmi',
  },
  {
    id: 'ditjenbun-2023',
    name: 'Ditjen Perkebunan – Pelepasan DxP Musim Mas GS1–GS4, 6 November 2023',
    url: 'https://ditjenbun.pertanian.go.id/kementan-lepas-varietas-baru-demi-tingkatkan-produksi-dan-produktivitas-tanaman-perkebunan/',
    accessedAt: '2026-11-28',
    publishedAt: '2023-11-06',
    supports: ['pelepasan varietas', 'pemilik varietas'],
    status: 'resmi',
  },
  {
    id: 'ditjenbun-2026',
    name: 'Ditjen Perkebunan – Persetujuan DxP AAL Permata dan DxP AAL Pertiwi, 13 November 2026',
    url: 'https://ditjenbun.pertanian.go.id/perkuat-produktivitas-perkebunan-kementan-setujui-pelepasan-lima-varietas-unggul/',
    accessedAt: '2026-11-28',
    publishedAt: '2026-11-13',
    supports: ['pelepasan varietas', 'pemilik varietas'],
    status: 'resmi',
  },
  {
    id: 'gapki-718',
    name: 'GAPKI – DxP PPKS 718: karakteristik dan potensi produksi',
    url: 'https://gapki.id/news/2024/10/04/varietas-dxp-718-ppks-medan-varietas-turunan-yangambi/',
    accessedAt: '2026-11-28',
    publishedAt: '2024-10-04',
    supports: ['potensi TBS', 'rendemen', 'berat tandan', 'SK pelepasan'],
    status: 'publikasi',
  },
  {
    id: 'simulasi',
    name: 'Asumsi simulasi internal (parameter dapat diubah pengguna)',
    url: '',
    accessedAt: '2026-11-28',
    supports: ['harga bibit', 'harga pupuk', 'harga TBS', 'kurva produksi bulanan', 'tingkat kematian', 'biaya tenaga kerja'],
    status: 'asumsi',
  },
];

export const sourceById = (id: string) => SOURCES.find((s) => s.id === id);
