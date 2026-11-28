/**
 * Generator contoh save. Dijalankan dengan:
 *   npx esbuild scripts/gen-sample.ts --bundle --platform=node --format=esm --outfile=scripts/.gen-sample.mjs
 *   node scripts/.gen-sample.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { DEFAULT_PROFILE, DEFAULT_SETTINGS } from '../src/data/defaults';
import {
  advanceMonth, createGame, plantSeedlings, prepareLand, startNursery, tendNursery,
} from '../src/engine/simulation';
import { buildBackup } from '../src/storage/persistence';
import { validateGame } from '../src/engine/validation';

const profile = {
  ...DEFAULT_PROFILE,
  name: 'Contoh Kebun 0,5 ha',
  owner: 'Pengguna Contoh',
  areaHa: 0.5,
  initialCapital: 500_000_000,
};
let g = createGame(profile, { ...DEFAULT_SETTINGS, showGuide: false }, 20261128);
g = prepareLand(g);
g = startNursery(g, profile.varietyId);
for (const a of ['tanam-pre', 'siram', 'pupuk-pre', 'pindah-main', 'rawat-main', 'seleksi'] as const) {
  g = tendNursery(g, a);
}
g = plantSeedlings(g);
for (let i = 0; i < 36; i++) g = advanceMonth(g);

const check = validateGame(g);
if (!check.ok) throw new Error(`Contoh tidak valid: ${check.errors.join('; ')}`);
const backup = buildBackup(g);
mkdirSync('examples', { recursive: true });
writeFileSync('examples/contoh-simulasi.json', `${JSON.stringify(backup, null, 2)}\n`, 'utf8');
console.log(`Contoh dibuat: ${g.palms.length} pohon, ${g.ledger.length} transaksi, ${g.harvests.length} panen.`);
