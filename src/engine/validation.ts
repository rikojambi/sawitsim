import { AREA_OPTIONS } from '../data/climate';
import { soilById } from '../data/soils';
import { varietyById } from '../data/varieties';
import type { GameState, Milestone } from '../types';

export interface ValidationResult { ok: boolean; errors: string[]; warnings: string[] }

/**
 * Migrasi data lama: save yang dibuat sebelum fitur penanda tahap tidak punya
 * array `milestones`. Tambahkan secara eksplisit agar UI dan engine tidak error.
 */
export function normalizeGame<T extends GameState>(g: T): T {
  if (!g || typeof g !== 'object') return g;
  if (!Array.isArray((g as GameState & { milestones?: Milestone[] }).milestones)) {
    (g as GameState & { milestones?: Milestone[] }).milestones = [];
  }
  return g;
}

/** Validasi struktur dan konsistensi data saat memuat/restore permainan. */
export function validateGame(g: unknown): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!g || typeof g !== 'object') return { ok: false, errors: ['Data bukan objek'], warnings };
  const s = g as GameState;
  if (s.version !== 1) errors.push(`Versi data tidak dikenal: ${s.version}`);
  if (!s.profile || !s.profile.name) errors.push('Profil kebun tidak lengkap');
  if (s.profile && !AREA_OPTIONS.includes(s.profile.areaHa)) errors.push('Luas kebun di luar batas yang diizinkan (maks. 20 ha)');
  if (s.profile && s.profile.areaHa > 20) errors.push('Luas kebun melebihi 20 hektare');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.date ?? '')) errors.push('Tanggal simulasi tidak valid');
  if ((s.monthIndex ?? -1) < 0) errors.push('Indeks bulan tidak valid');
  if (!Array.isArray(s.palms)) errors.push('Data tanaman tidak valid');
  if (s.palms) {
    const spacing = Math.max(1, s.profile?.spacingM ?? 9);
    const theoretical = (s.profile?.areaHa ?? 20) * (10000 / (0.8660254 * spacing * spacing));
    if (s.palms.length > Math.ceil(theoretical * 1.25)) {
      warnings.push('Jumlah tanaman melebihi estimasi kapasitas lahan');
    }
    for (const p of s.palms.slice(0, 500)) {
      if ((p.healthScore ?? 0) < 0 || (p.healthScore ?? 0) > 1) errors.push(`Skor kesehatan ${p.id} di luar rentang`);
      if (p.plantedOn && p.plantedOn > s.date) errors.push(`Tanggal tanam ${p.id} setelah tanggal simulasi`);
    }
  }
  if (s.ledger && s.ledger.some((e) => !Number.isFinite(e.amount) || e.amount <= 0)) errors.push('Ada transaksi dengan jumlah tidak valid');
  if (s.blocks && s.blocks.some((b) => b.areaHa <= 0)) errors.push('Ada blok dengan luas tidak valid');
  if (s.profile && !soilById(s.profile.soilTypeId).id) errors.push('Jenis tanah tidak dikenal');
  if (s.profile && !varietyById(s.profile.varietyId).id) errors.push('Varietas tidak dikenal');
  if (s.harvests?.some((h) => h.tbsKg < 0)) errors.push('Produksi panen negatif');
  if (s.replantings?.some((r) => r.decision === 'replant' && r.cost <= 0)) errors.push('Replanting tanpa perhitungan biaya');
  return { ok: errors.length === 0, errors, warnings };
}

/** Validasi transisi aksi: produksi hanya boleh terjadi setelah tanaman menghasilkan. */
export function canHarvestAge(plantedOn: string | null, current: string, firstHarvestMonths: number): boolean {
  if (!plantedOn) return false;
  const months = (Number(current.slice(0, 4)) - Number(plantedOn.slice(0, 4))) * 12
    + Number(current.slice(5, 7)) - Number(plantedOn.slice(5, 7));
  return months >= firstHarvestMonths;
}
