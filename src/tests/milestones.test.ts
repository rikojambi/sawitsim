import { describe, expect, it } from 'vitest';
import { DEFAULT_PROFILE } from '../data/defaults';
import {
  advanceMonth, createGame, plantSeedlings, prepareLand, replant, sellTBS,
  startNursery, tendNursery,
} from '../engine/simulation';
import { normalizeGame, validateGame } from '../engine/validation';
import type { GameState } from '../types';
import { plantedGame } from './helpers';

const keys = (g: GameState) => g.milestones.map((m) => m.key);

describe('Penanda penyelesaian tahap', () => {
  it('wizard selesai langsung menghasilkan penanda', () => {
    const g = createGame(DEFAULT_PROFILE);
    expect(keys(g)).toContain('wizard');
    expect(g.milestones[0].title).toMatch(/Wizard selesai/);
  });

  it('persiapan lahan, pembibitan, dan penanaman semuanya ditandai', () => {
    const g = plantedGame();
    const k = keys(g);
    expect(k).toContain('phase-land-prep');
    expect(k).toContain('nursery-start');
    expect(k).toContain('nursery-seleksi');
    expect(k).toContain('planting-gen-1');
    expect(g.milestones.every((m) => m.date && m.detail && m.icon)).toBe(true);
  });

  it('pengulangan aksi tidak membuat penanda ganda', () => {
    let g = plantedGame();
    const before = g.milestones.length;
    g = tendNursery(g, 'seleksi');
    expect(keys(g).filter((k) => k === 'nursery-seleksi')).toHaveLength(1);
    expect(g.milestones.length).toBe(before);
  });

  it('perpindahan tahap tanaman tercatat sekali per generasi', () => {
    let g = plantedGame();
    for (let i = 0; i < 40; i++) g = advanceMonth(g);
    expect(keys(g)).toContain('stage-tbm-gen-1');
    expect(keys(g).filter((k) => k === 'stage-tbm-gen-1')).toHaveLength(1);
    expect(keys(g).some((k) => k.startsWith('stage-'))).toBe(true);
  });

  it('panen pertama dan penjualan pertama memunculkan penanda', () => {
    let g = plantedGame({ settings: { autoSell: false } });
    for (let i = 0; i < 40; i++) g = advanceMonth(g);
    expect(keys(g)).toContain('harvest-first-gen-1');
    const sold = sellTBS(g, g.stockKg);
    expect(keys(sold)).toContain('sale-first-gen-1');
    expect(keys(sellTBS(sold, 1)).filter((k) => k === 'sale-first-gen-1')).toHaveLength(1);
  });

  it('replanting dan pencapaian menghasilkan penanda permanen', () => {
    let g = plantedGame();
    for (let i = 0; i < 301; i++) g = advanceMonth(g);
    const next = replant(g, 'replant');
    expect(keys(next)).toContain('replant-gen-2');
    expect(keys(next).some((k) => k.startsWith('achievement-'))).toBe(true);
    expect(validateGame(next).ok).toBe(true);
  });

  it('save lama tanpa penanda dimigrasikan saat dibaca', () => {
    const legacy = { ...plantedGame() } as Partial<GameState> as GameState;
    delete (legacy as Partial<GameState>).milestones;
    const fixed = normalizeGame(legacy);
    expect(fixed.milestones).toEqual([]);
    expect(validateGame(fixed).ok).toBe(true);
  });
});
