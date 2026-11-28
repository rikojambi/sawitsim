import { describe, expect, it } from 'vitest';
import { AREA_OPTIONS } from '../data/climate';
import { DEFAULT_PROFILE } from '../data/defaults';
import { calculatePopulation, fertilizerNeed, harvestLaborNeed, theoreticalPopulation } from '../engine/population';

describe('Populasi & jarak tanam', () => {
  it('menghasilkan ~143 pohon/ha pada jarak 9 × 9 m pola segitiga', () => {
    expect(theoreticalPopulation(9)).toBeCloseTo(142.7, 0);
    expect(Math.round(theoreticalPopulation(9))).toBe(143);
  });

  it('luas efektif dikurangi jalan, parit, bangunan, dan konservasi', () => {
    const r = calculatePopulation({
      ...DEFAULT_PROFILE, areaHa: 1, spacingM: 9,
      roadPct: 6, drainPct: 3, buildingPct: 1, conservationPct: 3,
    });
    expect(r.nonPlantingAreaHa).toBeCloseTo(0.13, 3);
    expect(r.effectiveAreaHa).toBeCloseTo(0.87, 3);
    expect(r.netPalmsPerHa).toBe(124);
    expect(r.totalPalms).toBe(124);
  });

  it('tanpa potongan populasi 1 ha sama dengan pembulatan potensi teoritis', () => {
    const r = calculatePopulation({
      ...DEFAULT_PROFILE, areaHa: 1, spacingM: 9,
      roadPct: 0, drainPct: 0, buildingPct: 0, conservationPct: 0,
    });
    expect(r.grossPalmsPerHa).toBe(143);
    expect(r.netPalmsPerHa).toBe(143);
    expect(r.totalPalms).toBe(143);
  });

  it('jumlah bibit cadangan 5% dibulatkan ke atas', () => {
    const r = calculatePopulation({ ...DEFAULT_PROFILE, areaHa: 1, roadPct: 0, drainPct: 0, buildingPct: 0, conservationPct: 0 });
    expect(r.reservePalms).toBe(Math.ceil(r.totalPalms * 0.05));
    expect(r.seedlingsNeeded).toBe(r.totalPalms + r.reservePalms);
  });

  it('total potongan dibatasi maksimal 60%', () => {
    const r = calculatePopulation({ ...DEFAULT_PROFILE, areaHa: 10, roadPct: 40, drainPct: 40, buildingPct: 40, conservationPct: 40 });
    expect(r.effectiveAreaHa).toBeCloseTo(4, 3);
    expect(r.nonPlantingAreaHa).toBeCloseTo(6, 3);
  });

  it('seluruh 10 pilihan luas tersedia dan maksimal 20 hektare', () => {
    expect(AREA_OPTIONS).toEqual([0.25, 0.5, 1, 2, 3, 5, 7.5, 10, 15, 20]);
    expect(Math.max(...AREA_OPTIONS)).toBe(20);
  });

  it('populasi menurun bila jarak tanam diperlebar', () => {
    const narrow = calculatePopulation({ ...DEFAULT_PROFILE, spacingM: 8 });
    const wide = calculatePopulation({ ...DEFAULT_PROFILE, spacingM: 10 });
    expect(narrow.totalPalms).toBeGreaterThan(wide.totalPalms);
  });

  it('kebutuhan pupuk dasar mengikuti luas efektif', () => {
    expect(fertilizerNeed(2, 180, 0.9)).toBeCloseTo(324, 6);
  });

  it('tenaga panen minimal satu orang', () => {
    expect(harvestLaborNeed(0.25, 143)).toBe(1);
    expect(harvestLaborNeed(20, 143)).toBeGreaterThan(1);
  });
});
