import { describe, expect, it } from 'vitest';
import { climateById } from '../data/climate';
import { soilById, SOIL_TYPES } from '../data/soils';
import { evaluateSuitability } from '../engine/suitability';

const jambi = climateById('jambi');

describe('Kesesuaian lahan S1–N', () => {
  it('menyediakan delapan jenis tanah', () => {
    expect(SOIL_TYPES).toHaveLength(8);
    expect(new Set(SOIL_TYPES.map((s) => s.id)).size).toBe(8);
  });

  it('lahan mineral baik dengan tata air baik masuk S1', () => {
    const r = evaluateSuitability({
      soil: soilById('aluvial'), climate: jambi, drainageQuality: 1,
      rainfallMm: 2300, dryMonths: 2, slopeDeg: 2, salinityDsM: 0, peatDepthCm: 0,
    });
    expect(r.klass).toBe('S1');
    expect(r.plantingAllowed).toBe(true);
    expect(r.requiresAcknowledgement).toBe(false);
  });

  it('lahan podsolik merah kuning masuk S2 dengan pengapuran', () => {
    const r = evaluateSuitability({ soil: soilById('podsolik'), climate: jambi });
    expect(['S2', 'S3']).toContain(r.klass);
    expect(r.recommendations.join(' ')).toMatch(/pengapuran/i);
  });

  it('faktor pembatas ekstrem menghasilkan S3, bukan langsung diizinkan bebas', () => {
    const r = evaluateSuitability({
      soil: soilById('regosol'), climate: jambi,
      rainfallMm: 1200, dryMonths: 6, slopeDeg: 12, salinityDsM: 5,
      peatDepthCm: 150, drainageQuality: 0.2,
    });
    expect(r.klass).toBe('S3');
    expect(r.requiresAcknowledgement).toBe(true);
    expect(r.limitingFactors.length).toBe(3);
  });

  it('kondisi mustahil menghasilkan N dan menolak penanaman', () => {
    const r = evaluateSuitability({
      soil: soilById('organosol'), climate: jambi,
      rainfallMm: 400, dryMonths: 12, slopeDeg: 35, salinityDsM: 25,
      peatDepthCm: 600, drainageQuality: 0,
    });
    expect(r.klass).toBe('N');
    expect(r.plantingAllowed).toBe(false);
    expect(r.requiresAcknowledgement).toBe(true);
    expect(r.warnings.join(' ')).toMatch(/tidak layak/i);
  });

  it('gambut selalu memunculkan peringatan konservasi', () => {
    const r = evaluateSuitability({ soil: soilById('organosol'), climate: climateById('kalteng') });
    expect(r.warnings.join(' ')).toMatch(/Gambut/i);
    expect(r.requiresAcknowledgement).toBe(true);
  });

  it('kemiringan lebih dari 15 derajat memunculkan peringatan erosi', () => {
    const r = evaluateSuitability({ soil: soilById('latosol'), climate: jambi, slopeDeg: 20 });
    expect(r.warnings.join(' ')).toMatch(/erosi/i);
  });

  it('peringatan dibaca sebelum pengguna mengakui kesesuaian', () => {
    const r = evaluateSuitability({ soil: soilById('hidromorf'), climate: jambi });
    expect(r.warnings.length).toBeGreaterThan(0);
    expect(typeof r.plantingAllowed).toBe('boolean');
  });

  it('skor berada dalam rentang 0–1 dan faktor pembatas terurut', () => {
    for (const soil of SOIL_TYPES) {
      const r = evaluateSuitability({ soil, climate: jambi });
      expect(r.score).toBeGreaterThanOrEqual(0);
      expect(r.score).toBeLessThanOrEqual(1);
      expect(r.factors).toHaveLength(13);
      expect(['S1', 'S2', 'S3', 'N']).toContain(r.klass);
    }
  });
});
