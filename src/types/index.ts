/**
 * Definisi tipe data inti Palm Estate Simulator.
 * Semua tanggal menggunakan format ISO YYYY-MM-DD (waktu simulasi, bukan waktu komputer).
 */

export type ISODate = string;
export type Confidence = 'resmi' | 'penelitian' | 'produsen' | 'simulasi' | 'pengguna';
export type Verification = 'terverifikasi' | 'produsen' | 'perlu-verifikasi';
export type SuitabilityClass = 'S1' | 'S2' | 'S3' | 'N';
export type GameMode = 'pemula' | 'realistis' | 'ahli';
export type PlantStage = 'kecambah' | 'bibit' | 'tbm' | 'tm_awal' | 'tm_produktif' | 'tm_matang' | 'tm_tua' | 'replanting';
export type Health = 'sehat' | 'perlu_perhatian' | 'sakit' | 'mati';

export interface SourceRef {
  id: string;
  name: string;
  url: string;
  accessedAt: string;
  publishedAt?: string;
  supports: string[];
  status: 'resmi' | 'publikasi' | 'produsen' | 'asumsi';
}

export interface SoilType {
  id: string;
  name: string;
  alias?: string;
  color: string;
  texture: string;
  structure: string;
  fertility: number; // 0-1
  organicMatter: number; // % C-organik
  waterHolding: number; // 0-1
  drainage: 'sangat-baik' | 'baik' | 'agak-terhambat' | 'terhambat' | 'sangat-terhambat';
  ph: number;
  effectiveDepth: number; // cm
  nutrients: { N: number; P: number; K: number; Mg: number; B: number }; // 0-1 indeks relatif
  erosionRisk: number; // 0-1
  floodingRisk: number; // 0-1
  productivityPotential: number; // 0-1 (bukan angka panen)
  improvement: string[];
  managementCostFactor: number; // pengali biaya operasional
  conservationNotes: string[];
  description: string;
  origin: string;
}

export interface Variety {
  id: string;
  name: string;
  materialType: 'DxP' | 'DP' | 'klon' | 'semi-klon' | 'sumber-genetik';
  owner: string;
  skNumber: string | null;
  releaseYear: number | null;
  releaseDate?: string;
  sourceIds: string[];
  crossType: string | null;
  growth: { heightAt7YearsM?: number; heightGrowthCmPerYear?: number; frondLengthM?: number; habit?: string };
  production: {
    bunchesPerPalmPerYear?: number;
    bunchWeightKg?: number;
    tbsTonPerHaPerYear?: number;
    oilRecoveryPct?: number;
    cpoTonPerHaPerYear?: number;
  };
  firstHarvestMonths: number;
  diseaseTolerance: string[];
  environment: string[];
  seedAvailability: string;
  confidence: Verification;
  dataNotes: string;
  strengths: string[];
  limitations: string[];
  /** Parameter simulasi (Asumsi simulasi, bukan data resmi). */
  sim: {
    yieldFactor: number; // pengali kurva produksi relatif
    heightFactor: number;
    diseaseResistance: number; // 0-1
    droughtTolerance: number; // 0-1
    seedlingCost: number; // Rp/bibit (asumsi simulasi)
    earlyYieldFactor: number; // kecepatan masuk produksi awal
  };
}

export interface ClimateRegion {
  id: string;
  name: string;
  rainfallMm: number;
  dryMonths: number;
  tempC: number;
  humidity: number;
  elevationM: number;
  floodRisk: number;
  droughtRisk: number;
  note: string;
}

export interface EstateProfile {
  name: string;
  owner: string;
  location: string;
  province: string;
  regency: string;
  district: string;
  village: string;
  climateRegionId: string;
  startYear: number;
  initialCapital: number;
  landStatus: string;
  areaHa: number;
  soilTypeId: string;
  varietyId: string;
  spacingM: number;
  roadPct: number;
  drainPct: number;
  buildingPct: number;
  conservationPct: number;
  financing: 'modal-pribadi' | 'bank' | 'koperasi' | 'lainnya';
}

export interface LandBlock {
  id: string;
  number: number;
  areaHa: number;
  soilTypeId: string;
  varietyId: string;
  cellCount: number;
  drainageQuality: number; // 0-1
  conservation: boolean;
  health: number; // 0-1
}

export interface Palm {
  id: string;
  blockId: string;
  cell: number;
  varietyId: string;
  soilTypeId: string;
  plantedOn: ISODate | null;
  cycleId: string;
  generation: number;
  health: Health;
  healthScore: number; // 0-1
  heightM: number;
  stage: PlantStage;
  cumulativeKg: number;
  lastHarvestMonth: number | null;
  stress: number; // 0-1 akumulasi cekaman
}

export interface PlantingCycle {
  id: string;
  generation: number;
  startedOn: ISODate;
  endedOn: ISODate | null;
  varietyIds: string[];
  plantedPalms: number;
  reason: string;
}

export interface NurseryBatch {
  id: string;
  varietyId: string;
  seeds: number;
  preGerminated: number;
  preStageDays: number;
  mainStageDays: number;
  healthy: number;
  attention: number;
  failed: number;
  culled: number;
  ready: number;
  costs: { media: number; labor: number; fertilizer: number; care: number; transport: number };
  startedOn: ISODate;
  log: string[];
}

export type LedgerCategory =
  | 'investasi' | 'operasional' | 'pendapatan' | 'penyusutan' | 'aset'
  | 'pinjaman' | 'bunga' | 'angsuran' | 'pajak' | 'lainnya';

export interface LedgerEntry {
  id: string;
  date: ISODate;
  monthIndex: number;
  category: LedgerCategory;
  account: string;
  amount: number; // selalu positif; arah ditentukan category
  description: string;
  blockId?: string;
}

export interface Loan {
  id: string;
  source: string;
  principal: number;
  outstanding: number;
  annualRate: number;
  termMonths: number;
  paidMonths: number;
  adminFee: number;
  startedOn: ISODate;
  active: boolean;
}

export interface WeatherRecord {
  monthIndex: number;
  date: ISODate;
  rainfallMm: number;
  rainyDays: number;
  tempC: number;
  humidity: number;
  drought: boolean;
  flood: boolean;
}

export interface HarvestRecord {
  id: string;
  date: ISODate;
  monthIndex: number;
  blockId: string;
  bunches: number;
  avgBunchKg: number;
  tbsKg: number;
  lossKg: number;
  laborers: number;
  method: 'sendiri' | 'tenaga-kerja' | 'borongan';
  cost: number;
  ripePct: number;
  rawPct: number;
  overripePct: number;
  looseFruitsKg: number;
}

export interface SaleRecord {
  id: string;
  date: ISODate;
  monthIndex: number;
  buyer: 'pabrik' | 'pengepul' | 'independen';
  kg: number;
  pricePerKg: number;
  gross: number;
  transport: number;
  deduction: number;
  net: number;
}

export interface FertilizerRecord {
  id: string;
  date: ISODate;
  blockId: string;
  type: string;
  kgPerHa: number;
  totalKg: number;
  cost: number;
  efficiency: number;
}

export interface PestRecord {
  id: string;
  date: ISODate;
  blockId: string;
  pest: string;
  severity: number; // 0-1
  symptoms: string;
  cost: number;
  recovery: number;
  resolved: boolean;
}

export interface MaintenanceRecord {
  id: string;
  date: ISODate;
  activity: string;
  blockId?: string;
  cost: number;
  note: string;
}

export interface EstateEvent {
  id: string;
  monthIndex: number;
  date: ISODate;
  type: string;
  title: string;
  description: string;
  risk: number;
  options: { id: string; label: string; cost: number; effect: string }[];
  chosenOptionId: string | null;
  resolved: boolean;
}

export interface ReplantingRecord {
  id: string;
  date: ISODate;
  ageMonths: number;
  oldYieldTonPerHa: number;
  projectedKeep: number;
  projectedReplant: number;
  cost: number;
  decision: 'replant' | 'tunda' | 'pertahankan';
  generation: number;
  nextGeneration: number;
}

export interface MonthlyRecord {
  monthIndex: number;
  date: ISODate;
  rainfallMm: number;
  productionKg: number;
  bunches: number;
  revenue: number;
  cost: number;
  profit: number;
  cash: number;
  pricePerKg: number;
  healthyPct: number;
  productivePalms: number;
  ageMonths: number;
}

export interface AchievementState {
  id: string;
  unlockedOn: ISODate | null;
}

export interface SimulationSettings {
  mode: GameMode;
  seedPrice: number;
  fertilizerPrices: Record<string, number>;
  fertilizerDoses: Record<string, number>; // kg/ha/tahun dasar, disesuaikan umur & tanah
  tbsPrice: number;
  priceMode: 'tetap' | 'dinamis' | 'manual';
  manualPrice: number;
  laborWage: number; // Rp/hari
  transportCostPerKm: number;
  maintenanceCost: number;
  rainfallFactor: number; // pengali curah hujan
  productivityFactor: number;
  mortalityRate: number; // per tahun
  pestPressure: number; // 0-2
  harvestLossRate: number; // 0-1
  inflation: number; // per tahun
  interestRate: number; // per tahun
  fertilizerEfficiency: number; // 0-1
  diseaseSpread: number; // 0-2
  replantCostPerHa: number;
  landPreparationCostPerHa: number;
  nurseryCostPerSeed: number;
  harvestMethod: 'sendiri' | 'tenaga-kerja' | 'borongan';
  harvestLaborPerHa: number;
  buyer: 'pabrik' | 'pengepul' | 'independen';
  autoSell: boolean;
  autoFertilize: boolean;
  autoPestControl: boolean;
  showGuide: boolean;
  eventFrequency: number; // 0-1
  loanTermMonths: number;
}

export type MilestoneKind = 'fase' | 'pembibitan' | 'tanaman' | 'panen' | 'pencapaian' | 'generasi' | 'keuangan';

/** Penanda tahap yang selesai; dipakai untuk popup toast dan riwayat permanen. */
export interface Milestone {
  id: string;
  key: string;
  date: ISODate;
  monthIndex: number;
  kind: MilestoneKind;
  title: string;
  detail: string;
  icon: string;
}

export interface SaveSlot {
  id: string;
  name: string;
  savedAt: string;
  game: GameState;
}

export interface GameState {
  version: number;
  id: string;
  createdAt: string;
  updatedAt: string;
  profile: EstateProfile;
  blocks: LandBlock[];
  palms: Palm[];
  cycles: PlantingCycle[];
  nursery: NurseryBatch | null;
  date: ISODate;
  dayIndex: number;
  monthIndex: number;
  rngSeed: number;
  phase: 'planning' | 'land-prep' | 'nursery' | 'planted' | 'replanting';
  ledger: LedgerEntry[];
  loans: Loan[];
  assets: { id: string; name: string; value: number; yearBought: number }[];
  weather: WeatherRecord[];
  harvests: HarvestRecord[];
  sales: SaleRecord[];
  fertilizers: FertilizerRecord[];
  pests: PestRecord[];
  maintenances: MaintenanceRecord[];
  events: EstateEvent[];
  replantings: ReplantingRecord[];
  history: MonthlyRecord[];
  achievements: AchievementState[];
  milestones: Milestone[];
  settings: SimulationSettings;
  stockKg: number;
  cash: number;
  marketShock: number; // pengali harga sementara akibat event (1 = normal)
  acknowledgedSuitability: boolean;
  generation: number;
  stats: {
    totalHarvestKg: number;
    totalRevenue: number;
    totalCost: number;
    totalInvestment: number;
    bunches: number;
    deadPalms: number;
  };
  logs: { date: ISODate; text: string; kind: 'info' | 'warn' | 'good' | 'event' }[];
  lastSummary: string[];
}
