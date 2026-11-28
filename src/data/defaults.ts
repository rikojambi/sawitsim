import type { EstateProfile, SimulationSettings } from '../types';

/**
 * Seluruh harga di bawah adalah ASUMSI SIMULASI (bukan harga pasar aktual).
 * Pengguna dapat mengubah semuanya melalui menu Pengaturan.
 */
export const DEFAULT_SETTINGS: SimulationSettings = {
  mode: 'realistis',
  seedPrice: 18500,
  fertilizerPrices: {
    Urea: 4200, ZA: 3800, 'SP-36': 4800, TSP: 5500, KCl: 9000,
    Kieserite: 8200, Dolomit: 1800, Borat: 14000, 'Pupuk organik': 900,
  },
  fertilizerDoses: {
    Urea: 180, ZA: 120, 'SP-36': 100, TSP: 80, KCl: 110,
    Kieserite: 45, Dolomit: 250, Borat: 6, 'Pupuk organik': 2000,
  },
  tbsPrice: 1750,
  priceMode: 'dinamis',
  manualPrice: 1750,
  laborWage: 135000,
  transportCostPerKm: 2500,
  maintenanceCost: 95000,
  rainfallFactor: 1,
  productivityFactor: 1,
  mortalityRate: 0.012,
  pestPressure: 0.35,
  harvestLossRate: 0.035,
  inflation: 0.04,
  interestRate: 0.11,
  fertilizerEfficiency: 0.72,
  diseaseSpread: 0.5,
  replantCostPerHa: 42000000,
  landPreparationCostPerHa: 18500000,
  nurseryCostPerSeed: 9500,
  harvestMethod: 'borongan',
  harvestLaborPerHa: 2.5,
  buyer: 'pabrik',
  autoSell: true,
  autoFertilize: true,
  autoPestControl: true,
  showGuide: true,
  eventFrequency: 0.22,
  loanTermMonths: 60,
};

export const DEFAULT_PROFILE: EstateProfile = {
  name: 'Kebun Sawit Pertamaku',
  owner: 'Pemilik Kebun',
  location: 'Sumatera',
  province: 'Jambi',
  regency: 'Muaro Jambi',
  district: 'Muaratabo',
  village: 'Desa Contoh',
  climateRegionId: 'jambi',
  startYear: 2026,
  initialCapital: 500000000,
  landStatus: 'Hak Milik (SHM)',
  areaHa: 1,
  soilTypeId: 'podsolik',
  varietyId: 'ppks540',
  spacingM: 9,
  roadPct: 6,
  drainPct: 3,
  buildingPct: 1,
  conservationPct: 3,
  financing: 'modal-pribadi',
};

export const MODE_PRESETS: Record<'pemula' | 'realistis' | 'ahli', Partial<SimulationSettings>> = {
  pemula: { mortalityRate: 0.004, pestPressure: 0.12, eventFrequency: 0.08, harvestLossRate: 0.02, showGuide: true, autoFertilize: true, autoPestControl: true, priceMode: 'tetap' },
  realistis: { mortalityRate: 0.012, pestPressure: 0.35, eventFrequency: 0.22, harvestLossRate: 0.035, showGuide: true, priceMode: 'dinamis' },
  ahli: { mortalityRate: 0.02, pestPressure: 0.6, eventFrequency: 0.4, harvestLossRate: 0.05, showGuide: false, priceMode: 'dinamis', diseaseSpread: 0.9 },
};
