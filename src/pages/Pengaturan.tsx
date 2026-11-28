import React, { useState } from 'react';
import { AlertTriangle, Coins, Gauge, Leaf, RotateCcw, Settings2, ShieldCheck } from 'lucide-react';
import { DEFAULT_PROFILE, DEFAULT_SETTINGS, MODE_PRESETS } from '../data/defaults';
import { rupiah } from '../engine/utils';
import { getPreference, setPreference } from '../storage/db';
import { useGame } from '../state/gameStore';
import { Badge, Card, Field, Note, PageHeader, Tabs } from '../components/common';

export function Pengaturan() {
  const { game, apply, newGame } = useGame();
  const [tab, setTab] = useState<'umum' | 'ekonomi' | 'produksi' | 'teknis'>('umum');
  const [confirmReset, setConfirmReset] = useState(false);
  const [compact, setCompact] = useState(getPreference('compact', false));
  const [notif, setNotif] = useState(getPreference('notifications', true));
  if (!game) return null;

  const setS = <K extends keyof typeof game.settings>(k: K, v: typeof game.settings[K]) =>
    apply((g) => ({ ...g, settings: { ...g.settings, [k]: v } }));
  const setP = <K extends keyof typeof game.profile>(k: K, v: typeof game.profile[K]) =>
    apply((g) => ({ ...g, profile: { ...g.profile, [k]: v } }));

  const togglePref = (key: string, value: boolean, setter: (v: boolean) => void) => {
    setter(value); setPreference(key, value);
    document.documentElement.classList.toggle('compact-ui', value);
  };

  const num = (v: string) => Number(v) || 0;

  return (
    <div className="stack">
      <PageHeader title="Pengaturan Simulasi" description="Seluruh nilai ekonomi dan produksi adalah ASUMSI SIMULASI. Ubah sesuai kondisi lokal Anda." actions={<Badge tone="gold">Mode {game.settings.mode}</Badge>} />
      <Tabs tabs={[{ id: 'umum', label: 'Umum' }, { id: 'ekonomi', label: 'Ekonomi' }, { id: 'produksi', label: 'Produksi & risiko' }, { id: 'teknis', label: 'Teknis' }]} value={tab} onChange={setTab} />

      {tab === 'umum' && (
        <div className="grid-2">
          <Card title={<span><Settings2 size={15} /> Profil kebun</span>}>
            <Field label="Nama kebun"><input value={game.profile.name} onChange={(e) => setP('name', e.target.value)} /></Field>
            <Field label="Nama pemilik"><input value={game.profile.owner} onChange={(e) => setP('owner', e.target.value)} /></Field>
            <div className="grid-2">
              <Field label="Provinsi"><input value={game.profile.province} onChange={(e) => setP('province', e.target.value)} /></Field>
              <Field label="Kabupaten"><input value={game.profile.regency} onChange={(e) => setP('regency', e.target.value)} /></Field>
            </div>
            <Field label="Tahun mulai"><input type="number" value={game.profile.startYear} onChange={(e) => setP('startYear', num(e.target.value))} /></Field>
            <Note tone="warn">Mengubah tahun mulai setelah simulasi berjalan dapat menggeser penanggalan. Gunakan dengan hati-hati.</Note>
          </Card>
          <Card title={<span><Gauge size={15} /> Tingkat kesulitan</span>} subtitle="Mode memengaruhi mortalitas, tekanan hama, frekuensi kejadian, dan kehilangan panen">
            <div className="stack" style={{ gap: 8 }}>
              {(['pemula', 'realistis', 'ahli'] as const).map((m) => (
                <button key={m} className={`choice ${game.settings.mode === m ? 'selected' : ''}`} onClick={() => apply((g) => ({ ...g, settings: { ...g.settings, ...MODE_PRESETS[m], mode: m } }))}>
                  <div className="name" style={{ textTransform: 'capitalize' }}>{m}</div>
                  <div className="desc">{m === 'pemula' ? 'Risiko rendah, harga tetap, panduan ditampilkan.' : m === 'realistis' ? 'Risiko sedang, harga dinamis, panduan ditampilkan.' : 'Risiko tinggi, kejadian sering, panduan disembunyikan.'}</div>
                </button>
              ))}
            </div>
            <div className="mt-4">
              <label className="row tiny"><input type="checkbox" checked={game.settings.showGuide} onChange={(e) => setS('showGuide', e.target.checked)} style={{ width: 16 }} /> Tampilkan panduan dan catatan penjelas</label>
              <label className="row tiny mt-2"><input type="checkbox" checked={notif} onChange={(e) => togglePref('notifications', e.target.checked, setNotif)} style={{ width: 16 }} /> Tampilkan notifikasi tahap & pencapaian</label>
              <label className="row tiny mt-2"><input type="checkbox" checked={compact} onChange={(e) => togglePref('compact', e.target.checked, setCompact)} style={{ width: 16 }} /> Tampilan ringkas (preferensi lokal)</label>
            </div>
          </Card>
        </div>
      )}

      {tab === 'ekonomi' && (
        <div className="grid-2">
          <Card title={<span><Coins size={15} /> Harga & pendapatan</span>} subtitle="Semua nilai dalam Rupiah, asumsi simulasi">
            <Field label="Mode harga TBS">
              <select value={game.settings.priceMode} onChange={(e) => setS('priceMode', e.target.value as typeof game.settings.priceMode)}>
                <option value="tetap">Tetap</option><option value="dinamis">Dinamis (musim + inflasi + event)</option><option value="manual">Manual</option>
              </select>
            </Field>
            <Field label={`Harga TBS dasar (Rp/kg): ${rupiah(game.settings.tbsPrice)}`}><input type="number" value={game.settings.tbsPrice} onChange={(e) => setS('tbsPrice', num(e.target.value))} /></Field>
            {game.settings.priceMode === 'manual' && <Field label="Harga manual (Rp/kg)"><input type="number" value={game.settings.manualPrice} onChange={(e) => setS('manualPrice', num(e.target.value))} /></Field>}
            <Field label="Pembeli default"><select value={game.settings.buyer} onChange={(e) => setS('buyer', e.target.value as typeof game.settings.buyer)}><option value="pabrik">Pabrik</option><option value="pengepul">Pengepul</option><option value="independen">Independen</option></select></Field>
            <label className="row tiny"><input type="checkbox" checked={game.settings.autoSell} onChange={(e) => setS('autoSell', e.target.checked)} style={{ width: 16 }} /> Jual otomatis seluruh stok setiap akhir bulan</label>
          </Card>
          <Card title={<span><Coins size={15} /> Biaya & permodalan</span>}>
            <Field label={`Upah tenaga kerja (Rp/hari): ${rupiah(game.settings.laborWage)}`}><input type="number" value={game.settings.laborWage} onChange={(e) => setS('laborWage', num(e.target.value))} /></Field>
            <Field label={`Biaya angkut (Rp/km): ${rupiah(game.settings.transportCostPerKm)}`}><input type="number" value={game.settings.transportCostPerKm} onChange={(e) => setS('transportCostPerKm', num(e.target.value))} /></Field>
            <Field label={`Biaya pemeliharaan (Rp/bln): ${rupiah(game.settings.maintenanceCost)}`}><input type="number" value={game.settings.maintenanceCost} onChange={(e) => setS('maintenanceCost', num(e.target.value))} /></Field>
            <Field label={`Harga bibit (Rp/pohon): ${rupiah(game.settings.seedPrice)}`}><input type="number" value={game.settings.seedPrice} onChange={(e) => setS('seedPrice', num(e.target.value))} /></Field>
            <Field label={`Biaya persiapan lahan (Rp/ha): ${rupiah(game.settings.landPreparationCostPerHa)}`}><input type="number" value={game.settings.landPreparationCostPerHa} onChange={(e) => setS('landPreparationCostPerHa', num(e.target.value))} /></Field>
            <Field label={`Biaya replanting (Rp/ha): ${rupiah(game.settings.replantCostPerHa)}`}><input type="number" value={game.settings.replantCostPerHa} onChange={(e) => setS('replantCostPerHa', num(e.target.value))} /></Field>
            <Field label={`Suku bunga tahunan: ${(game.settings.interestRate * 100).toFixed(1)}%`}><input type="range" min="0" max="0.3" step="0.005" value={game.settings.interestRate} onChange={(e) => setS('interestRate', Number(e.target.value))} /></Field>
            <Field label={`Inflasi tahunan: ${(game.settings.inflation * 100).toFixed(1)}%`}><input type="range" min="0" max="0.2" step="0.005" value={game.settings.inflation} onChange={(e) => setS('inflation', Number(e.target.value))} /></Field>
            <Field label={`Tenor pinjaman: ${game.settings.loanTermMonths} bulan`}><input type="range" min="12" max="120" step="12" value={game.settings.loanTermMonths} onChange={(e) => setS('loanTermMonths', Number(e.target.value))} /></Field>
          </Card>
        </div>
      )}

      {tab === 'produksi' && (
        <div className="grid-2">
          <Card title={<span><Leaf size={15} /> Faktor produksi</span>} subtitle="Pengali langsung pada kurva hasil simulasi">
            <Field label={`Faktor produktivitas global: ${game.settings.productivityFactor.toFixed(2)}×`}><input type="range" min="0.4" max="1.6" step="0.05" value={game.settings.productivityFactor} onChange={(e) => setS('productivityFactor', Number(e.target.value))} /></Field>
            <Field label={`Faktor curah hujan: ${game.settings.rainfallFactor.toFixed(2)}×`}><input type="range" min="0.5" max="1.5" step="0.05" value={game.settings.rainfallFactor} onChange={(e) => setS('rainfallFactor', Number(e.target.value))} /></Field>
            <Field label={`Efisiensi pupuk: ${Math.round(game.settings.fertilizerEfficiency * 100)}%`}><input type="range" min="0.3" max="0.95" step="0.05" value={game.settings.fertilizerEfficiency} onChange={(e) => setS('fertilizerEfficiency', Number(e.target.value))} /></Field>
            <Field label={`Kehilangan panen: ${Math.round(game.settings.harvestLossRate * 100)}%`}><input type="range" min="0" max="0.15" step="0.005" value={game.settings.harvestLossRate} onChange={(e) => setS('harvestLossRate', Number(e.target.value))} /></Field>
            <Field label="Metode panen"><select value={game.settings.harvestMethod} onChange={(e) => setS('harvestMethod', e.target.value as typeof game.settings.harvestMethod)}><option value="sendiri">Tenaga sendiri</option><option value="tenaga-kerja">Tenaga kerja harian</option><option value="borongan">Borongan</option></select></Field>
            <Field label={`Tenaga panen per ha: ${game.settings.harvestLaborPerHa}`}><input type="range" min="1" max="6" step="0.5" value={game.settings.harvestLaborPerHa} onChange={(e) => setS('harvestLaborPerHa', Number(e.target.value))} /></Field>
          </Card>
          <Card title={<span><ShieldCheck size={15} /> Risiko & otomatisasi</span>}>
            <Field label={`Mortalitas tahunan: ${Math.round(game.settings.mortalityRate * 1000) / 10}%`}><input type="range" min="0" max="0.05" step="0.002" value={game.settings.mortalityRate} onChange={(e) => setS('mortalityRate', Number(e.target.value))} /></Field>
            <Field label={`Tekanan hama: ${game.settings.pestPressure.toFixed(2)}×`}><input type="range" min="0" max="1" step="0.05" value={game.settings.pestPressure} onChange={(e) => setS('pestPressure', Number(e.target.value))} /></Field>
            <Field label={`Penyebaran penyakit: ${game.settings.diseaseSpread.toFixed(2)}×`}><input type="range" min="0" max="1" step="0.05" value={game.settings.diseaseSpread} onChange={(e) => setS('diseaseSpread', Number(e.target.value))} /></Field>
            <Field label={`Frekuensi kejadian: ${Math.round(game.settings.eventFrequency * 100)}%`}><input type="range" min="0" max="0.6" step="0.02" value={game.settings.eventFrequency} onChange={(e) => setS('eventFrequency', Number(e.target.value))} /></Field>
            <div className="stack" style={{ gap: 8 }}>
              <label className="row tiny"><input type="checkbox" checked={game.settings.autoFertilize} onChange={(e) => setS('autoFertilize', e.target.checked)} style={{ width: 16 }} /> Pemupukan otomatis</label>
              <label className="row tiny"><input type="checkbox" checked={game.settings.autoPestControl} onChange={(e) => setS('autoPestControl', e.target.checked)} style={{ width: 16 }} /> Pengendalian OPT otomatis</label>
              <label className="row tiny"><input type="checkbox" checked={game.settings.autoSell} onChange={(e) => setS('autoSell', e.target.checked)} style={{ width: 16 }} /> Penjualan otomatis</label>
            </div>
          </Card>
        </div>
      )}

      {tab === 'teknis' && (
        <div className="grid-2">
          <Card title={<span><Settings2 size={15} /> Dosis pupuk dasar (kg/ha)</span>} subtitle="Disesuaikan otomatis dengan umur dan jenis tanah saat aplikasi">
            {Object.entries(game.settings.fertilizerDoses).map(([k, v]) => (
              <Field key={k} label={`${k}: ${v} kg/ha · ${rupiah(game.settings.fertilizerPrices[k] ?? 0)}/kg`}>
                <div className="grid-2">
                  <input type="number" value={v} onChange={(e) => setS('fertilizerDoses', { ...game.settings.fertilizerDoses, [k]: num(e.target.value) })} />
                  <input type="number" value={game.settings.fertilizerPrices[k] ?? 0} onChange={(e) => setS('fertilizerPrices', { ...game.settings.fertilizerPrices, [k]: num(e.target.value) })} />
                </div>
              </Field>
            ))}
          </Card>
          <Card title={<span><AlertTriangle size={15} /> Data & reset</span>}>
            <div className="tiny stack" style={{ gap: 8 }}>
              <div className="row"><span>ID permainan</span><strong style={{ marginLeft: 'auto' }}>{game.id}</strong></div>
              <div className="row"><span>Versi skema</span><strong style={{ marginLeft: 'auto' }}>{game.version}</strong></div>
              <div className="row"><span>Seed acak</span><strong style={{ marginLeft: 'auto' }}>{game.rngSeed}</strong></div>
              <div className="row"><span>Bulan simulasi</span><strong style={{ marginLeft: 'auto' }}>{game.monthIndex}</strong></div>
              <div className="row"><span>Transaksi</span><strong style={{ marginLeft: 'auto' }}>{game.ledger.length}</strong></div>
            </div>
            <Note tone="warn" className="mt-4">Mengubah seed atau tanggal secara manual dapat merusak determinisme dan riwayat. Gunakan hanya untuk eksperimen lanjutan.</Note>
            <div className="mt-4">
              {!confirmReset ? <button className="btn danger" onClick={() => setConfirmReset(true)}><RotateCcw size={14} /> Reset ke pengaturan awal</button> : (
                <div className="card tight" style={{ borderColor: '#fecaca' }}>
                  <div className="tiny muted mb-2">Ini hanya mengembalikan pengaturan, bukan menghapus progres. Yakin?</div>
                  <div className="row"><button className="btn sm danger" onClick={() => { apply((g) => ({ ...g, settings: { ...DEFAULT_SETTINGS } })); setConfirmReset(false); }}>Ya, reset pengaturan</button><button className="btn sm" onClick={() => setConfirmReset(false)}>Batal</button></div>
                </div>
              )}
            </div>
            <div className="mt-4"><button className="btn" onClick={() => { if (window.confirm('Buat permainan baru? Progres saat ini akan diganti (backup tetap tersimpan di menu Simpan).')) newGame({ ...DEFAULT_PROFILE }, { ...DEFAULT_SETTINGS }); }}>Buat permainan baru</button></div>
          </Card>
        </div>
      )}
      <div className="row tiny muted"><ShieldCheck size={12} /> Semua perubahan pengaturan tersimpan otomatis bersama progres permainan.</div>
    </div>
  );
}
