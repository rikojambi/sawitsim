import type { EstateProfile } from '../types';
import { clamp } from './utils';

/**
 * Populasi tanaman mengikuti pola segitiga. Untuk jarak tanam s meter,
 * populasi teoritis ~ 10.000 / (0.866 * s^2). Pada s = 9 m menghasilkan ~142,7
 * pohon/ha, dibulatkan menjadi 143 pohon/ha (angka referensi umum).
 * Luas efektif dikurangi jalan, parit, bangunan, dan area konservasi.
 */
export function theoreticalPopulation(spacingM: number): number {
  const s = Math.max(1, spacingM);
  return 10000 / (0.8660254 * s * s);
}

export interface PopulationResult {
  grossPalmsPerHa: number;
  effectiveAreaHa: number;
  netPalmsPerHa: number;
  totalPalms: number;
  reservePalms: number;
  seedlingsNeeded: number;
  nonPlantingAreaHa: number;
}

export function calculatePopulation(profile: Pick<EstateProfile,
  'areaHa' | 'spacingM' | 'roadPct' | 'drainPct' | 'buildingPct' | 'conservationPct'>): PopulationResult {
  const gross = theoreticalPopulation(profile.spacingM);
  const nonPlantingPct = clamp(
    profile.roadPct + profile.drainPct + profile.buildingPct + profile.conservationPct, 0, 60,
  ) / 100;
  const effectiveArea = profile.areaHa * (1 - nonPlantingPct);
  const netPerHa = Math.round(gross * (1 - nonPlantingPct));
  const total = Math.max(0, Math.round(effectiveArea * gross));
  const reserve = Math.ceil(total * 0.05);
  return {
    grossPalmsPerHa: Math.round(gross),
    effectiveAreaHa: Math.round(effectiveArea * 1000) / 1000,
    netPalmsPerHa: Math.max(0, netPerHa),
    totalPalms: total,
    reservePalms: reserve,
    seedlingsNeeded: total + reserve,
    nonPlantingAreaHa: Math.round(profile.areaHa * nonPlantingPct * 1000) / 1000,
  };
}

/** Perkiraan kebutuhan pupuk tahunan (kg) berdasarkan dosis kg/ha/tahun. */
export function fertilizerNeed(areaHa: number, doseKgPerHa: number, effectiveAreaRatio = 0.9) {
  return areaHa * effectiveAreaRatio * doseKgPerHa;
}

/** Perkiraan tenaga kerja panen (orang/hari) berdasarkan luas dan produktivitas pemanen. */
export function harvestLaborNeed(areaHa: number, palmsPerHa: number, productivityBunchesPerWorkerDay = 45) {
  const bunchesPerDay = palmsPerHa * areaHa * 0.05; // ~5% populasi dipanen per hari (rotasi ±20 hari)
  return Math.max(1, Math.ceil(bunchesPerDay / productivityBunchesPerWorkerDay));
}
