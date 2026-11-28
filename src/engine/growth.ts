import type { Health, PlantStage, SoilType, Variety } from '../types';
import { clamp } from './utils';

/** Tahap fenologis berdasarkan umur (bulan) dan awal panen varietas. */
export function stageForAge(ageMonths: number, firstHarvestMonths: number): PlantStage {
  if (ageMonths < 0) return 'kecambah';
  if (ageMonths < firstHarvestMonths) return 'tbm';
  if (ageMonths < firstHarvestMonths + 30) return 'tm_awal';
  if (ageMonths < 144) return 'tm_produktif';
  if (ageMonths < 216) return 'tm_matang';
  if (ageMonths < 300) return 'tm_tua';
  return 'replanting';
}

export const stageLabel: Record<PlantStage, string> = {
  kecambah: 'Kecambah', bibit: 'Bibit', tbm: 'Tanaman Belum Menghasilkan',
  tm_awal: 'TM Awal', tm_produktif: 'TM Produktif', tm_matang: 'TM Matang',
  tm_tua: 'TM Tua', replanting: 'Siap Replanting',
};

/** Tinggi tanaman (m) – kurva pertumbuhan sedimenter dengan penurunan kecepatan pada umur tua. */
export function palmHeight(ageMonths: number, variety: Variety, healthScore = 1): number {
  if (ageMonths <= 0) return 0.15;
  const years = ageMonths / 12;
  const rate = (variety.growth.heightGrowthCmPerYear ?? 68) / 100 * variety.sim.heightFactor;
  const asymptote = 15 * (variety.sim.heightFactor || 1);
  const raw = rate * years * Math.exp(-years / 34) * 1.35;
  return Math.round(Math.min(asymptote, raw * (0.55 + healthScore * 0.45)) * 100) / 100;
}

/**
 * Faktor produksi relatif menurut umur. Kurva berbeda per varietas karena
 * firstHarvestMonths, earlyYieldFactor, dan potensi genetik masing-masing berbeda.
 */
export function ageYieldFactor(ageMonths: number, variety: Variety): number {
  const start = variety.firstHarvestMonths;
  if (ageMonths < start) return 0;
  const rampEnd = Math.max(start + 24, 78);
  const ramp = clamp((ageMonths - start) / (rampEnd - start), 0, 1);
  const build = Math.pow(ramp, 0.7) * variety.sim.earlyYieldFactor;
  const mature = ageMonths < 180 ? 1 : Math.exp(-(ageMonths - 180) * 0.0038);
  const oldDecline = ageMonths > 240 ? Math.exp(-(ageMonths - 240) * 0.006) : 1;
  return clamp(build * mature * oldDecline, 0, 1.2);
}

/** Faktor lingkungan berdasarkan sifat tanah (indeks, bukan angka panen aktual). */
export function soilYieldFactor(soil: SoilType): number {
  const nutrient = (soil.nutrients.N + soil.nutrients.P + soil.nutrients.K + soil.nutrients.Mg) / 4;
  return clamp(
    0.55 + soil.productivityPotential * 0.25 + soil.fertility * 0.1 + nutrient * 0.1
      - soil.floodingRisk * 0.12 - soil.erosionRisk * 0.06,
    0.25, 1.15,
  );
}

/** Distribusi panen dalam tahun (musim puncak dan musim rendah). */
export function seasonalIndex(monthOfYear: number, dryMonths: number): number {
  // monthOfYear: 0 = Januari
  const peak = Math.cos(((monthOfYear - 9) / 12) * Math.PI * 2) * 0.12; // puncak menjelang akhir tahun
  const dryPenalty = dryMonths >= 2 && monthOfYear >= 1 && monthOfYear <= 3 ? -0.1 : 0;
  return clamp(1 + peak + dryPenalty, 0.7, 1.25);
}

export interface YieldFactors {
  ageMonths: number;
  variety: Variety;
  soil: SoilType;
  healthScore: number;
  stress: number;
  nutrientStatus: number; // 0-1
  waterFactor: number; // 0-1
  harvestEfficiency: number; // 0-1
  productivityFactor: number; // pengaturan global
  lossRate: number;
  palmsPerHa: number;
}

export interface YieldResult {
  annualPotentialKgPerPalm: number;
  monthlyKgPerPalm: number;
  monthlyKgPerHa: number;
  bunches: number;
  avgBunchWeightKg: number;
  lossesKg: number;
  stage: PlantStage;
}

/**
 * Produksi TBS bulanan per pohon. Sumber potensi genetik varietas (publikasi resmi)
 * dimodifikasi oleh umur, tanah, kesehatan, air, hara, cuaca, dan efisiensi panen.
 */
export function estimateYield(f: YieldFactors, monthOfYear: number, dryMonths: number): YieldResult {
  const stage = stageForAge(f.ageMonths, f.variety.firstHarvestMonths);
  const potentialTbs = f.variety.production.tbsTonPerHaPerYear ?? 25;
  const basePerPalm = (potentialTbs * 1000) / Math.max(1, f.palmsPerHa);
  const factors =
    f.variety.sim.yieldFactor *
    ageYieldFactor(f.ageMonths, f.variety) *
    soilYieldFactor(f.soil) *
    clamp(f.healthScore, 0, 1) *
    clamp(1 - f.stress * 0.5, 0.2, 1) *
    clamp(0.65 + f.nutrientStatus * 0.35, 0.4, 1) *
    clamp(0.55 + f.waterFactor * 0.45, 0.3, 1.05) *
    f.productivityFactor *
    f.harvestEfficiency;
  const annualPerPalm = basePerPalm * factors;
  const monthly = annualPerPalm / 12 * seasonalIndex(monthOfYear, dryMonths);
  const avgBunchKg = f.variety.production.bunchWeightKg ?? 18;
  const bunches = avgBunchKg > 0 ? monthly / avgBunchKg : 0;
  return {
    annualPotentialKgPerPalm: annualPerPalm,
    monthlyKgPerPalm: monthly,
    monthlyKgPerHa: monthly * f.palmsPerHa,
    bunches,
    avgBunchWeightKg: avgBunchKg,
    lossesKg: monthly * f.lossRate,
    stage,
  };
}

/** Indeks kesehatan ke status tekstual. */
export function healthStatus(score: number): Health {
  if (score <= 0.05) return 'mati';
  if (score < 0.45) return 'sakit';
  if (score < 0.72) return 'perlu_perhatian';
  return 'sehat';
}

export const healthLabel: Record<Health, string> = {
  sehat: 'Sehat', perlu_perhatian: 'Perlu perhatian', sakit: 'Sakit', mati: 'Mati',
};
