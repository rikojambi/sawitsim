import { describe, expect, it } from 'vitest';
import { soilById } from '../data/soils';
import { varietyById } from '../data/varieties';
import {
  ageYieldFactor, estimateYield, healthStatus, palmHeight, seasonalIndex, soilYieldFactor, stageForAge,
  type YieldFactors,
} from '../engine/growth';

const variety = varietyById('ppks540');
const soil = soilById('podsolik');

const factors = (over: Partial<YieldFactors> = {}): YieldFactors => ({
  ageMonths: 120,
  variety,
  soil,
  healthScore: 1,
  stress: 0,
  nutrientStatus: 1,
  waterFactor: 1,
  harvestEfficiency: 1,
  productivityFactor: 1,
  lossRate: 0.035,
  palmsPerHa: 143,
  ...over,
});

describe('Pertumbuhan & produksi', () => {
  it('urutan tahap fenologis sesuai umur', () => {
    expect(stageForAge(0, 30)).toBe('tbm');
    expect(stageForAge(30, 30)).toBe('tm_awal');
    expect(stageForAge(59, 30)).toBe('tm_awal');
    expect(stageForAge(144, 30)).toBe('tm_matang');
    expect(stageForAge(216, 30)).toBe('tm_tua');
    expect(stageForAge(300, 30)).toBe('replanting');
  });

  it('belum menghasilkan sebelum umur panen pertama', () => {
    expect(ageYieldFactor(0, variety)).toBe(0);
    expect(ageYieldFactor(variety.firstHarvestMonths - 1, variety)).toBe(0);
    expect(estimateYield(factors({ ageMonths: 12 }), 6, 2).monthlyKgPerPalm).toBe(0);
  });

  it('produksi meningkat sampai puncak lalu menurun pada tanaman tua', () => {
    const early = ageYieldFactor(variety.firstHarvestMonths + 6, variety);
    const peak = ageYieldFactor(120, variety);
    const old = ageYieldFactor(300, variety);
    expect(peak).toBeGreaterThan(early);
    expect(old).toBeLessThan(peak);
  });

  it('tinggi tanaman naik dan dibatasi oleh potensi varietas', () => {
    const h1 = palmHeight(12, variety);
    const h2 = palmHeight(36, variety);
    const h3 = palmHeight(120, variety);
    expect(h1).toBeLessThan(h2);
    expect(h2).toBeLessThan(h3);
    expect(h3).toBeLessThanOrEqual(15 * variety.sim.heightFactor + 0.001);
    expect(palmHeight(120, variety, 0.4)).toBeLessThan(h3);
  });

  it('kesehatan dan cekaman mengubah produksi secara searah', () => {
    const ideal = estimateYield(factors(), 6, 2).monthlyKgPerPalm;
    const sick = estimateYield(factors({ healthScore: 0.5 }), 6, 2).monthlyKgPerPalm;
    const stressed = estimateYield(factors({ stress: 0.8 }), 6, 2).monthlyKgPerPalm;
    const noFertilizer = estimateYield(factors({ nutrientStatus: 0.4 }), 6, 2).monthlyKgPerPalm;
    expect(ideal).toBeGreaterThan(sick);
    expect(ideal).toBeGreaterThan(stressed);
    expect(ideal).toBeGreaterThan(noFertilizer);
  });

  it('potensi genetik varietas menjadi dasar, bukan angka bebas', () => {
    const y = estimateYield(factors(), 6, 2);
    const potential = (variety.production.tbsTonPerHaPerYear ?? 25) * 1000 / 143;
    const expected = potential * variety.sim.yieldFactor
      * ageYieldFactor(120, variety) * soilYieldFactor(soil);
    expect(y.annualPotentialKgPerPalm).toBeCloseTo(expected, 5);
    expect(y.bunches).toBeGreaterThan(0);
    expect(y.avgBunchWeightKg).toBe(variety.production.bunchWeightKg ?? 18);
    expect(y.lossesKg).toBeCloseTo(y.monthlyKgPerPalm * 0.035, 6);
  });

  it('indeks musim berada dalam batas wajar', () => {
    for (let m = 0; m < 12; m++) {
      const v = seasonalIndex(m, 3);
      expect(v).toBeGreaterThanOrEqual(0.7);
      expect(v).toBeLessThanOrEqual(1.25);
    }
  });

  it('faktor tanah dibatasi 0,25–1,15', () => {
    for (const id of ['aluvial', 'podsolik', 'latosol', 'organosol', 'hidromorf']) {
      const f = soilYieldFactor(soilById(id));
      expect(f).toBeGreaterThanOrEqual(0.25);
      expect(f).toBeLessThanOrEqual(1.15);
    }
  });

  it('status kesehatan konsisten dengan skor', () => {
    expect(healthStatus(0)).toBe('mati');
    expect(healthStatus(0.3)).toBe('sakit');
    expect(healthStatus(0.6)).toBe('perlu_perhatian');
    expect(healthStatus(0.9)).toBe('sehat');
  });
});
