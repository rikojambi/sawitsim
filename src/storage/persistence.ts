import { normalizeGame, validateGame } from '../engine/validation';
import type { GameState } from '../types';
import { loadSlot, saveSlot } from './db';

export interface BackupFile {
  format: 'palm-estate-simulator';
  version: number;
  exportedAt: string;
  game: GameState;
}

export function buildBackup(game: GameState): BackupFile {
  return { format: 'palm-estate-simulator', version: 1, exportedAt: new Date().toISOString(), game };
}

export function parseBackup(text: string): { ok: boolean; game?: GameState; errors: string[] } {
  try {
    const data = JSON.parse(text) as BackupFile;
    if (data.format !== 'palm-estate-simulator') return { ok: false, errors: ['File bukan backup Palm Estate Simulator'] };
    normalizeGame(data.game);
    const v = validateGame(data.game);
    return { ok: v.ok, game: v.ok ? data.game : undefined, errors: [...v.errors, ...v.warnings] };
  } catch (e) {
    return { ok: false, errors: [`JSON rusak: ${(e as Error).message}`] };
  }
}

export function downloadText(filename: string, text: string, mime = 'application/json') {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function restoreFromFile(file: File): Promise<{ ok: boolean; game?: GameState; errors: string[] }> {
  const text = await file.text();
  const parsed = parseBackup(text);
  if (parsed.ok && parsed.game) await saveSlot(parsed.game, `Restore ${parsed.game.profile.name}`);
  return parsed;
}

export async function autosave(game: GameState) {
  await saveSlot(game, `Auto – ${game.profile.name}`, 'autosave');
}

export async function loadAutosave() {
  return loadSlot('autosave');
}
