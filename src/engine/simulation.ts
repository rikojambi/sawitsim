import { ACHIEVEMENTS } from '../data/achievements';
import { climateById } from '../data/climate';
import { DEFAULT_SETTINGS } from '../data/defaults';
import { soilById } from '../data/soils';
import { varietyById } from '../data/varieties';
import type {
  EstateEvent, EstateProfile, GameState, LandBlock, LedgerCategory, MilestoneKind, Palm, SimulationSettings, WeatherRecord,
} from '../types';
import { fertilizerNeed, calculatePopulation } from './population';
import {
  estimateYield, healthLabel, healthStatus, palmHeight, stageForAge, stageLabel,
} from './growth';
import { generateWeather, waterFactor } from './weather';
import { addDays, addMonths, clamp, diffMonths, hashSeed, monthIndexFrom, mulberry32, uid } from './utils';

export const STARTPOINT = (p: EstateProfile) => `${p.startYear}-01-01`;
const nowStamp = () => new Date().toISOString();

/** Salinan kerja agar reducer React tidak pernah memmutasi state sebelumnya. */
function draft(s: GameState): GameState {
  return {
    ...s,
    profile: { ...s.profile },
    blocks: s.blocks.map((b) => ({ ...b })),
    palms: s.palms.map((p) => ({ ...p })),
    cycles: s.cycles.map((c) => ({ ...c })),
    nursery: s.nursery ? { ...s.nursery, costs: { ...s.nursery.costs }, log: [...s.nursery.log] } : null,
    ledger: s.ledger.map((e) => ({ ...e })),
    loans: s.loans.map((l) => ({ ...l })),
    assets: s.assets.map((a) => ({ ...a })),
    weather: s.weather.map((w) => ({ ...w })),
    harvests: s.harvests.map((h) => ({ ...h })),
    sales: s.sales.map((v) => ({ ...v })),
    fertilizers: s.fertilizers.map((f) => ({ ...f })),
    pests: s.pests.map((p) => ({ ...p })),
    maintenances: s.maintenances.map((m) => ({ ...m })),
    events: s.events.map((e) => ({ ...e, options: e.options.map((o) => ({ ...o })) })),
    replantings: s.replantings.map((r) => ({ ...r })),
    history: s.history.map((h) => ({ ...h })),
    achievements: s.achievements.map((a) => ({ ...a })),
    milestones: (s.milestones ?? []).map((m) => ({ ...m })),
    stats: { ...s.stats },
    logs: s.logs.map((l) => ({ ...l })),
    lastSummary: [...s.lastSummary],
  };
}

function log(s: GameState, text: string, kind: 'info' | 'warn' | 'good' | 'event' = 'info') {
  s.logs.unshift({ date: s.date, text, kind });
  if (s.logs.length > 300) s.logs.length = 300;
  s.lastSummary.push(text);
  if (s.lastSummary.length > 40) s.lastSummary.shift();
}

/**
 * Catat penyelesaian tahap. `key` mencegah notifikasi ganda bila aksi
 * diulang atau bulan dilewati berkali-kali pada percepatan 100×.
 */
function milestone(
  s: GameState, kind: MilestoneKind, title: string, detail: string,
  icon = '✅', key = `${kind}:${title}`,
) {
  if (!s.milestones) s.milestones = [];
  if (s.milestones.some((m) => m.key === key)) return;
  s.milestones.push({
    id: `ms-${String(s.milestones.length + 1).padStart(4, '0')}`,
    key, date: s.date, monthIndex: s.monthIndex, kind, title, detail, icon,
  });
}

function charge(s: GameState, category: LedgerCategory, account: string, amount: number, description: string, blockId?: string) {
  if (!(amount > 0)) return;
  // Kas dan buku besar memakai angka bulat yang SAMA. Jika kas memakai nilai
  // desimal sementara ledger dibulatkan, ringkasan keuangan tidak akan cocok.
  const value = Math.round(amount);
  s.ledger.push({
    id: uid('tx'), date: s.date, monthIndex: s.monthIndex, category, account,
    amount: value, description, blockId,
  });
  s.cash -= value;
  s.stats.totalCost += value;
  if (category === 'investasi' || category === 'aset') s.stats.totalInvestment += value;
}

function income(s: GameState, account: string, amount: number, description: string) {
  if (!(amount > 0)) return;
  const value = Math.round(amount);
  s.ledger.push({
    id: uid('tx'), date: s.date, monthIndex: s.monthIndex, category: 'pendapatan', account,
    amount: value, description,
  });
  s.cash += value;
  s.stats.totalRevenue += value;
}

function makeBlocks(profile: EstateProfile): LandBlock[] {
  const pop = calculatePopulation(profile);
  const count = clamp(Math.ceil(profile.areaHa / 2), 1, 10);
  const per = profile.areaHa / count;
  // Blok konservasi tidak ditanami; populasi target dibagi rata ke blok sisanya.
  // Sisa pembagian didistribusikan satu per satu agar total pohon persis sama
  // dengan populasi hasil calculatePopulation (tidak ada pohon yang "hilang").
  const conservationIndex = count > 1 ? count - 1 : -1;
  const plantable = count - (conservationIndex >= 0 ? 1 : 0);
  const base = Math.floor(pop.totalPalms / plantable);
  const remainder = pop.totalPalms % plantable;
  return Array.from({ length: count }, (_, i) => ({
    id: `block_${i + 1}`,
    number: i + 1,
    areaHa: Math.round(per * 100) / 100,
    soilTypeId: profile.soilTypeId,
    varietyId: profile.varietyId,
    cellCount: i === conservationIndex ? 0 : base + (i < remainder ? 1 : 0),
    drainageQuality: profile.drainPct >= 3 ? 0.78 : 0.55,
    conservation: i === conservationIndex,
    health: 1,
  }));
}

/**
 * Seed permainan diturunkan dari identitas kebun agar dua sesi dengan profil
 * yang sama benar-benar deterministik. Override seed dipakai eksperimen/tes.
 */
export function gameSeed(profile: EstateProfile): number {
  const key = `${profile.name}|${profile.startYear}|${profile.areaHa}|${profile.soilTypeId}|${profile.climateRegionId}|${profile.varietyId}`;
  return Array.from(key).reduce((h, c) => hashSeed(h, c.charCodeAt(0)), 2166136261);
}

export function createGame(profile: EstateProfile, settings: SimulationSettings = DEFAULT_SETTINGS, seedOverride?: number): GameState {
  const p = { ...profile };
  const blocks = makeBlocks(p);
  const stamp = nowStamp();
  const s: GameState = {
    version: 1,
    id: uid('game'), createdAt: stamp, updatedAt: stamp,
    profile: p, blocks, palms: [], cycles: [], nursery: null,
    date: STARTPOINT(p), dayIndex: 0, monthIndex: 0,
    rngSeed: seedOverride ?? gameSeed(p),
    phase: 'planning', ledger: [], loans: [], assets: [], weather: [],
    harvests: [], sales: [], fertilizers: [], pests: [], maintenances: [], events: [],
    replantings: [], history: [], achievements: [], milestones: [], settings: { ...settings },
    stockKg: 0, cash: p.initialCapital, marketShock: 1, acknowledgedSuitability: false,
    generation: 1,
    stats: { totalHarvestKg: 0, totalRevenue: 0, totalCost: 0, totalInvestment: 0, bunches: 0, deadPalms: 0 },
    logs: [{ date: STARTPOINT(p), text: `Kebun ${p.name} dibuat. Luas ${p.areaHa} ha, modal ${p.initialCapital.toLocaleString('id-ID')}.`, kind: 'good' }],
    lastSummary: [],
  };
  milestone(s, 'fase', 'Wizard selesai', `Kebun ${p.name} (${p.areaHa} ha) siap dipersiapkan.`, '🌱', 'wizard');
  return s;
}

export function prepareLand(state: GameState): GameState {
  const s = draft(state);
  if (s.phase !== 'planning') return state;
  const cost = s.profile.areaHa * s.settings.landPreparationCostPerHa;
  charge(s, 'investasi', 'Persiapan lahan', cost,
    'Survei, analisis tanah, lubang tanam, tanaman penutup, jalan dan parit');
  s.phase = 'land-prep';
  log(s, `Persiapan lahan selesai. Biaya ${cost.toLocaleString('id-ID')}.`, 'good');
  milestone(s, 'fase', 'Persiapan lahan selesai',
    `${s.blocks.length} blok siap, ${s.blocks.filter((b) => b.conservation).length} blok konservasi tidak ditanam.`, '🗺️', 'phase-land-prep');
  s.updatedAt = nowStamp();
  return s;
}

export function acknowledgeSuitability(state: GameState): GameState {
  const s = draft(state);
  s.acknowledgedSuitability = true;
  log(s, 'Peringatan kesesuaian lahan telah dibaca dan dipahami.', 'warn');
  milestone(s, 'fase', 'Peringatan lahan diakui',
    'Risiko kesesuaian S3/N dan catatan konservasi telah dibaca sebelum penanaman.', '⚠️', 'suitability-ack');
  return s;
}

export function startNursery(state: GameState, varietyId: string): GameState {
  const s = draft(state);
  if (s.nursery || s.palms.length > 0) return state;
  const need = calculatePopulation(s.profile).seedlingsNeeded;
  const cost = need * (s.settings.seedPrice * 0.35 + s.settings.nurseryCostPerSeed);
  charge(s, 'investasi', 'Pembibitan', cost, `Penerimaan ${need} kecambah varietas ${varietyById(varietyId).name}`);
  s.nursery = {
    id: uid('nursery'), varietyId, seeds: need, preGerminated: 0, preStageDays: 0, mainStageDays: 0,
    healthy: 0, attention: 0, failed: 0, culled: 0, ready: 0,
    costs: { media: need * 1200, labor: need * 2200, fertilizer: need * 900, care: need * 800, transport: need * 500 },
    startedOn: s.date, log: ['Kecambah diterima. Tahap pre-nursery dimulai.'],
  };
  s.phase = 'nursery';
  log(s, `Pembibitan dimulai dengan ${need} kecambah.`, 'good');
  milestone(s, 'pembibitan', 'Pre-nursery dimulai', `${need} kecambah diterima dan ditanam pada media.`, '🌱', 'nursery-start');
  s.updatedAt = nowStamp();
  return s;
}

export type NurseryAction = 'tanam-pre' | 'siram' | 'pupuk-pre' | 'pindah-main' | 'rawat-main' | 'seleksi';

export function tendNursery(state: GameState, action: NurseryAction): GameState {
  const s = draft(state);
  const n = s.nursery;
  if (!n) return state;
  const rnd = mulberry32(hashSeed(s.rngSeed, s.dayIndex + n.preStageDays + n.mainStageDays + action.length * 31));
  const variety = varietyById(n.varietyId);
  const daysMap: Record<NurseryAction, number> = {
    'tanam-pre': 14, siram: 14, 'pupuk-pre': 21, 'pindah-main': 60, 'rawat-main': 45, seleksi: 30,
  };
  const days = daysMap[action];
  s.date = addDays(s.date, days);
  s.dayIndex += days;
  // Jaga indeks bulan tetap selaras dengan tanggal. Tanpa ini, tick bulanan
  // pertama akan mengembalikan tanggal ke awal bulan yang lebih awal sehingga
  // umur tanaman menjadi negatif dan panen tertunda beberapa bulan.
  s.monthIndex = Math.max(s.monthIndex, diffMonths(STARTPOINT(s.profile), s.date));

  if (action === 'tanam-pre') {
    n.preStageDays += days;
    n.preGerminated = Math.round(n.seeds * (0.88 + rnd() * 0.08));
    n.healthy = n.preGerminated;
    n.log.push(`${n.preGerminated} kecambah ditanam pada media pre-nursery.`);
  } else if (action === 'siram' || action === 'pupuk-pre') {
    n.preStageDays += days;
    const cost = action === 'siram' ? n.seeds * 260 : n.seeds * 420;
    charge(s, 'investasi', 'Pembibitan', cost, action === 'siram' ? 'Penyiraman pembibitan' : 'Pemupukan pre-nursery');
    const loss = Math.round(n.healthy * (action === 'siram' ? 0.01 + rnd() * 0.02 : 0.015 + rnd() * 0.025));
    n.failed += loss; n.healthy -= loss;
    n.log.push(`${action === 'siram' ? 'Penyiraman' : 'Pemupukan'} pre-nursery: ${loss} bibit gagal.`);
  } else if (action === 'pindah-main') {
    n.mainStageDays += days;
    n.culled += Math.round(n.healthy * (0.04 + rnd() * 0.04));
    n.healthy -= Math.round(n.healthy * 0.03);
    n.attention = Math.round(n.healthy * 0.12);
    charge(s, 'investasi', 'Pembibitan', n.seeds * 380, 'Pemindahan bibit ke main nursery');
    n.log.push('Bibit dipindahkan ke main nursery; bibit abnormal mulai diseleksi.');
  } else if (action === 'rawat-main') {
    n.mainStageDays += days;
    const loss = Math.round(n.healthy * (0.01 + rnd() * 0.03));
    n.failed += loss; n.healthy -= loss;
    charge(s, 'investasi', 'Pembibitan', n.seeds * 540, 'Perawatan dan pemupukan main nursery');
    n.log.push(`Perawatan main nursery: ${loss} bibit gagal tumbuh.`);
  } else {
    n.mainStageDays += days;
    n.culled += Math.round(n.attention * 0.35);
    n.attention = Math.round(n.attention * 0.5);
    n.ready = n.healthy + n.attention;
    n.log.push(`Seleksi akhir: ${n.ready} bibit siap tanam, ${n.failed} gagal, ${n.culled} afkir.`);
  }
  log(s, `Pembibitan: ${action} selesai. Sehat ${n.healthy}, perhatian ${n.attention}, gagal ${n.failed}, siap tanam ${n.ready}.`, 'info');
  const done: Record<NurseryAction, { title: string; detail: string; icon: string }> = {
    'tanam-pre': { title: 'Penanaman pre-nursery selesai', detail: `${n.preGerminated} kecambah bertumbuh.`, icon: '🌱' },
    siram: { title: 'Penyiraman pre-nursery selesai', detail: `${n.healthy} bibit sehat, ${n.failed} gagal.`, icon: '💧' },
    'pupuk-pre': { title: 'Pemupukan pre-nursery selesai', detail: `Hara dasar terpenuhi; ${n.healthy} bibit sehat.`, icon: '🧪' },
    'pindah-main': { title: 'Fase pre-nursery selesai', detail: `${n.healthy} bibit dipindahkan ke main nursery.`, icon: '🚚' },
    'rawat-main': { title: 'Perawatan main nursery selesai', detail: `${n.healthy} bibit sehat, ${n.failed} gagal.`, icon: '🌿' },
    seleksi: { title: 'Seleksi bibit selesai', detail: `${n.ready} bibit siap tanam, ${n.culled} afkir.`, icon: '✅' },
  };
  const d = done[action];
  milestone(s, 'pembibitan', d.title, d.detail, d.icon, `nursery-${action}`);
  s.updatedAt = nowStamp();
  return s;
}

export function plantSeedlings(state: GameState): GameState {
  const s = draft(state);
  if (s.palms.length > 0 || !['land-prep', 'nursery'].includes(s.phase)) return state;
  const pop = calculatePopulation(s.profile);
  const available = s.nursery?.ready ?? 0;
  const toPlant = pop.totalPalms;
  if (available < toPlant) {
    const buy = toPlant - available;
    charge(s, 'investasi', 'Pembelian bibit', buy * s.settings.seedPrice,
      `Pembelian ${buy} bibit siap tanam (asumsi simulasi)`);
    log(s, `${buy} bibit dibeli karena hasil pembibitan belum cukup.`, 'warn');
  }
  const rnd = mulberry32(hashSeed(s.rngSeed, 4242));
  const cycleId = uid('cycle');
  const palms: Palm[] = [];
  let idx = 0;
  for (const b of s.blocks) {
    const count = Math.min(b.cellCount, toPlant - idx);
    for (let c = 0; c < count; c++) {
      const healthScore = clamp(0.86 + rnd() * 0.14, 0, 1);
      palms.push({
        id: `P${String(++idx).padStart(5, '0')}`, blockId: b.id, cell: c + 1,
        varietyId: b.varietyId, soilTypeId: b.soilTypeId, plantedOn: s.date,
        cycleId, generation: s.generation,
        health: healthStatus(healthScore), healthScore, heightM: 0.15,
        stage: 'bibit', cumulativeKg: 0, lastHarvestMonth: null, stress: 0,
      });
    }
    b.cellCount = count;
  }
  s.palms = palms;
  const labor = s.profile.areaHa * s.settings.harvestLaborPerHa * s.settings.laborWage * 4;
  const transport = s.profile.areaHa * s.settings.transportCostPerKm * 60;
  charge(s, 'investasi', 'Penanaman', labor + transport, 'Tenaga kerja dan transportasi penanaman');
  s.cycles.push({
    id: cycleId, generation: s.generation, startedOn: s.date, endedOn: null,
    varietyIds: [...new Set(s.blocks.map((b) => b.varietyId))], plantedPalms: palms.length,
    reason: s.generation === 1 ? 'Penanaman awal' : 'Replanting',
  });
  s.phase = 'planted';
  s.nursery = null;
  log(s, `Penanaman selesai: ${palms.length} pohon, populasi ${pop.netPalmsPerHa} pohon/ha.`, 'good');
  milestone(s, 'fase', 'Penanaman selesai',
    `${palms.length} pohon generasi ${s.generation} ditanam pada ${s.blocks.length} blok.`, '🌳', `planting-gen-${s.generation}`);
  s.updatedAt = nowStamp();
  return s;
}

export function applyFertilizer(state: GameState, blockId: string, type: string, dosePerHa?: number): GameState {
  const s = draft(state);
  const b = s.blocks.find((x) => x.id === blockId);
  if (!b || !s.palms.length) return state;
  const soil = soilById(b.soilTypeId);
  const base = dosePerHa ?? s.settings.fertilizerDoses[type] ?? 100;
  const pHFactor = soil.ph < 5.5 && type === 'Dolomit' ? 1.4 : 1;
  const dose = base * pHFactor;
  const kg = fertilizerNeed(b.areaHa, dose, 0.92);
  const price = s.settings.fertilizerPrices[type] ?? 5000;
  const cost = kg * price + b.areaHa * s.settings.laborWage * 0.35;
  charge(s, 'operasional', 'Pupuk', cost, `${type} ${dose} kg/ha pada Blok ${b.number}`, b.id);
  const efficiency = clamp(s.settings.fertilizerEfficiency * (0.8 + soil.fertility * 0.25), 0.3, 0.95);
  s.fertilizers.push({ id: uid('fert'), date: s.date, blockId, type, kgPerHa: dose, totalKg: kg, cost, efficiency });
  b.health = clamp(b.health + efficiency * 0.02, 0, 1);
  log(s, `Pemupukan ${type} pada Blok ${b.number}: ${kg.toFixed(0)} kg, biaya ${Math.round(cost).toLocaleString('id-ID')}.`, 'good');
  s.updatedAt = nowStamp();
  return s;
}

export function performMaintenance(state: GameState, activity: string, blockId?: string, customCost?: number): GameState {
  const s = draft(state);
  const cost = customCost ?? s.settings.maintenanceCost;
  charge(s, 'operasional', 'Pemeliharaan', cost, activity, blockId);
  s.maintenances.push({ id: uid('maint'), date: s.date, activity, blockId, cost, note: 'Dicatat dari aksi pengguna' });
  if (blockId) {
    const b = s.blocks.find((x) => x.id === blockId);
    if (b) b.health = clamp(b.health + 0.015, 0, 1);
  }
  log(s, `Pemeliharaan: ${activity} (${Math.round(cost).toLocaleString('id-ID')}).`);
  s.updatedAt = nowStamp();
  return s;
}

export function treatPest(state: GameState, pestId: string): GameState {
  const s = draft(state);
  const p = s.pests.find((x) => x.id === pestId);
  if (!p || p.resolved) return state;
  const cost = Math.round(p.cost * 0.8);
  charge(s, 'operasional', 'Pengendalian OPT', cost, `Pengendalian ${p.pest} pada Blok ${s.blocks.find((b) => b.id === p.blockId)?.number ?? '-'}`, p.blockId);
  p.resolved = true;
  const b = s.blocks.find((x) => x.id === p.blockId);
  if (b) b.health = clamp(b.health + p.recovery * 0.1, 0, 1);
  for (const palm of s.palms) {
    if (palm.blockId === p.blockId && palm.healthScore > 0.05) {
      palm.healthScore = clamp(palm.healthScore + p.recovery * 0.12, 0, 1);
      palm.stress = clamp(palm.stress - 0.08, 0, 1);
      palm.health = healthStatus(palm.healthScore);
    }
  }
  log(s, `Pengendalian ${p.pest} selesai. Pemulihan bertahap, bukan sembuh instan.`, 'good');
  s.updatedAt = nowStamp();
  return s;
}

export function harvestBlockNow(state: GameState, blockId: string): GameState {
  const s = draft(state);
  const b = s.blocks.find((x) => x.id === blockId);
  if (!b || !s.palms.length) return state;
  const climate = climateById(s.profile.climateRegionId);
  const w = s.weather[s.weather.length - 1] ?? generateWeather(climate, s.rngSeed, s.monthIndex, STARTPOINT(s.profile));
  return runHarvest(s, b, w, climate, mulberry32(hashSeed(s.rngSeed, s.monthIndex + 17)));
}

function runHarvest(s: GameState, b: LandBlock, w: WeatherRecord, climate: ReturnType<typeof climateById>, rnd: () => number): GameState {
  const palms = s.palms.filter((p) => p.blockId === b.id && p.healthScore > 0.05);
  if (!palms.length) return s;
  const nutrientStatus = fertilizerStatus(s, b.id);
  const water = waterFactor(w, climate, b.drainageQuality);
  let tbs = 0;
  let bunches = 0;
  let weights = 0;
  let ripe = 0, raw = 0, overripe = 0;
  for (const p of palms) {
    const variety = varietyById(p.varietyId);
    const age = Math.max(0, diffMonths(p.plantedOn ?? s.date, s.date));
    if (age < variety.firstHarvestMonths) continue;
    const y = estimateYield({
      ageMonths: age, variety, soil: soilById(p.soilTypeId), healthScore: p.healthScore,
      stress: p.stress, nutrientStatus, waterFactor: water,
      harvestEfficiency: w.rainyDays > 20 ? 0.82 : 0.97,
      productivityFactor: s.settings.productivityFactor, lossRate: 0,
      palmsPerHa: s.blocks.reduce((sum, x) => sum + x.cellCount, 0) / Math.max(0.01, s.profile.areaHa),
    }, Number(s.date.slice(5, 7)) - 1, climate.dryMonths);
    const individual = y.monthlyKgPerPalm * (0.82 + rnd() * 0.36);
    p.cumulativeKg += individual;
    p.lastHarvestMonth = s.monthIndex;
    tbs += individual;
    const palmBunches = y.bunches * (0.85 + rnd() * 0.3);
    bunches += palmBunches;
    // Berat rata-rata harus tertimbang oleh jumlah tandan, bukan dijumlahkan
    // sekali per pohon (if not, 18 kg/tandan bisa tampak sebagai ratusan kg).
    weights += y.avgBunchWeightKg * palmBunches * (0.9 + rnd() * 0.2);
    ripe += individual * 0.78; raw += individual * 0.12; overripe += individual * 0.1;
  }
  if (tbs <= 0) return s;
  const lossKg = tbs * s.settings.harvestLossRate * (0.8 + rnd() * 0.4);
  const net = tbs - lossKg;
  const method = s.settings.harvestMethod;
  const costPerKg = method === 'borongan' ? 95 : method === 'tenaga-kerja' ? 125 : 70;
  const cost = net * costPerKg + b.areaHa * s.settings.laborWage * 0.15;
  charge(s, 'operasional', 'Panen', cost, `Panen Blok ${b.number} (${method})`, b.id);
  s.harvests.push({
    id: uid('harvest'), date: s.date, monthIndex: s.monthIndex, blockId: b.id,
    bunches: Math.round(bunches), avgBunchKg: Math.round((weights / Math.max(1, bunches)) * 100) / 100,
    tbsKg: Math.round(net), lossKg: Math.round(lossKg), laborers: Math.max(1, Math.round(b.areaHa * s.settings.harvestLaborPerHa)),
    method, cost: Math.round(cost),
    ripePct: Math.round((ripe / tbs) * 100), rawPct: Math.round((raw / tbs) * 100), overripePct: Math.round((overripe / tbs) * 100),
    looseFruitsKg: Math.round(lossKg * 0.35),
  });
  s.stockKg += net;
  s.stats.totalHarvestKg += net;
  s.stats.bunches += bunches;
  milestone(s, 'panen', 'Panen pertama berhasil',
    `${Math.round(net).toLocaleString('id-ID')} kg TBS dari Blok ${b.number} masuk stok (metode ${method}).`,
    '🧺', `harvest-first-gen-${s.generation}`);
  return s;
}

function fertilizerStatus(s: GameState, blockId: string): number {
  const recent = s.fertilizers.filter((f) => f.blockId === blockId && s.monthIndex - monthIndexFrom(STARTPOINT(s.profile), f.date) <= 12);
  if (!recent.length) return 0.45;
  const kg = recent.reduce((a, f) => a + f.efficiency * Math.min(1, f.kgPerHa / 180), 0);
  return clamp(0.55 + kg * 0.12, 0.4, 1);
}

export function sellTBS(state: GameState, kg: number, buyer?: 'pabrik' | 'pengepul' | 'independen', manualPrice?: number): GameState {
  const s = draft(state);
  const amount = Math.min(kg, s.stockKg);
  if (amount <= 0) return state;
  const b = buyer ?? s.settings.buyer;
  const base = s.settings.priceMode === 'manual' ? (manualPrice ?? s.settings.manualPrice) : currentPrice(s);
  const buyerFactor = b === 'pabrik' ? 1 : b === 'pengepul' ? 0.94 : 0.89;
  const age = s.palms.length ? Math.max(...s.palms.slice(0, 300).map((p) => diffMonths(p.plantedOn ?? s.date, s.date))) : 0;
  const qualityFactor = age > 0 && age < 42 ? 0.94 : age > 240 ? 0.92 : 1;
  const price = Math.max(100, base * buyerFactor * qualityFactor * s.marketShock);
  const gross = amount * price;
  const deduction = gross * (b === 'pabrik' ? 0.02 : 0.035);
  const transport = amount * 0.035 + s.profile.areaHa * s.settings.transportCostPerKm * 0.5;
  income(s, 'Penjualan TBS', gross - deduction, `Penjualan ${Math.round(amount)} kg ke ${b}`);
  charge(s, 'operasional', 'Transportasi TBS', transport, `Angkut ${Math.round(amount)} kg ke ${b}`);
  s.sales.push({
    id: uid('sale'), date: s.date, monthIndex: s.monthIndex, buyer: b, kg: amount,
    pricePerKg: Math.round(price), gross: Math.round(gross), transport: Math.round(transport),
    deduction: Math.round(deduction), net: Math.round(gross - deduction - transport),
  });
  s.stockKg -= amount;
  log(s, `Penjualan ${Math.round(amount)} kg @ ${Math.round(price)}. Pendapatan bersih ${Math.round(gross - deduction - transport).toLocaleString('id-ID')}.`, 'good');
  milestone(s, 'keuangan', 'Penjualan pertama berhasil',
    `${Math.round(amount).toLocaleString('id-ID')} kg ke ${b} @ ${Math.round(price).toLocaleString('id-ID')}/kg.`,
    '💰', `sale-first-gen-${s.generation}`);
  s.updatedAt = nowStamp();
  return s;
}

export function currentPrice(s: GameState): number {
  if (s.settings.priceMode === 'manual') return s.settings.manualPrice;
  if (s.settings.priceMode === 'tetap') return s.settings.tbsPrice;
  const rnd = mulberry32(hashSeed(s.rngSeed, s.monthIndex + 991));
  const season = 1 + 0.07 * Math.sin(s.monthIndex / 3);
  const drift = Math.pow(1 + s.settings.inflation * 0.35, s.monthIndex / 12);
  return Math.max(200, s.settings.tbsPrice * season * drift * (0.92 + rnd() * 0.16) * s.marketShock);
}

export function takeLoan(state: GameState, principal: number, source: string, annualRate?: number, termMonths?: number): GameState {
  const s = draft(state);
  const admin = principal * 0.01;
  s.loans.push({
    id: uid('loan'), source, principal, outstanding: principal,
    annualRate: annualRate ?? s.settings.interestRate,
    termMonths: termMonths ?? s.settings.loanTermMonths, paidMonths: 0,
    adminFee: admin, startedOn: s.date, active: true,
  });
  // Pencairan pokok wajib tercatat sebagai arus kas masuk kategori pinjaman,
  // jika tidak, ringkasan keuangan tidak akan pernah cocok dengan saldo kas.
  s.ledger.push({
    id: uid('tx'), date: s.date, monthIndex: s.monthIndex, category: 'pinjaman',
    account: source, amount: Math.round(principal), description: `Pencairan pinjaman ${source}`,
  });
  charge(s, 'lainnya', 'Biaya administrasi pinjaman', admin, `Biaya admin ${source}`);
  s.cash += Math.round(principal);
  log(s, `Pinjaman ${source} ${Math.round(principal).toLocaleString('id-ID')} diterima.`, 'good');
  s.updatedAt = nowStamp();
  return s;
}

export function repayLoan(state: GameState, loanId: string, amount?: number): GameState {
  const s = draft(state);
  const l = s.loans.find((x) => x.id === loanId);
  if (!l || !l.active) return state;
  const pay = Math.min(l.outstanding, amount ?? l.outstanding);
  if (pay > s.cash) { log(s, 'Saldo kas tidak cukup untuk melunasi pinjaman.', 'warn'); return s; }
  charge(s, 'angsuran', 'Pokok pinjaman', pay, `Angsuran ${l.source}`);
  l.outstanding -= pay;
  if (l.outstanding <= 0.5) { l.active = false; log(s, `Pinjaman ${l.source} lunas.`, 'good'); }
  s.updatedAt = nowStamp();
  return s;
}

export function decideEvent(state: GameState, eventId: string, optionId: string): GameState {
  const s = draft(state);
  const ev = s.events.find((e) => e.id === eventId);
  if (!ev || ev.resolved) return state;
  const opt = ev.options.find((o) => o.id === optionId);
  if (!opt) return state;
  ev.chosenOptionId = optionId;
  ev.resolved = true;
  if (opt.cost > 0) {
    charge(s, 'operasional', 'Respons event', opt.cost, `${ev.title} → ${opt.label}`);
  }
  if (ev.type === 'harga_turun') s.marketShock = clamp(s.marketShock * (optionId === 'a' ? 0.86 : optionId === 'b' ? 0.94 : 0.9), 0.6, 1.5);
  if (ev.type === 'harga_naik') s.marketShock = clamp(s.marketShock * (optionId === 'a' ? 1.12 : 1.06), 0.6, 1.5);
  if (ev.type === 'kerusakan_jalan') s.blocks.forEach((b) => { if (optionId === 'a') b.drainageQuality = clamp(b.drainageQuality + 0.08, 0, 1); });
  if (ev.type === 'serangan_hama' && optionId === 'a') {
    const p = s.pests.find((x) => !x.resolved);
    if (p) return treatPest(s, p.id);
  }
  log(s, `Keputusan: ${ev.title} → ${opt.label}. ${opt.effect}`, 'event');
  s.updatedAt = nowStamp();
  return s;
}

export interface ReplantProjection {
  keepNetPresent: number;
  replantNetPresent: number;
  delayNetPresent: number;
  cost: number;
  recommendation: 'replant' | 'tunda' | 'pertahankan';
  explanation: string;
}

export function projectReplanting(state: GameState): ReplantProjection {
  const age = state.palms.length ? diffMonths(state.palms[0].plantedOn ?? state.date, state.date) : 0;
  const area = state.profile.areaHa;
  const price = currentPrice(state);
  const recentYield = state.history.slice(-12).reduce((a, h) => a + h.productionKg, 0);
  const annualTon = recentYield / 1000 || 12 * area;
  const cost = area * state.settings.replantCostPerHa;
  const futureKeep = annualTon * price * 5 * 0.82;
  const futureReplant = annualTon * price * 5 * 1.05 * 0.55;
  const futureDelay = annualTon * price * 3 * 0.78;
  const best = Math.max(futureKeep, futureReplant, futureDelay);
  return {
    keepNetPresent: futureKeep, replantNetPresent: futureReplant - cost, delayNetPresent: futureDelay,
    cost,
    recommendation: age < 180 ? 'tunda' : best === futureReplant ? 'replant' : best === futureDelay ? 'tunda' : 'pertahankan',
    explanation: age < 180
      ? 'Tanaman masih muda; menunda replanting memberi waktu pengembalian investasi.'
      : best === futureReplant
        ? 'Nilai ekonomi generasi baru (setelah dikurangi biaya replanting) lebih tinggi.'
        : best === futureDelay
          ? 'Menunda 2–3 tahun masih lebih menguntungkan dengan penurunan produksi bertahap.'
          : 'Tanaman tua masih memberikan arus kas terbaik jika biaya panen terkendali.',
  };
}

export function replant(state: GameState, decision: 'replant' | 'tunda' | 'pertahankan'): GameState {
  const s = draft(state);
  const proj = projectReplanting(s);
  const age = s.palms.length ? diffMonths(s.palms[0].plantedOn ?? s.date, s.date) : 0;
  const oldYield = s.history.slice(-12).reduce((a, h) => a + h.productionKg, 0) / 1000 / Math.max(0.01, s.profile.areaHa);
  s.replantings.push({
    id: uid('replant'), date: s.date, ageMonths: age, oldYieldTonPerHa: Math.round(oldYield * 100) / 100,
    projectedKeep: Math.round(proj.keepNetPresent), projectedReplant: Math.round(proj.replantNetPresent),
    cost: Math.round(proj.cost), decision, generation: s.generation, nextGeneration: s.generation + 1,
  });
  if (decision !== 'replant') {
    log(s, `Evaluasi replanting: ${decision}. Tidak ada biaya peremajaan.`, 'warn');
    milestone(s, 'generasi', 'Evaluasi replanting selesai',
      decision === 'tunda' ? 'Peremajaan ditunda; tanaman lama tetap dipertahankan.' : 'Tanaman lama dipertahankan.',
      '⏸️', `replant-eval-${s.date}`);
    s.updatedAt = nowStamp();
    return s;
  }
  if (s.cash < proj.cost) {
    log(s, `Dana replanting tidak cukup (butuh ${Math.round(proj.cost).toLocaleString('id-ID')}).`, 'warn');
    return s;
  }
  charge(s, 'investasi', 'Replanting', proj.cost, `Peremajaan kebun generasi ${s.generation + 1}`);
  const last = s.cycles[s.cycles.length - 1];
  if (last) last.endedOn = s.date;
  const rnd = mulberry32(hashSeed(s.rngSeed, s.generation * 777));
  const newPalms: Palm[] = s.palms.map((p, i) => ({
    ...p,
    id: `P${String(i + 1).padStart(5, '0')}`,
    plantedOn: s.date, generation: s.generation + 1, cycleId: uid('cycle'),
    healthScore: clamp(0.88 + rnd() * 0.12, 0, 1), health: 'sehat',
    heightM: 0.15, stage: 'bibit', cumulativeKg: 0, lastHarvestMonth: null, stress: 0,
  }));
  s.palms = newPalms;
  s.cycles.push({
    id: newPalms[0]?.cycleId ?? uid('cycle'), generation: s.generation + 1,
    startedOn: s.date, endedOn: null,
    varietyIds: [...new Set(s.blocks.map((b) => b.varietyId))], plantedPalms: newPalms.length,
    reason: 'Replanting',
  });
  s.generation += 1;
  s.phase = 'planted';
  s.marketShock = 1;
  log(s, `Replanting selesai. Generasi ${s.generation} mulai tahap TBM.`, 'good');
  milestone(s, 'generasi', `Replanting selesai – generasi ${s.generation}`,
    `${newPalms.length} pohon baru ditanam dan siklus lama ditutup.`, '♻️', `replant-gen-${s.generation}`);
  s.updatedAt = nowStamp();
  return s;
}

/** Satu langkah bulan simulasi: cuaca, tanaman, hama, perawatan, panen, jual, keuangan. */
export function advanceMonth(state: GameState): GameState {
  let s = draft(state);
  s.monthIndex += 1;
  s.date = addMonths(STARTPOINT(s.profile), s.monthIndex);
  s.dayIndex = Math.round((new Date(`${s.date}T00:00:00Z`).getTime() - new Date(`${STARTPOINT(s.profile)}T00:00:00Z`).getTime()) / 86400000);
  if (s.phase !== 'planted' || !s.palms.length) {
    const climateIdle = climateById(s.profile.climateRegionId);
    const wIdle = generateWeather(climateIdle, s.rngSeed, s.monthIndex, STARTPOINT(s.profile), s.settings.rainfallFactor, s.weather[s.weather.length - 1]?.rainfallMm);
    s.weather.push(wIdle);
    log(s, `Bulan ${s.date.slice(0, 7)} berlalu. Kebun belum ditanami; tidak ada panen.`);
    s.updatedAt = nowStamp();
    return s;
  }
  const climate = climateById(s.profile.climateRegionId);
  const rnd = mulberry32(hashSeed(s.rngSeed, s.monthIndex + 101));
  const prev = s.weather[s.weather.length - 1];
  const w = generateWeather(climate, s.rngSeed, s.monthIndex, STARTPOINT(s.profile), s.settings.rainfallFactor, prev?.rainfallMm);
  s.weather.push(w);
  s.marketShock = clamp(1 + (s.marketShock - 1) * 0.75, 0.75, 1.35);

  // --- Pembaruan tanaman ---
  let healthy = 0, productive = 0;
  const palmsPerHa = s.palms.length / Math.max(0.01, s.profile.areaHa);
  const stageBefore = s.palms.find((p) => p.healthScore > 0.05)?.stage ?? s.palms[0]?.stage;
  for (const p of s.palms) {
    if (p.healthScore <= 0.05) continue;
    const variety = varietyById(p.varietyId);
    const soil = soilById(p.soilTypeId);
    const age = Math.max(0, diffMonths(p.plantedOn ?? s.date, s.date));
    const stressDelta = (w.drought ? 0.055 : 0) + (w.flood ? soil.floodingRisk * 0.06 : 0) + s.settings.pestPressure * 0.006;
    p.stress = clamp(p.stress + stressDelta - 0.02, 0, 1);
    const recovery = (w.drought || w.flood) ? 0 : 0.012;
    p.healthScore = clamp(p.healthScore + recovery - stressDelta * 0.4, 0, 1);
    const mortality = s.settings.mortalityRate / 12 * (1 + p.stress * 2) * (s.settings.mode === 'pemula' ? 0.4 : 1);
    if (rnd() < mortality) {
      p.healthScore = 0; p.health = 'mati'; s.stats.deadPalms += 1;
      continue;
    }
    p.health = healthStatus(p.healthScore);
    p.heightM = palmHeight(age, variety, p.healthScore);
    p.stage = stageForAge(age, variety.firstHarvestMonths);
    if (p.healthScore >= 0.72) healthy += 1;
    if (age >= variety.firstHarvestMonths) productive += 1;
  }
  const stageAfter = s.palms.find((p) => p.healthScore > 0.05)?.stage ?? s.palms[0]?.stage;
  if (stageBefore && stageAfter && stageAfter !== stageBefore) {
    const sample = s.palms.find((p) => p.healthScore > 0.05) ?? s.palms[0];
    const age = sample ? Math.max(0, diffMonths(sample.plantedOn ?? s.date, s.date)) : 0;
    milestone(s, 'tanaman', `Tahap ${stageLabel[stageAfter]} tercapai`,
      `Tanaman generasi ${s.generation} berumur ${age} bulan. Pantau kebutuhan hara dan air.`,
      stageAfter === 'replanting' ? '♻️' : '🌳', `stage-${stageAfter}-gen-${s.generation}`);
  }

  // --- Hama & penyakit ---
  const pestChance = s.settings.pestPressure * (0.02 + (climate.humidity / 100) * 0.02) * (w.drought ? 1.4 : 1);
  if (s.palms.length && rnd() < pestChance) {
    const pests = ['Ulat pemakan daun', 'Ulat api', 'Kumbang tanduk', 'Tikus', 'Ganoderma', 'Busuk pangkal batang'];
    const pest = pests[Math.floor(rnd() * pests.length)];
    const b = s.blocks[Math.floor(rnd() * s.blocks.length)];
    const severity = clamp(0.15 + rnd() * 0.55 * s.settings.diseaseSpread, 0.05, 0.95);
    const cost = b.areaHa * (350000 + severity * 1200000);
    const record = {
      id: uid('pest'), date: s.date, blockId: b.id, pest, severity,
      symptoms: pest === 'Ganoderma' ? 'Jamur merah di pangkal batang, daun menguning' :
        pest === 'Ulat pemakan daun' ? 'Daun robek/berlubang, kotoran ulat' :
          pest === 'Tikus' ? 'Lubang sarang dan tandan dimakan' : 'Pangkal batang berubah warna / mengeluarkan cairan',
      cost, recovery: clamp(0.45 - severity * 0.25, 0.15, 0.5), resolved: false,
    };
    s.pests.push(record);
    for (const p of s.palms) {
      if (p.blockId === b.id && p.healthScore > 0.05) {
        p.healthScore = clamp(p.healthScore - severity * 0.16, 0, 1);
        p.stress = clamp(p.stress + severity * 0.12, 0, 1);
        p.health = healthStatus(p.healthScore);
      }
    }
    log(s, `Serangan ${pest} terdeteksi di Blok ${b.number}, tingkat ${(severity * 100).toFixed(0)}%.`, 'warn');
    if (s.settings.autoPestControl && s.cash > cost) {
      // treatPest bekerja pada draft baru; hasilnya WAJIB ditugaskan kembali
      // agar biaya, status OPT, dan pemulihan tanaman tidak hilang.
      s = treatPest(s, record.id);
    }
  }

  // --- Pemupukan otomatis sesuai jadwal & umur ---
  if (s.settings.autoFertilize && [2, 5, 8, 11].includes(Number(s.date.slice(5, 7)))) {
    for (const b of s.blocks) {
      const sample = s.palms.find((p) => p.blockId === b.id);
      const age = sample ? diffMonths(sample.plantedOn ?? s.date, s.date) : 0;
      const types = age < 36 ? ['Urea', 'SP-36', 'KCl'] : ['Urea', 'ZA', 'KCl', 'Borat'];
      for (const t of types) s = applyFertilizer(s, b.id, t);
    }
  }

  // --- Pemeliharaan rutin & administrasi ---
  const routine = s.settings.maintenanceCost * s.profile.areaHa * (1 + s.settings.inflation * (s.monthIndex / 12));
  charge(s, 'operasional', 'Pemeliharaan rutin', routine, 'Jalan, parit, piringan dan administrasi kebun');

  // --- Panen ---
  let monthProduction = 0;
  let monthBunches = 0;
  for (const b of s.blocks) {
    const before = s.harvests.length;
    runHarvest(s, b, w, climate, mulberry32(hashSeed(s.rngSeed, s.monthIndex * 31 + b.number)));
    const hv = s.harvests[before];
    if (hv) { monthProduction += hv.tbsKg; monthBunches += hv.bunches; }
  }

  // --- Penjualan otomatis ---
  if (s.settings.autoSell && s.stockKg > 0) s = sellTBS(s, s.stockKg);

  // --- Pinjaman: bunga + angsuran ---
  for (const l of s.loans) {
    if (!l.active) continue;
    const interest = l.outstanding * (l.annualRate / 12);
    charge(s, 'bunga', 'Bunga pinjaman', interest, `Bunga ${l.source}`);
    const installment = l.principal / l.termMonths;
    if (s.cash > installment * 1.2 && l.paidMonths < l.termMonths) {
      charge(s, 'angsuran', 'Pokok pinjaman', installment, `Angsuran ${l.source}`);
      l.outstanding = Math.max(0, l.outstanding - installment);
      l.paidMonths += 1;
      if (l.outstanding <= 0.5) l.active = false;
    } else if (l.paidMonths < l.termMonths && s.monthIndex % 3 === 0) {
      log(s, `Peringatan: saldo kas tidak cukup untuk angsuran ${l.source}.`, 'warn');
    }
  }

  // --- Event lingkungan / ekonomi ---
  maybeCreateEvent(s, w, climate, rnd);

  // --- Ringkasan bulan ---
  // Pendapatan bulanan diambil dari buku besar agar tidak ada biaya angkut
  // yang dikurangi dua kali (sale.net sudah dikurangi transport).
  const monthRevenue = s.ledger
    .filter((x) => x.monthIndex === s.monthIndex && x.category === 'pendapatan')
    .reduce((a, x) => a + x.amount, 0);
  const monthCost = s.ledger.filter((x) => x.monthIndex === s.monthIndex && !['pendapatan', 'pinjaman'].includes(x.category))
    .reduce((a, x) => a + x.amount, 0);
  const price = currentPrice(s);
  s.history.push({
    monthIndex: s.monthIndex, date: s.date, rainfallMm: w.rainfallMm,
    productionKg: Math.round(monthProduction), bunches: Math.round(monthBunches),
    revenue: Math.round(monthRevenue), cost: Math.round(monthCost),
    profit: Math.round(monthRevenue - monthCost), cash: Math.round(s.cash),
    pricePerKg: Math.round(price),
    healthyPct: Math.round((healthy / Math.max(1, s.palms.length)) * 100),
    productivePalms: productive, ageMonths: s.palms.length ? diffMonths(s.palms[0].plantedOn ?? s.date, s.date) : 0,
  });
  checkAchievements(s);
  s.logs.unshift({
    date: s.date,
    text: `Bulan ${s.date.slice(0, 7)}: ${(monthProduction / 1000).toFixed(2)} t TBS, pendapatan ${Math.round(monthRevenue).toLocaleString('id-ID')}, kas ${Math.round(s.cash).toLocaleString('id-ID')}.`,
    kind: 'info',
  });
  if (s.logs.length > 300) s.logs.length = 300;
  s.updatedAt = nowStamp();
  return s;
}

function maybeCreateEvent(s: GameState, w: WeatherRecord, climate: ReturnType<typeof climateById>, rnd: () => number) {
  const pending = s.events.filter((e) => !e.resolved).length;
  if (pending >= 5 || rnd() > s.settings.eventFrequency * (s.settings.mode === 'pemula' ? 0.4 : 1)) return;
  const types = ['harga_turun', 'harga_naik', 'kekeringan', 'hujan', 'serangan_hama', 'tenaga_kerja', 'pupuk_naik', 'jalan_rusak', 'penjualan_tunda'];
  const weights = types.map((t) => {
    if (t === 'kekeringan') return w.drought ? 5 : 0.2;
    if (t === 'hujan') return w.flood ? 5 : w.rainfallMm > climate.rainfallMm / 8 ? 1.5 : 0.2;
    if (t === 'serangan_hama') return s.settings.pestPressure * 3;
    if (t === 'jalan_rusak') return w.flood ? 3 : 0.6;
    return 1;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let pick = rnd() * total;
  let type = types[0];
  for (let i = 0; i < types.length; i++) { pick -= weights[i]; if (pick <= 0) { type = types[i]; break; } }

  const defs: Record<string, { title: string; desc: string; risk: number; options: EstateEvent['options'] }> = {
    harga_turun: { title: 'Harga TBS turun', desc: 'Pabrik mengumumkan penurunan harga beli TBS bulan ini.', risk: 0.6, options: [
      { id: 'a', label: 'Terima harga dan jual semua', cost: 0, effect: 'Harga turun ~14% bulan ini' },
      { id: 'b', label: 'Cari pembeli alternatif', cost: s.profile.areaHa * 2.5e6, effect: 'Harga turun hanya ~6%' },
      { id: 'c', label: 'Tahan stok sampai harga membaik', cost: s.profile.areaHa * 1.2e6, effect: 'Biaya penyimpanan, harga dipertahankan' },
    ] },
    harga_naik: { title: 'Harga TBS naik', desc: 'Permintaan pabrik meningkat sehingga harga beli naik.', risk: 0.2, options: [
      { id: 'a', label: 'Jual sekarang', cost: 0, effect: 'Harga naik ~12%' },
      { id: 'b', label: 'Jual sebagian, sisakan stok', cost: 0, effect: 'Harga naik ~6%' },
    ] },
    kekeringan: { title: 'Kekeringan berkepanjangan', desc: 'Curah hujan bulan ini jauh di bawah normal.', risk: 0.7, options: [
      { id: 'a', label: 'Aktivasi pengairan suplemen', cost: s.profile.areaHa * 4.5e6, effect: 'Cekaman air berkurang' },
      { id: 'b', label: 'Biarkan tanaman beradaptasi', cost: 0, effect: 'Produksi bulan depan lebih rendah' },
    ] },
    hujan: { title: 'Hujan berkepanjangan', desc: 'Curah hujan tinggi memicu risiko genangan dan sulitnya akses panen.', risk: 0.65, options: [
      { id: 'a', label: 'Perbaiki drainase darurat', cost: s.profile.areaHa * 5.5e6, effect: 'Akses panen membaik' },
      { id: 'b', label: 'Tunda sebagian panen', cost: s.profile.areaHa * 2e6, effect: 'Kehilangan hasil meningkat' },
    ] },
    serangan_hama: { title: 'Serangan hama meningkat', desc: 'Pengamatan lapang melaporkan peningkatan populasi hama.', risk: 0.6, options: [
      { id: 'a', label: 'Lakukan pengendalian terpadu', cost: s.profile.areaHa * 3.8e6, effect: 'Serangan segera ditangani' },
      { id: 'b', label: 'Pantau dulu satu bulan', cost: 0, effect: 'Risiko kerusakan lebih tinggi' },
    ] },
    tenaga_kerja: { title: 'Kekurangan tenaga kerja panen', desc: 'Pemanen sulit didatangkan pada musim puncak.', risk: 0.45, options: [
      { id: 'a', label: 'Tambah upah lembur', cost: s.profile.areaHa * 2.2e6, effect: 'Panen tetap terjadwal' },
      { id: 'b', label: 'Tunda panen seminggu', cost: 0, effect: 'Buah terlalu matang meningkat' },
    ] },
    pupuk_naik: { title: 'Harga pupuk naik', desc: 'Distributor menaikkan harga pupuk secara mendadak.', risk: 0.4, options: [
      { id: 'a', label: 'Beli kebutuhan sekarang', cost: s.profile.areaHa * 3e6, effect: 'Dosis tetap terjaga' },
      { id: 'b', label: 'Kurangi dosis sementara', cost: 0, effect: 'Status hara menurun' },
    ] },
    jalan_rusak: { title: 'Kerusakan jalan kebun', desc: 'Jalan kebun rusak akibat hujan dan lalu lintas alat berat.', risk: 0.5, options: [
      { id: 'a', label: 'Perbaiki segera', cost: s.profile.areaHa * 4e6, effect: 'Akses angkut pulih' },
      { id: 'b', label: 'Perbaiki bulan depan', cost: 0, effect: 'Biaya angkut naik' },
    ] },
    penjualan_tunda: { title: 'Pembayaran tertunda', desc: 'Pabrik menunda pembayaran penjualan TBS.', risk: 0.5, options: [
      { id: 'a', label: 'Bayar ekspedisi tagihan', cost: s.profile.areaHa * 1.8e6, effect: 'Pembayaran dipercepat' },
      { id: 'b', label: 'Tunggu pembayaran', cost: 0, effect: 'Arus kas tertunda' },
    ] },
  };
  const d = defs[type];
  s.events.push({
    id: uid('event'), monthIndex: s.monthIndex, date: s.date, type,
    title: d.title, description: d.desc, risk: d.risk, options: d.options,
    chosenOptionId: null, resolved: false,
  });
  log(s, `Event baru: ${d.title}. Perlu keputusan Anda.`, 'event');
}

function checkAchievements(s: GameState) {
  const productive = s.history.length ? s.history[s.history.length - 1].productivePalms : 0;
  const ctx = {
    palms: s.palms.length, harvestKg: s.stats.totalHarvestKg, generations: s.generation,
    revenue: s.stats.totalRevenue, productivePalms: productive, cash: s.cash,
    events: s.events.length,
  };
  for (const a of ACHIEVEMENTS) {
    if (!s.achievements.find((x) => x.id === a.id) && a.check(ctx)) {
      s.achievements.push({ id: a.id, unlockedOn: s.date });
      log(s, `🏆 Pencapaian terbuka: ${a.name}`, 'good');
      milestone(s, 'pencapaian', `Pencapaian: ${a.name}`, a.description, a.icon ?? '🏆', `achievement-${a.id}`);
    }
  }
}

/**
 * Majukan waktu simulasi sebanyak hari tertentu. Setiap bulan diproses tepat satu kali,
 * termasuk saat percepatan 100x; tidak ada transaksi yang terlewat atau dihitung ganda.
 */
export function advanceDays(state: GameState, days: number): { game: GameState; summary: string[] } {
  let s = draft(state);
  const n = Math.max(0, Math.floor(days));
  for (let i = 0; i < n; i++) {
    const next = addDays(s.date, 1);
    const crossedMonth = next.slice(0, 7) !== s.date.slice(0, 7);
    s.date = next;
    s.dayIndex += 1;
    if (crossedMonth) s = advanceMonth(s);
  }
  const summary = s.lastSummary.slice(-12);
  s.updatedAt = nowStamp();
  return { game: s, summary };
}

export function skipToNextHarvest(state: GameState): { game: GameState; summary: string[] } {
  // Maju bulan per bulan sampai panen pertama benar-benar tercatat. Menghitung
  // jumlah hari secarakasar sering berhenti satu bulan sebelum umur panen.
  const before = state.harvests.length;
  let s = state;
  for (let i = 0; i < 48 && s.harvests.length === before; i++) s = advanceMonth(s);
  return { game: s, summary: s.lastSummary.slice(-12) };
}
