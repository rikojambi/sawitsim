import React, { useState } from 'react';
import { Droplets, Sprout, TestTube2, Truck, Wallet } from 'lucide-react';
import { VARIETIES, varietyById } from '../data/varieties';
import { calculatePopulation } from '../engine/population';
import { startNursery, tendNursery, type NurseryAction } from '../engine/simulation';
import { rupiah } from '../engine/utils';
import { useGame } from '../state/gameStore';
import { Badge, Card, Field, Note, PageHeader, Progress, Stat } from '../components/common';

const ACTIONS: { id: NurseryAction; label: string; days: number; icon: React.ReactNode; desc: string }[] = [
  { id: 'tanam-pre', label: 'Tanam kecambah', days: 14, icon: <Sprout size={14} />, desc: 'Kecambah ditanam pada media pre-nursery.' },
  { id: 'siram', label: 'Penyiraman', days: 14, icon: <Droplets size={14} />, desc: 'Jaga kelembapan media; sebagian bibit bisa gagal.' },
  { id: 'pupuk-pre', label: 'Pupuk pre-nursery', days: 21, icon: <TestTube2 size={14} />, desc: 'Pemberian hara awal sesuai dosis simulasi.' },
  { id: 'pindah-main', label: 'Pindah ke main nursery', days: 60, icon: <Truck size={14} />, desc: 'Seleksi awal bibit abnormal saat pemindahan.' },
  { id: 'rawat-main', label: 'Rawat main nursery', days: 45, icon: <Droplets size={14} />, desc: 'Pemupukan, gulma, dan pengamatan kesehatan.' },
  { id: 'seleksi', label: 'Seleksi akhir', days: 30, icon: <Sprout size={14} />, desc: 'Afkir bibit abnormal dan hitung bibit siap tanam.' },
];

export function Pembibitan({ go }: { go: (id: string) => void }) {
  const { game, apply } = useGame();
  const [varietyId, setVarietyId] = useState(game?.profile.varietyId ?? 'ppks540');
  if (!game) return null;
  const pop = calculatePopulation(game.profile);
  const n = game.nursery;
  const totalDays = n ? n.preStageDays + n.mainStageDays : 0;

  if (!n) {
    return (
      <div className="stack">
        <PageHeader title="Sistem Pembibitan" description="Simulasi dua tahap: pre-nursery dan main nursery dengan seleksi dan risiko gagal tumbuh." />
        <div className="grid-2">
          <Card title="Persiapan pembibitan">
            <Field label="Varietas kecambah"><select value={varietyId} onChange={(e) => setVarietyId(e.target.value)}>{VARIETIES.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select></Field>
            <div className="grid-2">
              <Stat label="Kecambah dibutuhkan" value={pop.seedlingsNeeded} foot={`${pop.totalPalms} tanaman + ${pop.reservePalms} cadangan`} />
              <Stat label="Estimasi biaya" value={rupiah(pop.seedlingsNeeded * (game.settings.seedPrice * 0.35 + game.settings.nurseryCostPerSeed))} foot="Asumsi simulasi" tone="gold" />
            </div>
            <div className="row mt-4"><button className="btn primary" disabled={game.palms.length > 0} onClick={() => apply((g) => startNursery(g, varietyId))}><Sprout size={14} /> Terima kecambah & mulai pembibitan</button></div>
            {game.palms.length > 0 && <Note tone="warn">Kebun sudah ditanami. Pembibitan hanya dapat dilakukan sebelum penanaman pertama.</Note>}
          </Card>
          <Card title="Tahapan pembibitan">
            <div className="stack" style={{ gap: 10 }}>
              <div><Badge tone="blue">Tahap 1</Badge> <strong className="small">Pre-nursery</strong><div className="tiny muted">Penerimaan kecambah, penanaman media, penyiraman, pemupukan awal, pengamatan kesehatan.</div></div>
              <div><Badge tone="green">Tahap 2</Badge> <strong className="small">Main nursery</strong><div className="tiny muted">Pemindahan, pertumbuhan daun dan akar, pemupukan, gulma, seleksi abnormal, kesiapan tanam.</div></div>
              <Note>Indikator: bibit sehat, perlu perhatian, dan gagal tumbuh. Tidak semua bibit tumbuh sempurna.</Note>
              <Note tone="info">Biaya media, tenaga kerja, pupuk, perawatan, dan transportasi dicatat otomatis ke dalam pembukuan investasi.</Note>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  const preProgress = Math.min(100, n.preStageDays / 60 * 100);
  const mainProgress = Math.min(100, n.mainStageDays / 150 * 100);
  return (
    <div className="stack">
      <PageHeader title="Pembibitan Berjalan" description={`Varietas ${varietyById(n.varietyId).name} · mulai ${n.startedOn}`} actions={<Badge tone="gold">Total {totalDays} hari</Badge>} />
      <div className="grid-4">
        <Stat label="Bibit sehat" value={n.healthy} tone="green" foot={`dari ${n.seeds} kecambah`} />
        <Stat label="Perlu perhatian" value={n.attention} tone="gold" />
        <Stat label="Gagal tumbuh" value={n.failed} tone="red" />
        <Stat label="Afkir / siap tanam" value={`${n.culled} / ${n.ready}`} foot="Seleksi abnormal" />
      </div>
      <div className="grid-2">
        <Card title="Progres tahapan">
          <div className="tiny muted mb-2">Pre-nursery ({n.preStageDays} hari)</div><Progress value={preProgress} />
          <div className="tiny muted mt-4 mb-2">Main nursery ({n.mainStageDays} hari)</div><Progress value={mainProgress} />
          <div className="seed-anim mt-4">
            {[12, 20, 30, 42, 54].map((h, i) => <span key={i} style={{ width: 10, height: h, opacity: .4 + i * .15, animationDelay: `${i * 0.2}s` }} />)}
          </div>
          <div className="tiny muted mt-2">Visualisasi pertumbuhan bertahap (kecambah → bibit siap tanam)</div>
        </Card>
        <Card title="Rincian biaya pembibitan">
          {Object.entries(n.costs).map(([k, v]) => <div key={k} className="row tiny"><span className="muted" style={{ textTransform: 'capitalize' }}>{k}</span><strong style={{ marginLeft: 'auto' }}>{rupiah(v)}</strong></div>)}
          <div className="row tiny mt-4"><span><Wallet size={12} /> Total tercatat di buku investasi</span><strong style={{ marginLeft: 'auto' }}>{rupiah(Object.values(n.costs).reduce((a, b) => a + b, 0))}</strong></div>
        </Card>
      </div>
      <Card title="Aksi pembibitan" subtitle="Setiap aksi memajukan waktu simulasi dan memengaruhi keberhasilan bibit">
        <div className="grid-3">
          {ACTIONS.map((a) => <button key={a.id} className="choice" onClick={() => apply((g) => tendNursery(g, a.id))}>
            <div className="row"><span className="icon">{a.icon}</span><strong className="name">{a.label}</strong></div>
            <div className="desc">{a.desc}</div>
            <div className="tiny muted mt-2">+{a.days} hari simulasi</div>
          </button>)}
        </div>
      </Card>
      <Card title="Catatan pembibitan"><div className="stack tiny" style={{ gap: 5 }}>{n.log.map((l, i) => <div key={i}>• {l}</div>)}</div></Card>
      <div className="row"><button className="btn primary" disabled={n.ready < pop.totalPalms} onClick={() => go('penanaman')}>Lanjut ke penanaman ({n.ready}/{pop.totalPalms} bibit siap)</button>
        {n.ready < pop.totalPalms && <span className="tiny muted">Kekurangan bibit akan dibeli otomatis saat penanaman (asumsi simulasi).</span>}</div>
    </div>
  );
}
