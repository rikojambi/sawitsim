import React, { useState } from 'react';
import { ClipboardList, Leaf, Scissors, Shovel, Truck, Wrench } from 'lucide-react';
import { performMaintenance } from '../engine/simulation';
import { rupiah } from '../engine/utils';
import { useGame } from '../state/gameStore';
import { Badge, Card, DataTable, Field, Note, PageHeader, Stat } from '../components/common';

const ACTIVITIES = [
  { id: 'Pembersihan gulma di piringan', icon: <Leaf size={14} />, base: 650000, desc: 'Gulma bersaing dengan tanaman muda; perlu dilakukan berkala.' },
  { id: 'Pemupukan dan piringan', icon: <Shovel size={14} />, base: 800000, desc: 'Perbaikan aplikasi pupuk di sekitar piringan tanaman.' },
  { id: 'Pangkas pelepah kering', icon: <Scissors size={14} />, base: 720000, desc: 'Pelepah kering dipangkas untuk memudahkan panen dan mengurangi sarang hama.' },
  { id: 'Perbaikan jalan kebun', icon: <Wrench size={14} />, base: 1500000, desc: 'Jalan rusak menghambat pengangkutan TBS dan meningkatkan biaya.' },
  { id: 'Pembersihan parit / kanal', icon: <Shovel size={14} />, base: 900000, desc: 'Drainase yang baik mencegah genangan dan Ganoderma.' },
  { id: 'Pengawasan dan administrasi', icon: <ClipboardList size={14} />, base: 400000, desc: 'Pencatatan produksi, tenaga kerja, dan pengawasan lapang.' },
  { id: 'Transportasi internal', icon: <Truck size={14} />, base: 550000, desc: 'Angkut pupuk, bibit, dan hasil panen di dalam kebun.' },
];

export function Pemeliharaan() {
  const { game, apply } = useGame();
  const [activity, setActivity] = useState(ACTIVITIES[0].id);
  const [blockId, setBlockId] = useState<string>('');
  const [cost, setCost] = useState<number>(ACTIVITIES[0].base);
  if (!game) return null;
  const selected = ACTIVITIES.find((a) => a.id === activity) ?? ACTIVITIES[0];
  const total = game.maintenances.reduce((a, m) => a + m.cost, 0);
  const routineAuto = game.history.reduce((a, h) => a + h.cost, 0);

  return (
    <div className="stack">
      <PageHeader title="Pemeliharaan Kebun" description="Catatan aktivitas lapang, biaya tenaga kerja, dan kondisi blok. Biaya rutin otomatis dicatat setiap bulan." actions={<Badge tone="green">{game.maintenances.length} aktivitas</Badge>} />
      <div className="grid-3">
        <Stat label="Biaya aktivitas manual" value={rupiah(total)} foot={`${game.maintenances.length} catatan`} tone="gold" />
        <Stat label="Biaya rutin otomatis" value={rupiah(game.settings.maintenanceCost * Math.max(1, game.monthIndex))} foot="Jalan, parit, administrasi" />
        <Stat label="Rata-rata kesehatan blok" value={`${Math.round(game.blocks.reduce((a, b) => a + b.health, 0) / Math.max(1, game.blocks.length) * 100)}%`} foot="Pemeliharaan menaikkan indeks kesehatan" tone="green" />
      </div>

      <div className="grid-2">
        <Card title="Laksanakan aktivitas" subtitle="Setiap aktivitas langsung mengurangi saldo kas dan tercatat di buku besar">
          <Field label="Jenis aktivitas"><select value={activity} onChange={(e) => { setActivity(e.target.value); setCost(ACTIVITIES.find((a) => a.id === e.target.value)?.base ?? 500000); }}>{ACTIVITIES.map((a) => <option key={a.id}>{a.id}</option>)}</select></Field>
          <Field label="Blok (opsional)"><select value={blockId} onChange={(e) => setBlockId(e.target.value)}><option value="">Seluruh kebun</option>{game.blocks.map((b) => <option key={b.id} value={b.id}>Blok {b.number}</option>)}</select></Field>
          <Field label={`Biaya (Rp) · asumsi simulasi ${rupiah(selected.base)}`}><input type="number" value={cost} onChange={(e) => setCost(Number(e.target.value))} /></Field>
          <Note tone="info">{selected.desc}</Note>
          <div className="row mt-2"><button className="btn primary" disabled={cost <= 0} onClick={() => apply((g) => performMaintenance(g, activity, blockId || undefined, cost))}><Shovel size={14} /> Catat & laksanakan</button></div>
        </Card>
        <Card title="Kondisi blok" subtitle="Indeks kesehatan naik saat pemeliharaan atau pemupukan dilakukan">
          <div className="stack" style={{ gap: 8 }}>
            {game.blocks.map((b) => (
              <div key={b.id} className="row tiny">
                <strong style={{ width: 62 }}>Blok {b.number}</strong>
                <div style={{ flex: 1 }}><div className="progress"><div style={{ width: `${b.health * 100}%` }} /></div></div>
                <span className="muted" style={{ width: 36, textAlign: 'right' }}>{Math.round(b.health * 100)}%</span>
                <Badge tone={b.conservation ? 'gold' : 'gray'}>{b.conservation ? 'Konservasi' : 'Produktif'}</Badge>
              </div>
            ))}
          </div>
          <Note tone="warn" className="mt-4">Gulma yang tidak dikendalikan, pelepah kering, dan drainase tersumbat meningkatkan cekaman tanaman dan menurunkan produksi pada simulasi bulanan.</Note>
        </Card>
      </div>

      <Card title="Riwayat pemeliharaan">
        <DataTable empty="Belum ada aktivitas manual. Biaya rutin otomatis tetap dicatat di Keuangan."
          columns={[
            { key: 'd', label: 'Tanggal', render: (r) => r.date },
            { key: 'a', label: 'Aktivitas', render: (r) => r.activity },
            { key: 'b', label: 'Blok', render: (r) => r.blockId ? `#${game.blocks.find((b) => b.id === r.blockId)?.number ?? '-'}` : 'Semua' },
            { key: 'c', label: 'Biaya', render: (r) => rupiah(r.cost) },
            { key: 'n', label: 'Catatan', render: (r) => r.note },
          ]} rows={game.maintenances} />
      </Card>
    </div>
  );
}
