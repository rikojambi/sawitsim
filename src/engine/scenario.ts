import { DEFAULT_SETTINGS } from '../data/defaults';
import type { EstateProfile, GameState, SimulationSettings } from '../types';
import { summarizeFinance } from './finance';
import {
  advanceMonth, createGame, plantSeedlings, prepareLand, replant, startNursery, tendNursery,
} from './simulation';
import { diffMonths } from './utils';

export interface ScenarioConfig {
  id: string;
  name: string;
  profile: Partial<EstateProfile>;
  settings: Partial<SimulationSettings>;
  months: number;
  replantAtMonths?: number | null;
}

export interface ScenarioResult {
  id: string;
  name: string;
  productionTon: number;
  revenue: number;
  cost: number;
  profit: number;
  roi: number;
  npv: number;
  irr: number | null;
  cash: number;
  healthyPct: number;
  palms: number;
  generations: number;
}

/**
 * Menjalankan strategi pada permainan terpisah (sandbox) tanpa menyentuh game utama.
 * Memakai engine yang sama, sehingga perbandingan adil dan deterministik.
 */
export function runScenario(config: ScenarioConfig, baseProfile: EstateProfile, baseSettings: SimulationSettings = DEFAULT_SETTINGS): ScenarioResult {
  const profile: EstateProfile = { ...baseProfile, ...config.profile };
  const settings: SimulationSettings = { ...baseSettings, ...config.settings, mode: 'ahli', showGuide: false };
  let g: GameState = createGame(profile, settings);
  g = prepareLand(g);
  g = startNursery(g, profile.varietyId);
  for (const a of ['tanam-pre', 'siram', 'pupuk-pre', 'pindah-main', 'rawat-main', 'seleksi'] as const) g = tendNursery(g, a);
  g = plantSeedlings(g);

  let replanted = false;
  for (let m = 0; m < config.months; m++) {
    g = advanceMonth(g);
    if (!replanted && config.replantAtMonths && g.palms.length) {
      const age = diffMonths(g.palms[0].plantedOn ?? g.date, g.date);
      if (age >= config.replantAtMonths) {
        g = replant(g, 'replant');
        replanted = true;
      }
    }
  }
  const fin = summarizeFinance({
    ledger: g.ledger, initialCash: profile.initialCapital, areaHa: profile.areaHa,
    totalHarvestKg: g.stats.totalHarvestKg, discountRate: settings.interestRate, monthsElapsed: config.months,
  });
  return {
    id: config.id, name: config.name,
    productionTon: g.stats.totalHarvestKg / 1000,
    revenue: fin.totalRevenue, cost: fin.totalOperational + fin.totalInvestment,
    profit: fin.netProfit, roi: fin.roi, npv: fin.npv, irr: fin.irr,
    cash: fin.cash,
    healthyPct: g.history.length ? g.history[g.history.length - 1].healthyPct : 0,
    palms: g.palms.length, generations: g.generation,
  };
}

export const SCENARIO_PRESETS: ScenarioConfig[] = [
  { id: 'baseline', name: 'Strategi dasar (realistis)', profile: {}, settings: {}, months: 120 },
  { id: 'no-fertilizer', name: 'Tanpa pemupukan otomatis', profile: {}, settings: { autoFertilize: false }, months: 120 },
  { id: 'fixed-price', name: 'Harga TBS tetap', profile: {}, settings: { priceMode: 'tetap' }, months: 120 },
  { id: 'dynamic-price', name: 'Harga TBS dinamis', profile: {}, settings: { priceMode: 'dinamis' }, months: 120 },
  { id: 'low-risk', name: 'Risiko rendah (pemula)', profile: {}, settings: { mortalityRate: 0.004, pestPressure: 0.12, eventFrequency: 0.05 }, months: 120 },
  { id: 'replant-20', name: 'Replanting pada umur 20 tahun', profile: {}, settings: {}, months: 300, replantAtMonths: 240 },
  { id: 'replant-25', name: 'Replanting pada umur 25 tahun', profile: {}, settings: {}, months: 324, replantAtMonths: 300 },
];
