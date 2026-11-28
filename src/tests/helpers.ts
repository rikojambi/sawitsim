import { DEFAULT_PROFILE, DEFAULT_SETTINGS } from '../data/defaults';
import { summarizeFinance } from '../engine/finance';
import {
  createGame, plantSeedlings, prepareLand, startNursery, tendNursery,
  type NurseryAction,
} from '../engine/simulation';
import type { EstateProfile, GameState, LedgerEntry, LedgerCategory, SimulationSettings } from '../types';

export const NURSERY_STEPS: NurseryAction[] = [
  'tanam-pre', 'siram', 'pupuk-pre', 'pindah-main', 'rawat-main', 'seleksi',
];

export function plantedGame(options: {
  profile?: Partial<EstateProfile>;
  settings?: Partial<SimulationSettings>;
  seed?: number;
} = {}): GameState {
  const profile: EstateProfile = {
    ...DEFAULT_PROFILE,
    areaHa: 2,
    initialCapital: 2_000_000_000,
    ...options.profile,
  };
  const settings: SimulationSettings = {
    ...DEFAULT_SETTINGS,
    priceMode: 'tetap',
    eventFrequency: 0,
    autoFertilize: false,
    autoPestControl: false,
    mortalityRate: 0,
    pestPressure: 0,
    ...options.settings,
  };
  let g = createGame(profile, settings, options.seed ?? 20260101);
  g = prepareLand(g);
  g = startNursery(g, profile.varietyId);
  for (const a of NURSERY_STEPS) g = tendNursery(g, a);
  return plantSeedlings(g);
}

/** Ringkasan tanpa ID acak / timestamp, aman untuk perbandingan deterministik. */
export function snapshot(g: GameState) {
  return {
    date: g.date,
    dayIndex: g.dayIndex,
    monthIndex: g.monthIndex,
    cash: g.cash,
    stockKg: Math.round(g.stockKg * 1000) / 1000,
    generation: g.generation,
    ledger: g.ledger.map((e) => [e.date, e.monthIndex, e.category, e.account, e.amount]),
    history: g.history.map((h) => [h.date, h.productionKg, h.revenue, h.cost, h.cash, h.pricePerKg]),
    weather: g.weather.map((w) => [w.date, w.rainfallMm, w.rainyDays, w.drought, w.flood]),
    sales: g.sales.map((s) => [s.date, s.kg, s.pricePerKg, s.gross, s.transport, s.deduction, s.net]),
    harvests: g.harvests.map((h) => [h.date, h.blockId, h.tbsKg, h.lossKg, h.cost]),
    fertilizers: g.fertilizers.map((f) => [f.date, f.blockId, f.type, f.totalKg, f.cost]),
    pests: g.pests.map((p) => [p.date, p.blockId, p.pest, p.severity, p.resolved]),
    palms: g.palms.map((p) => [p.id, p.healthScore, p.heightM, p.stage, p.cumulativeKg]),
  };
}

/** Jumlah metrik pada ringkasan keuangan (dipakai pemeriksaan gameplay 16). */
export function financeFieldCount(): number {
  const fin = summarizeFinance({
    ledger: [], initialCash: 0, areaHa: 1, totalHarvestKg: 0,
    discountRate: 0, monthsElapsed: 0,
  });
  return Object.keys(fin).length;
}

export function entry(monthIndex: number, category: LedgerCategory, amount: number): LedgerEntry {
  return {
    id: `tx_test_${monthIndex}_${category}_${amount}`,
    date: `2026-${String(monthIndex + 1).padStart(2, '0')}-01`,
    monthIndex, category, account: 'Tes', amount, description: 'Transaksi uji',
  };
}
