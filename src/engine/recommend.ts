import type { ClimateRegion, SoilType, Variety } from '../types';
import { allVarieties } from '../data/varieties';
import { clamp } from './utils';

export interface RecommendInput {
  soil: SoilType;
  climate: ClimateRegion;
  goal: 'tonase' | 'minyak' | 'tahan-penyakit' | 'modal-kecil';
  capital: number;
  drainageQuality?: number;
}

export interface Recommendation {
  variety: Variety;
  score: number;
  reasons: string[];
  confidence: 'tinggi' | 'sedang' | 'rendah';
}

/**
 * Rekomendasi varietas disusun dari bukti yang tercantum pada katalog:
 * data resmi (SK), karakter yang dipublikasikan PPKS/produsen, dan asumsi simulasi.
 * Bukan sekadar peringkat: setiap alasan dijelaskan dan tingkat kepastian dicantumkan.
 */
export function recommendVarieties(input: RecommendInput, limit = 5): Recommendation[] {
  const { soil, climate, goal, capital } = input;
  const list = allVarieties().map((v) => {
    const reasons: string[] = [];
    let score = 0.4;
    if (v.confidence === 'terverifikasi') { score += 0.16; reasons.push('Nomor SK pelepasan terverifikasi di eBenih/Ditjenbun.'); }
    else { score -= 0.08; reasons.push('Nomor SK perlu diverifikasi lebih lanjut; identitas tetap dapat dicek.'); }

    const tbs = v.production.tbsTonPerHaPerYear ?? 24;
    const oil = v.production.oilRecoveryPct ?? 25;
    if (goal === 'tonase') { score += clamp((tbs - 25) / 20, -0.1, 0.2); reasons.push(`Potensi TBS ${tbs} t/ha/tahun (potensi genetik, bukan jaminan panen).`); }
    if (goal === 'minyak') { score += clamp((oil - 25) / 6, -0.1, 0.2); reasons.push(`Rendemen ${oil}% menurut sumber yang tercantum.`); }
    if (goal === 'tahan-penyakit') {
      if (v.diseaseTolerance.length) { score += 0.22; reasons.push(...v.diseaseTolerance); }
      else score -= 0.06;
      if (soil.floodingRisk > 0.5) reasons.push('Tanah rawan genangan: toleransi Ganoderma membantu, tetapi tata air tetap menjadi faktor pembatas.');
    }
    if (goal === 'modal-kecil') {
      score += clamp((30000 - v.sim.seedlingCost) / 40000, -0.12, 0.18);
      reasons.push(`Estimasi biaya bibit ${v.sim.seedlingCost.toLocaleString('id-ID')} per pohon (asumsi simulasi).`);
      if (capital < v.sim.seedlingCost * 1000) reasons.push('Modal mungkin tidak cukup untuk populasi penuh tanpa pinjaman.');
    }
    if (v.diseaseTolerance.length && soil.floodingRisk > 0.5) { score += 0.08; reasons.push('Cocok untuk lahan lembap dengan risiko penyakit pangkal batang.'); }
    if (v.environment.some((e) => e.toLowerCase().includes('marjinal')) && soil.productivityPotential < 0.6) { score += 0.12; reasons.push('Daya adaptasi pada lahan marjinal tercantum pada sumber.'); }
    if (climate.elevationM > 400 && v.environment.some((e) => e.includes('300') || e.includes('400'))) { score -= 0.1; reasons.push('Ketinggian lokasi melebihi batas yang disebutkan pada literatur varietas.'); }
    if ((input.drainageQuality ?? 0.75) < 0.45 && soil.drainage.includes('terhambat')) { score -= 0.08; reasons.push('Drainase buruk: perbaikan tata air lebih penting daripada pemilihan varietas.'); }
    if (v.materialType === 'klon') reasons.push('Bahan tanam klon: populasi dan pengelolaan berbeda dari DxP.');
    if (v.materialType === 'sumber-genetik') reasons.push(' Ini adalah sumber genetik/provenan, bukan varietas benih dilepas.');
    const confidence: Recommendation['confidence'] = v.confidence === 'terverifikasi' && v.production.tbsTonPerHaPerYear
      ? 'tinggi' : v.confidence === 'terverifikasi' ? 'sedang' : 'rendah';
    return { variety: v, score: clamp(score, 0, 1), reasons, confidence };
  });
  return list.sort((a, b) => b.score - a.score).slice(0, limit);
}
