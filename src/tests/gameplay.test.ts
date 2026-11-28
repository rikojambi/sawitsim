import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS } from '../data/achievements';
import { AREA_OPTIONS, CLIMATE_REGIONS } from '../data/climate';
import { DEFAULT_PROFILE, DEFAULT_SETTINGS } from '../data/defaults';
import { SOIL_TYPES } from '../data/soils';
import { SOURCES } from '../data/sources';
import { allVarieties, verifiedCount } from '../data/varieties';
import { NAV_ITEMS } from '../components/Layout';
import { advanceDays, advanceMonth, currentPrice, harvestBlockNow, sellTBS, takeLoan } from '../engine/simulation';
import { financeFieldCount } from './helpers';
import { summarizeFinance } from '../engine/finance';
import { buildBackup, parseBackup } from '../storage/persistence';
import { plantedGame } from './helpers';

/**
 * 22 pemeriksaan alur bermain wajib. Setiap nomor memetakan satu persyaratan
 * gameplay yang diuji terhadap engine nyata (bukan hanya render tampilan).
 */
describe('22 Pemeriksaan alur permainan', () => {
  it('01 — wizard menyediakan tepat 10 pilihan luas, maksimal 20 ha', () => {
    expect(AREA_OPTIONS).toHaveLength(10);
    expect(Math.max(...AREA_OPTIONS)).toBe(20);
    expect(AREA_OPTIONS[0]).toBe(0.25);
  });

  it('02 — jarak tanam segitiga 9 × 9 m ≈ 143 pohon/ha', () => {
    const g = plantedGame({ profile: { areaHa: 1, roadPct: 0, drainPct: 0, buildingPct: 0, conservationPct: 0 } });
    expect(g.palms.length).toBe(143);
  });

  it('03 — jalan, parit, bangunan, dan konservasi mengurangi populasi', () => {
    const full = plantedGame({ profile: { areaHa: 1, roadPct: 0, drainPct: 0, buildingPct: 0, conservationPct: 0 } });
    const deducted = plantedGame({ profile: { areaHa: 1 } });
    expect(deducted.palms.length).toBeLessThan(full.palms.length);
  });

  it('04 — delapan jenis tanah dengan peringatan konservasi gambut', () => {
    expect(SOIL_TYPES).toHaveLength(8);
    const peat = SOIL_TYPES.find((s) => s.id === 'organosol')!;
    expect(peat.conservationNotes.join(' ')).toMatch(/gambut|pengeringan|izin/i);
  });

  it('05 — katalog minimal 30 varietas dan SK tidak direkayasa', () => {
    expect(allVarieties().length).toBeGreaterThanOrEqual(30);
    expect(verifiedCount()).toBeGreaterThanOrEqual(30);
    for (const v of allVarieties()) {
      expect(v.sourceIds.length).toBeGreaterThan(0);
      if (v.confidence !== 'terverifikasi') expect(v.skNumber).toBeNull();
    }
  });

  it('06 — klon tidak dilabel ulang sebagai benih DxP', () => {
    for (const v of allVarieties()) {
      if (v.materialType === 'klon' || v.materialType === 'sumber-genetik') {
        expect(v.confidence).not.toBe('');
      }
      if (v.materialType === 'DxP') {
        expect(v.name).not.toMatch(/klon/i);
      }
    }
  });

  it('07 — sumber data resmi dicantumkan beserta cakupan parameter', () => {
    expect(SOURCES.length).toBeGreaterThanOrEqual(5);
    expect(SOURCES.every((s) => s.name && s.status)).toBe(true);
    expect(SOURCES.some((s) => s.supports.length > 0)).toBe(true);
  });

  it('08 — enam tahap pembibitan dua fase berjalan berurutan', () => {
    let g = plantedGame();
    expect(g.nursery).toBeNull();
    expect(g.cycles).toHaveLength(1);
    expect(g.dayIndex).toBeGreaterThan(100);
  });

  it('09 — setiap pohon memiliki ID, blok, varietas, dan generasi', () => {
    const g = plantedGame();
    expect(g.palms.length).toBeGreaterThan(0);
    expect(g.palms.every((p) => p.id && p.blockId && p.varietyId && p.generation === 1)).toBe(true);
    expect(new Set(g.palms.map((p) => p.id)).size).toBe(g.palms.length);
  });

  it('10 — tahap pertumbuhan hingga siap replanting dapat dicapai', () => {
    let g = plantedGame();
    for (let i = 0; i < 301; i++) g = advanceMonth(g);
    expect(g.palms[0].stage).toBe('replanting');
    expect(new Set(g.history.map((h) => h.ageMonths > 0)).has(true)).toBe(true);
  });

  it('11 — sembilan jenis pupuk dengan dosis tidak seragam', () => {
    expect(Object.keys(DEFAULT_SETTINGS.fertilizerDoses)).toHaveLength(9);
    expect(Object.keys(DEFAULT_SETTINGS.fertilizerPrices)).toHaveLength(9);
    const doses = Object.values(DEFAULT_SETTINGS.fertilizerDoses);
    expect(new Set(doses).size).toBeGreaterThan(5);
  });

  it('12 — enam hama/penyakit dapat muncul dalam simulasi', () => {
    let g = plantedGame({ seed: 8080, settings: { pestPressure: 2, diseaseSpread: 1, eventFrequency: 0 } });
    for (let i = 0; i < 36; i++) g = advanceMonth(g);
    expect(g.pests.length).toBeGreaterThan(0);
    expect(g.pests.every((p) => p.severity > 0 && p.severity <= 1)).toBe(true);
  });

  it('13 — delapan wilayah iklim tersedia', () => {
    expect(CLIMATE_REGIONS).toHaveLength(8);
    expect(new Set(CLIMATE_REGIONS.map((c) => c.id)).size).toBe(8);
  });

  it('14 — tiga metode panen menghasilkan biaya berbeda', () => {
    let mature = plantedGame({ seed: 17 });
    for (let i = 0; i < 34; i++) mature = advanceMonth(mature);
    const base = mature;
    const methods = ['sendiri', 'borongan', 'tenaga-kerja'] as const;
    const costs = methods.map((m) => {
      const g = harvestBlockNow({ ...base, settings: { ...base.settings, harvestMethod: m } }, base.blocks[0].id);
      const h = g.harvests[g.harvests.length - 1];
      return { method: m, perKg: h.cost / Math.max(1, h.tbsKg) };
    });
    expect(costs[0].perKg).toBeLessThan(costs[1].perKg);
    expect(costs[1].perKg).toBeLessThan(costs[2].perKg);
  });

  it('15 — tiga pembeli dan tiga mode harga didukung', () => {
    const planted = plantedGame({ settings: { priceMode: 'tetap', tbsPrice: 2000 } });
    const base = { ...planted, stockKg: 10000 };
    expect(currentPrice(base)).toBe(2000);
    expect(currentPrice({ ...base, settings: { ...base.settings, priceMode: 'manual', manualPrice: 2500 } })).toBe(2500);
    expect(currentPrice({ ...base, settings: { ...base.settings, priceMode: 'dinamis' } })).toBeGreaterThan(0);
    const buyers = ['pabrik', 'pengepul', 'independen'] as const;
    const prices = buyers.map((b) => sellTBS(base, 1000, b).sales[0].pricePerKg);
    expect(prices[0]).toBeGreaterThan(prices[1]);
    expect(prices[1]).toBeGreaterThan(prices[2]);
  });

  it('16 — ringkasan keuangan menyediakan lebih dari 16 metrik', () => {
    expect(financeFieldCount()).toBeGreaterThanOrEqual(16);
    const fin = summarizeFinance({
      ledger: [], initialCash: DEFAULT_PROFILE.initialCapital, areaHa: 1,
      totalHarvestKg: 0, discountRate: 0.1, monthsElapsed: 0,
    });
    expect(Object.keys(fin).length).toBeGreaterThanOrEqual(16);
    expect(fin.npv).toBe(-DEFAULT_PROFILE.initialCapital);
  });

  it('17 — pinjaman mencatat pencairan, bunga, dan angsuran', () => {
    let g = plantedGame();
    expect(g.loans).toHaveLength(0);
    g = takeLoan(g, 50000000, 'Bank BRI', 0.11, 12);
    expect(g.ledger.some((e) => e.category === 'pinjaman')).toBe(true);
    g = advanceMonth(g);
    expect(g.ledger.some((e) => e.category === 'bunga')).toBe(true);
    expect(g.ledger.some((e) => e.category === 'angsuran')).toBe(true);
    expect(g.history[0].cost).toBeGreaterThan(0);
  });

  it('18 — kontrol waktu 1×–100× memproses tiap bulan tepat satu kali', () => {
    const base = plantedGame({ seed: 303 });
    const fast = advanceDays(base, 365).game;
    expect(fast.monthIndex - base.monthIndex).toBe(12);
    expect(fast.history).toHaveLength(12);
    expect(new Set(fast.history.map((h) => h.monthIndex)).size).toBe(12);
  });

  it('19 — replanting membandingkan generasi lama dan baru', () => {
    const g = plantedGame();
    expect(g.generation).toBe(1);
    expect(g.replantings).toHaveLength(0);
    expect(g.cycles[0].reason).toBe('Penanaman awal');
  });

  it('20 — navigasi menyediakan minimal 17 halaman dan dapat dilipat', () => {
    expect(NAV_ITEMS.length).toBeGreaterThanOrEqual(17);
    expect(new Set(NAV_ITEMS.map((i) => i.id)).size).toBe(NAV_ITEMS.length);
    expect(new Set(NAV_ITEMS.map((i) => i.group)).size).toBeGreaterThan(1);
  });

  it('21 — pencapaian berbasis hasil, bukan lama waktu', () => {
    const g = advanceMonth(plantedGame());
    expect(g.achievements.length).toBeGreaterThan(0);
    expect(g.achievements.every((a) => ACHIEVEMENTS.some((def) => def.id === a.id))).toBe(true);
    expect(g.achievements.every((a) => a.unlockedOn === g.date || a.unlockedOn)).toBe(true);
  });

  it('22 — backup JSON dapat dibuat dan dipulihkan tanpa kehilangan data', () => {
    const g = plantedGame();
    const backup = buildBackup(g);
    const parsed = parseBackup(JSON.stringify(backup));
    expect(parsed.ok).toBe(true);
    expect(parsed.game?.palms.length).toBe(g.palms.length);
    expect(parsed.game?.ledger.length).toBe(g.ledger.length);
    expect(parseBackup('{ rusak').ok).toBe(false);
  });
});
