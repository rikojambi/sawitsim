import React, { useState } from 'react';
import { Boxes, CheckCircle2, Scissors, Timer, Weight } from 'lucide-react';
import { diffMonths, rupiah } from '../engine/utils';
import { harvestBlockNow } from '../engine/simulation';
import { harvestLaborNeed } from '../engine/population';
import { varietyById } from '../data/varieties';
import { useGame } from '../state/gameStore';
import { Badge, Card, DataTable, Field, Note, PageHeader, Stat } from '../components/common';

const METHODS = [
  { id: 'sendiri' as const, label: 'Tenaga sendiri', cost: 70, desc: 'Biaya tunai rendah, tetapi membutuhkan lebih banyak waktu dan tenaga keluarga.' },
  { id: 'tenaga-kerja' as const, label: 'Tenaga kerja harian', cost: 125, desc: 'Upah harian; cocok untuk kebun dengan tenaga kerja lokal tersedia.' },
  { id: 'borongan' as const, label: 'Borongan panen', cost: 95, desc: 'Pembayaran per kg TBS; panen lebih cepat dengan pengawasan lebih ketat.' },
];

export function Panen() {
  const { game, apply } = useGame();
  const [blockId, setBlockId] = useState(game?.blocks[0]?.id ?? '');
  const [method, setMethod] = useState(game?.settings.harvestMethod ?? 'borongan');
  if (!game) return null;
  const totalKg = game.harvests.reduce((a, h) => a + h.tbsKg, 0);
  const totalLoss = game.harvests.reduce((a, h) => a + h.lossKg, 0);
  const totalBunches = game.harvests.reduce((a, h) => a + h.bunches, 0);
  const avgWeight = totalBunches ? game.harvests.reduce((a, h) => a + h.avgBunchKg * h.bunches, 0) / totalBunches : 0;
  const block = game.blocks.find((b) => b.id === blockId) ?? game.blocks[0];
  const blockPalms = game.palms.filter((p) => p.blockId === block.id);
  const ages = blockPalms.map((p) => p.plantedOn ? diffMonths(p.plantedOn, game.date) : 0);
  const ready = blockPalms.filter((p) => {
    const age = p.plantedOn ? diffMonths(p.plantedOn, game.date) : 0;
    return age >= varietyById(p.varietyId).firstHarvestMonths && p.healthScore > 0.05;
  }).length;
  const minAge = ages.length ? Math.min(...ages) : 0;
  const labor = harvestLaborNeed(block.areaHa, blockPalms.length / Math.max(0.01, block.areaHa));
  const last = game.harvests[game.harvests.length - 1];

  return (
    <div className="stack">
      <PageHeader title="Panen TBS" description="Panen bulanan otomatis berdasarkan umur, kesehatan, cuaca, dan status hara. Panen manual tersedia untuk blok tertentu." actions={<Badge tone="green">{game.harvests.length} catatan panen</Badge>} />
      <div className="grid-4">
        <Stat label="Total TBS dipanen" value={`${(totalKg / 1000).toFixed(2)} t`} foot={`${totalBunches.toLocaleString('id-ID')} tandan`} tone="green" />
        <Stat label="Kehilangan hasil" value={`${(totalLoss / 1000).toFixed(2)} t`} foot={`${totalKg ? (totalLoss / (totalKg + totalLoss) * 100).toFixed(1) : 0}% dari total`} tone="gold" />
        <Stat label="Berat tandan rata-rata" value={`${avgWeight.toFixed(1)} kg`} foot="Rata-rata tertimbang" />
        <Stat label="Stok TBS siap jual" value={`${(game.stockKg / 1000).toFixed(2)} t`} foot={`Harga ${rupiah(game.sales[game.sales.length - 1]?.pricePerKg ?? 0)}/kg terakhir`} />
      </div>

      <div className="grid-2">
        <Card title={<span><Scissors size={15} /> Panen blok sekarang</span>} subtitle="Panen manual memproses satu blok pada tanggal simulasi saat ini">
          <Field label="Blok"><select value={blockId} onChange={(e) => setBlockId(e.target.value)}>{game.blocks.map((b) => <option key={b.id} value={b.id}>Blok {b.number} · {b.cellCount} pohon</option>)}</select></Field>
          <Field label="Metode panen">
            <div className="stack" style={{ gap: 6 }}>
              {METHODS.map((m) => <button key={m.id} className={`choice ${method === m.id ? 'selected' : ''}`} onClick={() => setMethod(m.id)}>
                <div className="row"><strong className="name">{m.label}</strong><span className="tiny muted" style={{ marginLeft: 'auto' }}>{rupiah(m.cost)}/kg</span></div>
                <div className="desc">{m.desc}</div>
              </button>)}
            </div>
          </Field>
          <div className="grid-2 tiny">
            <div><span className="muted">Pohon produktif</span><strong style={{ marginLeft: 'auto' }}>{ready}/{blockPalms.length}</strong></div>
            <div><span className="muted">Umur termuda</span><strong style={{ marginLeft: 'auto' }}>{minAge} bulan</strong></div>
            <div><span className="muted">Tenaga kerja</span><strong style={{ marginLeft: 'auto' }}>{labor} orang/hari</strong></div>
            <div><span className="muted">Biaya/kg (metode)</span><strong style={{ marginLeft: 'auto' }}>{rupiah(METHODS.find((m) => m.id === method)?.cost ?? 0)}</strong></div>
          </div>
          <div className="row mt-4"><button className="btn primary" disabled={!ready || !game.palms.length} onClick={() => apply((g) => harvestBlockNow({ ...g, settings: { ...g.settings, harvestMethod: method } }, block.id))}><Scissors size={14} /> Panen Blok {block.number}</button>
            {!ready && <span className="tiny muted">Belum ada pohon yang mencapai umur panen pertama.</span>}</div>
          <Note tone="info" className="mt-4">Metode panen yang dipilih disimpan ke pengaturan dan dipakai untuk panen otomatis berikutnya. Panen otomatis berjalan setiap bulan tanpa perlu klik.</Note>
        </Card>

        <Card title={<span><Boxes size={15} /> Kualitas tandan terakhir</span>} subtitle={last ? `Panen ${last.date} · Blok ${game.blocks.find((b) => b.id === last.blockId)?.number}` : 'Belum ada panen'}>
          {last ? <>
            <div className="grid-3">
              <div className="stat-card tight"><div className="label">Matang</div><div className="value" style={{ fontSize: 18 }}>{last.ripePct}%</div></div>
              <div className="stat-card tight"><div className="label">Mentah</div><div className="value" style={{ fontSize: 18 }}>{last.rawPct}%</div></div>
              <div className="stat-card tight"><div className="label">Terlalu matang</div><div className="value" style={{ fontSize: 18 }}>{last.overripePct}%</div></div>
            </div>
            <div className="grid-2 mt-4 tiny">
              <div className="row"><span>Tandan dipanen</span><strong style={{ marginLeft: 'auto' }}>{last.bunches}</strong></div>
              <div className="row"><span>Berat rata-rata</span><strong style={{ marginLeft: 'auto' }}>{last.avgBunchKg} kg</strong></div>
              <div className="row"><span>TBS bersih</span><strong style={{ marginLeft: 'auto' }}>{(last.tbsKg / 1000).toFixed(2)} t</strong></div>
              <div className="row"><span>Buah lepas</span><strong style={{ marginLeft: 'auto' }}>{last.looseFruitsKg} kg</strong></div>
              <div className="row"><span>Pemanen</span><strong style={{ marginLeft: 'auto' }}>{last.laborers} orang</strong></div>
              <div className="row"><span>Biaya panen</span><strong style={{ marginLeft: 'auto' }}>{rupiah(last.cost)}</strong></div>
            </div>
            <Note tone="warn" className="mt-4">Buah mentah dan terlalu matang menurunkan rendemen. Kehilangan panen berasal dari buah lepas, tandan tertinggal, dan transportasi.</Note>
          </> : <Note>Belum ada panen. Panen otomatis mulai saat pohon mencapai umur panen varietas.</Note>}
        </Card>
      </div>

      <Card title="Riwayat panen per blok">
        <DataTable empty="Belum ada panen."
          columns={[
            { key: 'd', label: 'Tanggal', render: (r) => r.date },
            { key: 'b', label: 'Blok', render: (r) => `#${game.blocks.find((b) => b.id === r.blockId)?.number ?? '-'}` },
            { key: 't', label: 'Tandan', render: (r) => r.bunches },
            { key: 'w', label: 'Berat', render: (r) => `${r.avgBunchKg} kg` },
            { key: 'kg', label: 'TBS bersih', render: (r) => `${(r.tbsKg / 1000).toFixed(2)} t` },
            { key: 'l', label: 'Loss', render: (r) => `${r.lossKg} kg` },
            { key: 'm', label: 'Metode', render: (r) => METHODS.find((m) => m.id === r.method)?.label ?? r.method },
            { key: 'c', label: 'Biaya', render: (r) => rupiah(r.cost) },
          ]} rows={[...game.harvests].reverse()} />
      </Card>
      <div className="row tiny muted"><Timer size={12} /><Weight size={12} /><CheckCircle2 size={12} /> Rotasi panen ideal adalah 14–21 hari sekali per blok. Sistem menghitung produksi bulanan dari kurva umur dan faktor lingkungan.</div>
    </div>
  );
}
