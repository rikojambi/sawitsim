import type { ClimateRegion, SoilType, SuitabilityClass } from '../types';
import { clamp } from './utils';

export interface SuitabilityInput {
  soil: SoilType;
  climate: ClimateRegion;
  rainfallMm?: number;
  dryMonths?: number;
  slopeDeg?: number;
  salinityDsM?: number;
  peatDepthCm?: number;
  drainageQuality?: number; // 0-1 hasil pengelolaan tata air
}

export interface SuitabilityResult {
  klass: SuitabilityClass;
  label: string;
  score: number;
  limitingFactors: string[];
  recommendations: string[];
  warnings: string[];
  plantingAllowed: boolean;
  requiresAcknowledgement: boolean;
  factors: { name: string; score: number; note: string }[];
}

const scoreRain = (mm: number) => {
  if (mm < 1000) return 0.05;
  if (mm < 1500) return 0.35 + (mm - 1000) / 1000;
  if (mm <= 3000) return 0.95;
  if (mm <= 4000) return 0.8;
  return 0.5;
};
const scoreDry = (m: number) => clamp(1 - Math.max(0, m - 2) * 0.16, 0.05, 1);
const scoreTemp = (c: number) => clamp(1 - Math.abs(c - 27) * 0.09, 0.1, 1);
const scoreDrainage = (soil: SoilType, quality?: number) => {
  const base: Record<SoilType['drainage'], number> = {
    'sangat-baik': 0.75, baik: 1, 'agak-terhambat': 0.8, terhambat: 0.45, 'sangat-terhambat': 0.2,
  };
  const managed = quality === undefined ? base[soil.drainage] : clamp(base[soil.drainage] * 0.4 + quality * 0.6, 0, 1);
  return managed;
};
const scoreDepth = (cm: number) => clamp((cm - 40) / 80, 0, 1);
const scorePh = (ph: number) => clamp(1 - Math.abs(ph - 6.2) * 0.28, 0.1, 1);
const scoreOrganic = (pct: number) => (pct < 0.8 ? 0.3 : pct > 60 ? 0.7 : clamp(0.55 + pct * 0.08, 0, 1));
const scoreSlope = (deg: number) => clamp(1 - Math.max(0, deg - 5) * 0.07, 0.1, 1);
const scoreSalinity = (ds: number) => clamp(1 - Math.max(0, ds - 2) * 0.12, 0, 1);

/**
 * Evaluasi kesesuaian lahan S1–N dengan prinsip faktor pembatas.
 * Basis: pedoman penilaian kesesuaian lahan Kementerian Pertanian (klasifikasi S1/S2/S3/N),
 * diimplementasikan sebagai indeks simulasi 0–1. Bukan pengganti analisis tanah lapang.
 */
export function evaluateSuitability(input: SuitabilityInput): SuitabilityResult {
  const { soil, climate } = input;
  const rainfall = input.rainfallMm ?? climate.rainfallMm;
  const dry = input.dryMonths ?? climate.dryMonths;
  const slope = input.slopeDeg ?? (soil.erosionRisk > 0.6 ? 12 : soil.erosionRisk > 0.4 ? 8 : 3);
  const salinity = input.salinityDsM ?? 0.5;
  const peat = input.peatDepthCm ?? (soil.id === 'organosol' ? 200 : 0);
  const drainageQuality = input.drainageQuality;

  const nutrientAvg = (soil.nutrients.N + soil.nutrients.P + soil.nutrients.K + soil.nutrients.Mg + soil.nutrients.B) / 5;
  const factors = [
    { name: 'Curah hujan', score: scoreRain(rainfall), note: `${Math.round(rainfall)} mm/tahun` },
    { name: 'Bulan kering', score: scoreDry(dry), note: `${dry} bulan` },
    { name: 'Temperatur', score: scoreTemp(climate.tempC), note: `${climate.tempC} °C` },
    { name: 'Drainase', score: scoreDrainage(soil, drainageQuality), note: soil.drainage },
    { name: 'Tekstur / struktur', score: clamp(0.5 + soil.waterHolding * 0.3 + soil.fertility * 0.2, 0, 1), note: soil.texture },
    { name: 'Kedalaman tanah', score: scoreDepth(soil.effectiveDepth), note: `${soil.effectiveDepth} cm` },
    { name: 'pH', score: scorePh(soil.ph), note: `${soil.ph.toFixed(1)}` },
    { name: 'C-organik', score: scoreOrganic(soil.organicMatter), note: `${soil.organicMatter}%` },
    { name: 'Ketersediaan hara', score: nutrientAvg, note: `indeks ${nutrientAvg.toFixed(2)}` },
    { name: 'Kemiringan', score: scoreSlope(slope), note: `${slope}°` },
    { name: 'Salinitas', score: scoreSalinity(salinity), note: `${salinity} dS/m` },
    { name: 'Kedalaman gambut', score: peat > 300 ? 0.15 : peat > 100 ? 0.55 : 1, note: peat ? `${peat} cm` : 'tidak ada' },
    { name: 'Potensi genangan', score: clamp(1 - soil.floodingRisk * 0.8, 0.1, 1), note: `risiko ${(soil.floodingRisk * 100).toFixed(0)}%` },
  ];

  const sorted = [...factors].sort((a, b) => a.score - b.score);
  const min = sorted[0].score;
  const avg = factors.reduce((s, f) => s + f.score, 0) / factors.length;
  // Penalti faktor pembatas dipakai sebagai pengali, bukan pengganti rata-rata.
  // Dengan bobot 60%/40% sebelumnya, kelas S1 hampir tidak pernah tercapai
  // karena satu hara mikro selalu menjadi pembatas. Formula ini tetap menghukum
  // faktor terlemah, tetapi lahan baik yang dikelola dengan baik bisa mencapai S1.
  const score = clamp(avg * (0.75 + 0.25 * min), 0, 1);

  let klass: SuitabilityClass;
  if (min < 0.22 || score < 0.34) klass = 'N';
  else if (score >= 0.78 && min >= 0.5) klass = 'S1';
  else if (score >= 0.62 && min >= 0.36) klass = 'S2';
  else if (score >= 0.44) klass = 'S3';
  else klass = 'N';

  const labels: Record<SuitabilityClass, string> = {
    S1: 'Sangat sesuai', S2: 'Cukup sesuai', S3: 'Sesuai marginal', N: 'Tidak sesuai',
  };

  const recommendations = [...soil.improvement];
  if (factors.find((f) => f.name === 'pH')!.score < 0.7) recommendations.push('Pengapuran bertahap berdasarkan analisis tanah dan daun');
  if (factors.find((f) => f.name === 'Ketersediaan hara')!.score < 0.6) recommendations.push('Uji daun dan sesuaikan dosis NPK');
  if (factors.find((f) => f.name === 'Drainase')!.score < 0.6) recommendations.push('Perbaiki tata air/kanal sebelum penanaman');
  if (dry > 4) recommendations.push('Pertimbangkan sistem suplemen air pada musim kemarau');

  const warnings = [...soil.conservationNotes];
  if (klass === 'N') warnings.push('Lahan tidak layak ditanami sawit tanpa perbaikan mendasar; perbaikan dulu atau pilih lahan lain.');
  if (klass === 'S3') warnings.push('Kelas marginal: produktivitas dan risiko kegagalan lebih tinggi. Perlu perhatian khusus.');
  if (soil.id === 'organosol') warnings.push('Gambut: dilarang melakukan pembukaan/pengeringan tanpa tata air dan izin yang sah.');
  if (slope > 15) warnings.push('Kemiringan >15°: risiko erosi tinggi, pertimbangkan konservasi atau lahan lain.');

  return {
    klass,
    label: labels[klass],
    score,
    limitingFactors: sorted.slice(0, 3).map((f) => `${f.name} (${f.note})`),
    recommendations,
    warnings,
    plantingAllowed: klass !== 'N',
    requiresAcknowledgement: klass === 'S3' || soil.id === 'organosol' || klass === 'N',
    factors,
  };
}
