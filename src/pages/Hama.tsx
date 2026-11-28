import React, { useState } from 'react';
import { AlertTriangle, Bug, CheckCircle2, Microscope, ShieldAlert } from 'lucide-react';
import { treatPest } from '../engine/simulation';
import { rupiah } from '../engine/utils';
import { useGame } from '../state/gameStore';
import { Badge, Card, DataTable, Note, PageHeader, Progress, Stat } from '../components/common';

const PEST_LIBRARY = [
  { name: 'Ulat pemakan daun', agent: 'Setora postornata / thosea spp.', symptoms: 'Daun robek berlubang, kotoran ulat di permukaan daun.', impact: 'Penurunan luas daun dan fotosintesis.', control: 'Pengendalian hayati (parasitoid) dan insektisida selektif bila ambang lakat terlampaui.' },
  { name: 'Kumbang tanduk', agent: 'Oryctes rhinoceros', symptoms: 'Lubang pada pangkal batang, daun muda robek dan mengering.', impact: 'Kerusakan merusak titik tumbuh pada tanaman muda.', control: 'Sanitasi tunggul, perangkap feromon, dan pengendalian hayati.' },
  { name: 'Tikus', agent: 'Rattus spp.', symptoms: 'Lubang sarang, buah/tandan dimakan, jejak gigitan.', impact: 'Kehilangan hasil langsung dan kerusakan tandan.', control: 'Sanitasi kebun, perangkap, dan pengendalian populasi terpadu.' },
  { name: 'Ganoderma', agent: 'Ganoderma boninense', symptoms: 'Jamur merah di pangkal batang, daun menguning, batang lapuk.', impact: 'Penyakit pangkal batang paling merugikan pada perkebunan sawit.', control: 'Drainase baik, sanitasi, tanaman penutup, dan penggantian pohon sakit.' },
  { name: 'Busuk pangkal batang', agent: 'Kompleks patogen tanah', symptoms: 'Pangkal batang berubah warna, mengeluarkan cairan, daun layu.', impact: 'Pohon mati bertahap; risiko tinggi pada lahan genangan.', control: 'Perbaikan tata air dan penghindaran luka pada pangkal batang.' },
  { name: 'Kanker batang', agent: 'Fusarium spp. /obot', symptoms: 'Lesi mengelupas pada batang, getah keluar, pertumbuhan terhambat.', impact: 'Penurunan produktivitas kronis.', control: 'Pengawasan rutin dan penghapusan jaringan terinfeksi.' },
];

export function Hama() {
  const { game, apply } = useGame();
  const [tab, setTab] = useState<'aktif' | 'riwayat' | 'pustaka'>('aktif');
  if (!game) return null;
  const active = game.pests.filter((p) => !p.resolved);
  const resolved = game.pests.filter((p) => p.resolved);
  const sick = game.palms.filter((p) => p.health !== 'sehat').length;
  const avgStress = game.palms.reduce((a, p) => a + p.stress, 0) / Math.max(1, game.palms.length);

  return (
    <div className="stack">
      <PageHeader title="Hama & Penyakit" description="Enam gangguan utama dengan gejala, dampak, dan pengendalian terpadu. Serangan menurunkan kesehatan secara bertahap." actions={<Badge tone={active.length ? 'red' : 'green'}>{active.length} aktif</Badge>} />
      <div className="grid-4">
        <Stat label="Serangan aktif" value={active.length} tone={active.length ? 'red' : 'green'} foot={active.length ? 'Perlu penanganan' : 'Tidak ada serangan'} />
        <Stat label="Pohon terganggu" value={sick} foot={`dari ${game.palms.length} pohon`} tone="gold" />
        <Stat label="Cekaman rata-rata" value={`${Math.round(avgStress * 100)}%`} foot="Akumulasi stres air dan OPT" />
        <Stat label="Biaya pengendalian" value={rupiah(game.pests.reduce((a, p) => a + p.cost * 0.8, 0))} foot="Estimasi aktual setelah diskon" />
      </div>

      <div className="tabs">
        <button className={tab === 'aktif' ? 'active' : ''} onClick={() => setTab('aktif')}>Serangan aktif ({active.length})</button>
        <button className={tab === 'riwayat' ? 'active' : ''} onClick={() => setTab('riwayat')}>Riwayat ({resolved.length})</button>
        <button className={tab === 'pustaka' ? 'active' : ''} onClick={() => setTab('pustaka')}>Pustaka OPT ({PEST_LIBRARY.length})</button>
      </div>

      {tab === 'aktif' && (
        active.length ? <div className="grid-2">{active.map((p) => (
          <Card key={p.id} title={<span><Bug size={15} /> {p.pest}</span>} subtitle={`Blok ${game.blocks.find((b) => b.id === p.blockId)?.number ?? '-'} · terdeteksi ${p.date}`} actions={<Badge tone="red">Aktif</Badge>}>
            <div className="row tiny"><span>Tingkat keparahan</span><strong style={{ marginLeft: 'auto' }}>{Math.round(p.severity * 100)}%</strong></div>
            <div className="mt-2"><Progress value={p.severity * 100} /></div>
            <Note tone="warn" className="mt-4"><strong>Gejala:</strong> {p.symptoms}</Note>
            <div className="row mt-4" style={{ justifyContent: 'space-between' }}>
              <div className="tiny muted">Estimasi biaya pengendalian: <strong>{rupiah(p.cost * 0.8)}</strong></div>
              <button className="btn primary" onClick={() => apply((g) => treatPest(g, p.id))}><ShieldAlert size={14} /> Lakukan pengendalian</button>
            </div>
            <div className="tiny muted mt-2">Pemulihan bersifat bertahap ({Math.round(p.recovery * 100)}% per perlakuan), bukan sembuh instan.</div>
          </Card>
        ))}</div> : <Card><Note tone="good">Tidak ada serangan aktif. Pengawasan tetap berjalan setiap bulan sesuai tingkat tekanan hama pada pengaturan.</Note></Card>
      )}

      {tab === 'riwayat' && <Card title="Riwayat penanganan">
        <DataTable empty="Belum ada serangan yang ditangani."
          columns={[
            { key: 'd', label: 'Tanggal', render: (r) => r.date },
            { key: 'p', label: 'OPT', render: (r) => r.pest },
            { key: 'b', label: 'Blok', render: (r) => `#${game.blocks.find((b) => b.id === r.blockId)?.number ?? '-'}` },
            { key: 's', label: 'Keparahan', render: (r) => `${Math.round(r.severity * 100)}%` },
            { key: 'c', label: 'Biaya', render: (r) => rupiah(r.cost * 0.8) },
            { key: 'r', label: 'Status', render: (r) => <Badge tone="green"><CheckCircle2 size={11} /> Ditangani</Badge> },
          ]} rows={resolved} />
      </Card>}

      {tab === 'pustaka' && (
        <div className="grid-3">
          {PEST_LIBRARY.map((p) => <Card key={p.name} title={<span><Microscope size={15} /> {p.name}</span>} subtitle={p.agent}>
            <div className="tiny"><strong>Gejala:</strong> {p.symptoms}</div>
            <div className="tiny mt-2"><strong>Dampak:</strong> {p.impact}</div>
            <div className="tiny mt-2"><strong>Pengendalian:</strong> {p.control}</div>
          </Card>)}
        </div>
      )}

      {active.length > 0 && <Note tone="danger"><AlertTriangle size={13} /> Klik “Lakukan pengendalian” pada setiap serangan. Pengabaian akan terus menurunkan skor kesehatan dan produksi bulan berikutnya.</Note>}
      <div className="row tiny muted"><Bug size={12} /> Tekanan hama dapat diubah di Pengaturan. Mode Pemula memiliki tekanan lebih rendah.</div>
    </div>
  );
}
