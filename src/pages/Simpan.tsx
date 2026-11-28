import React, { useEffect, useState } from 'react';
import { Archive, CheckCircle2, Download, HardDrive, Save, Trash2, Upload } from 'lucide-react';
import { listSlots, deleteSlot, saveSlot } from '../storage/db';
import { autosave, buildBackup, downloadText, restoreFromFile } from '../storage/persistence';
import { validateGame } from '../engine/validation';
import { fullDate } from '../engine/utils';
import type { SaveSlot } from '../types';
import { useGame } from '../state/gameStore';
import { Badge, Card, Field, Note, PageHeader, Stat } from '../components/common';

export function Simpan() {
  const { game, setGame, saveNow } = useGame();
  const [slots, setSlots] = useState<SaveSlot[]>([]);
  const [slotName, setSlotName] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const refresh = () => listSlots().then(setSlots).catch(() => setSlots([]));
  useEffect(() => { void refresh(); }, []);
  if (!game) return null;

  const notify = (text: string) => { setMessage(text); window.setTimeout(() => setMessage(''), 4000); };
  const manualSave = async () => {
    setBusy(true);
    await saveSlot(game, slotName.trim() || `Simpanan ${new Date().toLocaleString('id-ID')}`);
    setSlotName(''); await refresh(); setBusy(false); notify('Permainan berhasil disimpan ke slot manual.');
  };
  const handleRestoreFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    const r = await restoreFromFile(file);
    setBusy(false);
    if (r.ok && r.game) { setGame(r.game); await refresh(); notify('Backup berhasil dipulihkan.'); }
    else notify(`Gagal memulihkan: ${r.errors.join(' · ')}`);
  };
  const validation = validateGame(game);

  return (
    <div className="stack">
      <PageHeader title="Simpan, Backup & Pulihkan" description="Progres disimpan otomatis di IndexedDB. Slot manual dan file backup memberi lapisan keamanan tambahan." actions={<Badge tone={validation.ok ? 'green' : 'red'}>{validation.ok ? 'Data valid' : 'Data bermasalah'}</Badge>} />
      {message && <Note tone={validation.ok ? 'info' : 'danger'}>{message}</Note>}
      <div className="grid-4">
        <Stat label="Status penyimpanan" value={validation.ok ? 'Valid' : 'Perlu diperbaiki'} foot={`${validation.errors.length} error, ${validation.warnings.length} peringatan`} tone={validation.ok ? 'green' : 'red'} />
        <Stat label="Jumlah slot" value={slots.length} foot="Termasuk autosave" />
        <Stat label="Terakhir diperbarui" value={game.updatedAt.slice(11, 19)} foot={game.updatedAt.slice(0, 10)} />
        <Stat label="Ukuran data" value={`${(JSON.stringify(game).length / 1024).toFixed(0)} KB`} foot={`${game.palms.length} pohon · ${game.ledger.length} transaksi`} tone="gold" />
      </div>

      <div className="grid-2">
        <Card title={<span><Save size={15} /> Simpan manual</span>} subtitle="Buat titik pemulihan sebelum mengambil keputusan besar">
          <Field label="Nama slot"><input value={slotName} placeholder="Misalnya: Sebelum replanting" onChange={(e) => setSlotName(e.target.value)} /></Field>
          <div className="row"><button className="btn primary" disabled={busy} onClick={() => void manualSave()}><Save size={14} /> Simpan ke slot baru</button>
            <button className="btn" onClick={() => void saveNow().then(() => notify('Autosave diperbarui.'))}><HardDrive size={14} /> Perbarui autosave</button></div>
        </Card>
        <Card title={<span><Archive size={15} /> Ekspor & impor</span>} subtitle="File JSON dapat dipindahkan ke perangkat lain">
          <div className="row">
            <button className="btn" onClick={() => { downloadText(`backup-${game.profile.name}-${game.date}.json`, JSON.stringify(buildBackup(game), null, 2)); notify('File backup diunduh.'); }}><Download size={14} /> Unduh backup JSON</button>
            <label className="btn"><Upload size={14} /> Pulihkan dari file<input type="file" accept="application/json,.json" style={{ display: 'none' }} onChange={(e) => void handleRestoreFile(e.target.files?.[0])} /></label>
          </div>
          <Note tone="warn" className="mt-4">Pemulihan dari file akan mengganti permainan aktif. Pastikan Anda telah menyimpan progres penting.</Note>
        </Card>
      </div>

      {validation.errors.length > 0 && <Note tone="danger"><strong>Masalah pada data:</strong> {validation.errors.join(' · ')}</Note>}
      {validation.warnings.length > 0 && <Note tone="warn"><strong>Peringatan:</strong> {validation.warnings.join(' · ')}</Note>}

      <Card title="Daftar slot tersimpan" subtitle="Klik Pulihkan untuk memuat slot; Hapus untuk menghapusnya">
        {slots.length === 0 ? <div className="center muted tiny" style={{ padding: 20 }}>Belum ada slot tersimpan.</div> : (
          <div className="table-wrap"><table className="table-striped"><thead><tr><th>Nama slot</th><th>Disimpan</th><th>Tanggal game</th><th>Kebun</th><th>Gen</th><th>Aksi</th></tr></thead><tbody>
            {slots.map((s) => <tr key={s.id}>
              <td className="small"><strong>{s.name}</strong>{s.id === 'autosave' && <Badge tone="green" >Otomatis</Badge>}</td>
              <td className="tiny">{s.savedAt.replace('T', ' ').slice(0, 19)}</td>
              <td className="tiny">{fullDate(s.game.date)}</td>
              <td className="tiny">{s.game.profile.name} · {s.game.profile.areaHa} ha</td>
              <td>{s.game.generation}</td>
              <td><div className="row"><button className="btn sm" onClick={() => { setGame(s.game); notify(`Slot “${s.name}” dimuat.`); }}>Pulihkan</button>
                {s.id !== 'autosave' && <button className="btn sm danger" onClick={() => void deleteSlot(s.id).then(refresh)}><Trash2 size={12} /></button>}</div></td>
            </tr>)}
          </tbody></table></div>
        )}
      </Card>

      <Card title={<span><CheckCircle2 size={15} /> Informasi penyimpanan</span>}>
        <div className="grid-2 tiny">
          <div>• Autosave berjalan setelah setiap perubahan besar (debounce 1,5 detik).</div>
          <div>• Preferensi antarmuka disimpan di LocalStorage.</div>
          <div>• Seluruh data kebun, transaksi, dan riwayat cuaca disimpan di IndexedDB.</div>
          <div>• Aplikasi tetap dapat dibuka tanpa koneksi internet (PWA offline).</div>
        </div>
        <div className="row mt-4"><button className="btn sm" onClick={() => void autosave(game)}>Simpan sekarang juga</button></div>
      </Card>
    </div>
  );
}
