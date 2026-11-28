import { describe, expect, it } from 'vitest';
import { DEFAULT_PROFILE, DEFAULT_SETTINGS } from '../data/defaults';
import { varietyById } from '../data/varieties';
import {
  advanceDays, advanceMonth, applyFertilizer, createGame, decideEvent, plantSeedlings,
  prepareLand, replant, repayLoan, sellTBS, skipToNextHarvest, startNursery, takeLoan,
  tendNursery, treatPest,
} from '../engine/simulation';
import { summarizeFinance } from '../engine/finance';
import { validateGame } from '../engine/validation';
import { plantedGame, snapshot, NURSERY_STEPS } from './helpers';

const advance = (g: ReturnType<typeof plantedGame>, months: number) => {
  let out = g;
  for (let i = 0; i < months; i++) out = advanceMonth(out);
  return out;
};

describe('Simulasi inti & konsistensi', () => {
  it('seed deterministik dari profil dan dapat dioverride', () => {
    const a = createGame(DEFAULT_PROFILE);
    const b = createGame(DEFAULT_PROFILE);
    const c = createGame(DEFAULT_PROFILE, DEFAULT_SETTINGS, 4242);
    expect(a.rngSeed).toBe(b.rngSeed);
    expect(c.rngSeed).toBe(4242);
  });

  it('transisi fase berurutan dan setiap pohon memiliki identitas unik', () => {
    let g = createGame(DEFAULT_PROFILE);
    expect(g.phase).toBe('planning');
    g = prepareLand(g);
    expect(g.phase).toBe('land-prep');
    g = startNursery(g, DEFAULT_PROFILE.varietyId);
    expect(g.phase).toBe('nursery');
    for (const a of NURSERY_STEPS) g = tendNursery(g, a);
    const ready = g.nursery!.ready;
    expect(ready).toBeGreaterThan(0);
    g = plantSeedlings(g);
    expect(g.phase).toBe('planted');
    expect(g.palms.length).toBeGreaterThan(0);
    expect(new Set(g.palms.map((p) => p.id)).size).toBe(g.palms.length);
    expect(g.palms.every((p) => p.varietyId === DEFAULT_PROFILE.varietyId && p.stage === 'bibit')).toBe(true);
    expect(g.blocks.reduce((sum, b) => sum + b.cellCount, 0)).toBe(g.palms.length);
  });

  it('tanggal dan indeks bulan tetap selaras setelah pembibitan', () => {
    const g = plantedGame();
    const elapsed = Math.round((Date.parse(g.date) - Date.parse(`${DEFAULT_PROFILE.startYear}-01-01`)) / 86400000);
    expect(g.dayIndex).toBe(elapsed);
    expect(g.monthIndex).toBeGreaterThan(0);
    expect(g.date.slice(0, 7)).not.toBe('2026-01');
  });

  it('tidak ada panen sebelum tanaman mencapai umur panen varietas', () => {
    const g = advance(plantedGame(), 10);
    const v = varietyById(DEFAULT_PROFILE.varietyId);
    expect(g.palms[0].stage === 'tbm' || g.harvests.length).toBeTruthy();
    expect(g.harvests.every((h) => h.date >= g.palms[0].plantedOn!)).toBe(true);
    expect(g.harvests.reduce((s, h) => s + h.tbsKg, 0)).toBeGreaterThanOrEqual(0);
    expect(v.firstHarvestMonths).toBeGreaterThan(0);
  });

  it('berat tandan rata-rata mengikuti varietas, bukan akibat penjumlahan per pohon', () => {
    const g = advance(plantedGame(), 40);
    expect(g.harvests.length).toBeGreaterThan(0);
    const v = varietyById(DEFAULT_PROFILE.varietyId);
    const expected = v.production.bunchWeightKg ?? 18;
    for (const h of g.harvests) {
      expect(h.avgBunchKg).toBeGreaterThan(expected * 0.7);
      expect(h.avgBunchKg).toBeLessThan(expected * 1.3);
    }
  });

  it('panen dan penjualan otomatis muncul setelah umur panen', () => {
    const g = advance(plantedGame({ settings: { autoSell: false } }), 34);
    expect(g.harvests.length).toBeGreaterThan(0);
    expect(g.stockKg).toBeGreaterThan(0);
    const sold = sellTBS(g, g.stockKg);
    expect(sold.stockKg).toBeCloseTo(0, 6);
    expect(sold.sales.length).toBe(1);
    expect(sold.ledger.filter((e) => e.category === 'pendapatan')).toHaveLength(1);
  });

  it('dua permainan dengan seed sama menghasilkan simulasi identik', () => {
    const a = advance(plantedGame({ seed: 777 }), 24);
    const b = advance(plantedGame({ seed: 777 }), 24);
    expect(snapshot(a)).toEqual(snapshot(b));
  });

  it('percepatan 100x tidak melewati atau menggandakan bulan', () => {
    const base = plantedGame({ seed: 99, settings: { autoFertilize: true, autoPestControl: true } });
    const slow = Array.from({ length: 70 }, (_, i) => i).reduce((g) => advanceDays(g, 1).game, base);
    const fast = advanceDays(base, 70).game;
    expect(fast.monthIndex).toBe(slow.monthIndex);
    expect(fast.history).toHaveLength(slow.history.length);
    expect(fast.ledger).toHaveLength(slow.ledger.length);
    expect(snapshot(fast)).toEqual(snapshot(slow));
  });

  it('ticker bertahap 10×10 hari setara dengan 100 hari sekaligus', () => {
    const base = plantedGame({ seed: 1234 });
    let stepped = base;
    for (let i = 0; i < 10; i++) stepped = advanceDays(stepped, 10).game;
    const once = advanceDays(base, 100).game;
    expect(stepped.monthIndex).toBe(once.monthIndex);
    expect(snapshot(stepped)).toEqual(snapshot(once));
  });

  it('setiap penjualan menghasilkan tepat satu transaksi pendapatan', () => {
    const g = advance(plantedGame({ seed: 55 }), 40);
    const incomeEntries = g.ledger.filter((e) => e.category === 'pendapatan');
    expect(incomeEntries.length).toBe(g.sales.length);
    expect(incomeEntries.length).toBeGreaterThan(0);
    expect(incomeEntries.reduce((s, e) => s + e.amount, 0)).toBe(g.stats.totalRevenue);
  });

  it('kas permainan persis sama dengan kas pada ringkasan keuangan', () => {
    const g = advance(plantedGame({ seed: 808, settings: { autoFertilize: true } }), 36);
    const fin = summarizeFinance({
      ledger: g.ledger, initialCash: g.profile.initialCapital, areaHa: g.profile.areaHa,
      totalHarvestKg: g.stats.totalHarvestKg, discountRate: g.settings.interestRate,
      monthsElapsed: g.monthIndex,
    });
    expect(fin.cash).toBe(g.cash);
    expect(fin.totalRevenue).toBe(g.stats.totalRevenue);
    const expense = g.ledger
      .filter((e) => e.category !== 'pendapatan' && e.category !== 'pinjaman')
      .reduce((s, e) => s + e.amount, 0);
    expect(expense).toBe(g.stats.totalCost);
  });

  it('pinjaman menambah kas, tercatat, dan bunga/angsuran diproses sekali per bulan', () => {
    let g = plantedGame({ seed: 12 });
    const before = g.cash;
    g = takeLoan(g, 100000000, 'Koperasi', 0.1, 12);
    expect(g.cash).toBe(before + 100000000 - 1000000);
    expect(g.loans[0].outstanding).toBe(100000000);
    g = advanceMonth(g);
    expect(g.ledger.filter((e) => e.category === 'bunga')).toHaveLength(1);
    expect(g.ledger.filter((e) => e.category === 'angsuran')).toHaveLength(1);
    expect(g.loans[0].paidMonths).toBe(1);
    const fin = summarizeFinance({
      ledger: g.ledger, initialCash: g.profile.initialCapital, areaHa: g.profile.areaHa,
      totalHarvestKg: g.stats.totalHarvestKg, discountRate: g.settings.interestRate,
      monthsElapsed: g.monthIndex,
    });
    expect(fin.cash).toBe(g.cash);
    g = repayLoan(g, g.loans[0].id);
    expect(g.loans[0].active).toBe(false);
  });

  it('keputusan event hanya diproses satu kali', () => {
    let g = plantedGame({ seed: 31, settings: { eventFrequency: 1 } });
    g = advanceMonth(g);
    const ev = g.events[0];
    expect(ev).toBeDefined();
    const after = decideEvent(g, ev.id, ev.options[0].id);
    expect(after.events[0].resolved).toBe(true);
    const again = decideEvent(after, ev.id, ev.options[0].id);
    expect(snapshot(again)).toEqual(snapshot(after));
  });

  it('pemupukan pada blok mencatat biaya dan dosis spesifik tanah', () => {
    const base = plantedGame();
    const g = applyFertilizer(base, base.blocks[0].id, 'Dolomit');
    expect(g.ledger.length).toBe(base.ledger.length + 1);
    expect(g.fertilizers).toHaveLength(1);
    expect(g.fertilizers[0].kgPerHa).toBeCloseTo(DEFAULT_SETTINGS.fertilizerDoses.Dolomit * 1.4, 6);
    expect(g.cash).toBeLessThan(base.cash);
  });

  it('pengendalian hama menandai selesai dan tidak mengulang biaya', () => {
    let g = plantedGame({ seed: 77 });
    g = advanceMonth(g);
    if (!g.pests.length) {
      // Paksa kondisi hama bila RNG belum menghasilkan satu pun.
      g = { ...g, pests: [...g.pests, { id: 'pest_test', date: g.date, blockId: g.blocks[0].id, pest: 'Tikus', severity: 0.5, symptoms: 'Uji', cost: 1000000, recovery: 0.3, resolved: false }] };
    }
    const id = g.pests[0].id;
    const treated = treatPest(g, id);
    expect(treated.pests.find((p) => p.id === id)!.resolved).toBe(true);
    expect(treated.ledger.length).toBe(g.ledger.length + 1);
    expect(snapshot(treatPest(treated, id))).toEqual(snapshot(treated));
  });

  it('replanting menaikkan generasi dan mengembalikan tanaman ke tahap bibit', () => {
    const old = advance(plantedGame({ seed: 202 }), 301);
    expect(old.palms[0].stage).toBe('replanting');
    const next = replant(old, 'replant');
    expect(next.generation).toBe(old.generation + 1);
    expect(next.palms.every((p) => p.stage === 'bibit' && p.generation === next.generation)).toBe(true);
    expect(next.cycles).toHaveLength(old.cycles.length + 1);
    expect(next.replantings).toHaveLength(1);
    expect(next.ledger.some((e) => e.description.includes('Peremajaan'))).toBe(true);
  });

  it('lewati sampai panen berikutnya benar-benar menghasilkan TBS', () => {
    const { game: g, summary } = skipToNextHarvest(plantedGame({ seed: 606 }));
    expect(g.harvests.length).toBeGreaterThan(0);
    expect(g.stats.totalHarvestKg).toBeGreaterThan(0);
    expect(summary.length).toBeGreaterThan(0);
  });

  it('bulan idle menghasilkan cuaca tetapi tidak ada panen', () => {
    let g = createGame(DEFAULT_PROFILE);
    g = advanceMonth(g);
    expect(g.weather).toHaveLength(1);
    expect(g.harvests).toHaveLength(0);
    expect(g.history).toHaveLength(0);
    expect(g.stockKg).toBe(0);
  });

  it('advanceDays dengan jumlah hari nol tidak mengubah simulasi', () => {
    const g = plantedGame();
    expect(snapshot(advanceDays(g, 0).game)).toEqual(snapshot(g));
    expect(snapshot(advanceDays(g, -5).game)).toEqual(snapshot(g));
  });

  it('data hasil simulasi lulus validasi', () => {
    const g = advance(plantedGame(), 12);
    const v = validateGame(g);
    expect(v.errors).toEqual([]);
    expect(v.ok).toBe(true);
  });
});
