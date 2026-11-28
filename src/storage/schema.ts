import { DEFAULT_SETTINGS } from '../data/defaults';
import { SOURCES } from '../data/sources';
import { VARIETIES } from '../data/varieties';
import { SCENARIO_PRESETS } from '../engine/scenario';

/**
 * Skema IndexedDB modular: 24 entitas yang mencerminkan struktur GameState.
 * Permainan disimpan utuh di `saveSlots` untuk pemulihan cepat, sedangkan
 * tabel-tabel lain disediakan untukQuery/ekspor per entitas dan seeding data awal.
 */
export interface TableDef {
  name: string;
  keyPath: string;
  description: string;
}

export const DB_TABLES: TableDef[] = [
  { name: 'games', keyPath: 'id', description: 'Identitas dan metadata sesi permainan' },
  { name: 'profiles', keyPath: 'id', description: 'Profil kebun (luas, lokasi, tanah, varietas)' },
  { name: 'blocks', keyPath: 'id', description: 'Blok lahan dan status konservasinya' },
  { name: 'palms', keyPath: 'id', description: 'Identitas per pohon beserta generation dan kesehatan' },
  { name: 'cycles', keyPath: 'id', description: 'Siklus tanam / generasi' },
  { name: 'nurseryBatches', keyPath: 'id', description: 'Batch pre-nursery dan main nursery' },
  { name: 'ledger', keyPath: 'id', description: 'Seluruh transaksi keuangan' },
  { name: 'loans', keyPath: 'id', description: 'Pinjaman, bunga, dan angsuran' },
  { name: 'assets', keyPath: 'id', description: 'Aset tetap kebun' },
  { name: 'weather', keyPath: 'id', description: 'Riwayat cuaca bulanan simulasi' },
  { name: 'harvests', keyPath: 'id', description: 'Catatan panen per blok' },
  { name: 'sales', keyPath: 'id', description: 'Catatan penjualan TBS' },
  { name: 'fertilizers', keyPath: 'id', description: 'Aplikasi pupuk dan biayanya' },
  { name: 'pests', keyPath: 'id', description: 'Kejadian OPT dan pengendaliannya' },
  { name: 'maintenances', keyPath: 'id', description: 'Aktivitas pemeliharaan' },
  { name: 'events', keyPath: 'id', description: 'Keputusan lingkungan dan ekonomi' },
  { name: 'replantings', keyPath: 'id', description: 'Evaluasi dan peremajaan kebun' },
  { name: 'history', keyPath: 'id', description: 'Ringkasan kinerja bulanan' },
  { name: 'achievements', keyPath: 'id', description: 'Pencapaian yang terbuka' },
  { name: 'saveSlots', keyPath: 'id', description: 'Autosave dan slot manual (GameState lengkap)' },
  { name: 'scenarios', keyPath: 'id', description: 'Skenario eksperimen tersimpan' },
  { name: 'settings', keyPath: 'id', description: 'Pengaturan simulasi (asumsi simulasi)' },
  { name: 'varieties', keyPath: 'id', description: 'Katalog varietas/bahan tanam bersumber' },
  { name: 'sources', keyPath: 'id', description: 'Metadata sumber data dan tanggal akses' },
];

export const TABLE_NAMES = DB_TABLES.map((t) => t.name);

/** Data awal yang ditulis sekali saat database dibuat/ditingkatkan. */
export function initialRecords(table: string): unknown[] {
  switch (table) {
    case 'varieties': return VARIETIES.map((v) => ({ ...v }));
    case 'sources': return SOURCES.map((s) => ({ ...s }));
    case 'settings': return [{ id: 'default', ...DEFAULT_SETTINGS }];
    case 'scenarios': return SCENARIO_PRESETS.map((s) => ({ ...s, id: s.id }));
    default: return [];
  }
}
