import { openDB, type IDBPDatabase } from 'idb';
import type { GameState, SaveSlot } from '../types';
import { uid } from '../engine/utils';
import { normalizeGame } from '../engine/validation';
import { DB_TABLES, initialRecords } from './schema';

const DB_NAME = 'palm-estate-simulator';
/* v2: skema modular 24 entitas ditambahkan tanpa menghapus slot lama. */
const DB_VERSION = 2;

interface SaveRecord {
  id: string;
  name: string;
  savedAt: string;
  game: GameState;
}

let dbPromise: Promise<IDBPDatabase> | null = null;

function withGameId<T extends object>(records: T[], gameId: string) {
  return records.map((r) => ({ ...r, gameId }));
}

function db() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(database) {
        for (const table of DB_TABLES) {
          const store = database.objectStoreNames.contains(table.name)
            ? null
            : database.createObjectStore(table.name, { keyPath: table.keyPath });
          // Data awal (varietas, sumber, pengaturan, skenario) hanya ditulis
          // sekali saat tabel dibuat agar tidak menimpa suntingan pengguna.
          if (store) for (const record of initialRecords(table.name)) store.put(record);
        }
        // Store lama dipertahankan agar backup/slot versi 1 tetap terbaca.
        if (!database.objectStoreNames.contains('saves')) database.createObjectStore('saves', { keyPath: 'id' });
      },
    });
  }
  return dbPromise;
}

/**
 * Menulis state ke tabel-tabel entitas. Menyimpan versi ringkas per entitas
 * memungkinkan ekspor/query per blok, pohon, transaksi, dan sebagainya.
 * Slot lengkap tetap menjadi sumber pemulihan yang paling akurat.
 */
export async function syncGameTables(game: GameState): Promise<void> {
  const d = await db();
  const id = game.id;
  const records: [string, unknown[]][] = [
    ['games', [{ id, name: game.profile.name, phase: game.phase, generation: game.generation, updatedAt: game.updatedAt }]],
    ['profiles', [{ id, ...game.profile }]],
    ['blocks', withGameId(game.blocks, id)],
    ['palms', withGameId(game.palms, id)],
    ['cycles', withGameId(game.cycles, id)],
    ['nurseryBatches', game.nursery ? [{ ...game.nursery, gameId: id }] : []],
    ['ledger', withGameId(game.ledger, id)],
    ['loans', withGameId(game.loans, id)],
    ['assets', withGameId(game.assets, id)],
    ['weather', game.weather.map((w) => ({ ...w, id: `${id}-weather-${w.monthIndex}`, gameId: id }))],
    ['harvests', withGameId(game.harvests, id)],
    ['sales', withGameId(game.sales, id)],
    ['fertilizers', withGameId(game.fertilizers, id)],
    ['pests', withGameId(game.pests, id)],
    ['maintenances', withGameId(game.maintenances, id)],
    ['events', withGameId(game.events, id)],
    ['replantings', withGameId(game.replantings, id)],
    ['history', game.history.map((h) => ({ ...h, id: `${id}-history-${h.monthIndex}`, gameId: id }))],
    ['achievements', withGameId(game.achievements.map((a) => ({ ...a, id: `${id}-${a.id}` })), id)],
    ['settings', [{ ...game.settings, id: 'default' }, { ...game.settings, id }]],
  ];
  const tx = d.transaction(records.map(([name]) => name), 'readwrite');
  await Promise.all(records.map(async ([name, rows]) => {
    const store = tx.objectStore(name);
    // `default` adalah data awal yang harus tetap tersedia walaupun game dihapus.
    if (name !== 'settings') await store.clear();
    for (const row of rows) await store.put(row);
  }));
  await tx.done;
}

/** Membaca seluruh entitas dari satu tabel (berguna untuk ekspor/audit). */
export async function readTable<T = unknown>(name: string): Promise<T[]> {
  const d = await db();
  if (!d.objectStoreNames.contains(name)) return [];
  return (await d.getAll(name)) as T[];
}

/** IndexedDB menyimpan seluruh progres permainan; aplikasi tetap berjalan offline. */
/** ID unik untuk slot manual (autosave memakai ID tetap `autosave`). */
export const newManualSlotId = () => uid('slot');

/**
 * Simpan slot baru. ID unik dipakai untuk slot manual agar beberapa titik
 * pemulihan tidak saling menimpa; hanya autosave yang memakai ID tetap.
 */
export async function saveSlot(game: GameState, name: string, id?: string): Promise<void> {
  const d = await db();
  const slotId = id ?? newManualSlotId();
  const record: SaveRecord = { id: slotId, name, savedAt: new Date().toISOString(), game };
  await d.put('saves', record);
  await d.put('saveSlots', { ...record, gameId: slotId });
  // Sinkronisasi tabel dilakukan best-effort: kegagalan tidak boleh
  // membatalkan autosave karena slot lengkap sudah tersimpan.
  try { await syncGameTables(game); } catch { /* tabel modular opsional untuk audit */ }
}

export async function listSlots(): Promise<SaveSlot[]> {
  const d = await db();
  const all = (await d.getAll('saves')) as SaveRecord[];
  return all.sort((a, b) => b.savedAt.localeCompare(a.savedAt)).map((r) => ({
    id: r.id, name: r.name, savedAt: r.savedAt, game: normalizeGame(r.game),
  }));
}

export async function loadSlot(id: string): Promise<SaveSlot | undefined> {
  const d = await db();
  const r = (await d.get('saves', id)) as SaveRecord | undefined;
  return r ? { id: r.id, name: r.name, savedAt: r.savedAt, game: normalizeGame(r.game) } : undefined;
}

export async function deleteSlot(id: string): Promise<void> {
  const d = await db();
  await d.delete('saves', id);
  await d.delete('saveSlots', id);
}

export async function countSlots(): Promise<number> {
  const d = await db();
  return d.count('saves');
}

const PREF_KEY = 'palm-estate:prefs';

export function getPreference<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREF_KEY);
    if (!raw) return fallback;
    return (JSON.parse(raw)[key] ?? fallback) as T;
  } catch { return fallback; }
}

export function setPreference<T>(key: string, value: T): void {
  try {
    const raw = localStorage.getItem(PREF_KEY);
    const obj = raw ? JSON.parse(raw) : {};
    obj[key] = value;
    localStorage.setItem(PREF_KEY, JSON.stringify(obj));
  } catch { /* localStorage tidak tersedia: abaikan preferensi */ }
}
