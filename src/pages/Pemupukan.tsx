import React, { useState } from 'react';
import { Beaker, Droplets, FlaskConical, Leaf, Sprout, TestTube2 } from 'lucide-react';
import { fertilizerNeed } from '../engine/population';
import { applyFertilizer } from '../engine/simulation';
import { rupiah } from '../engine/utils';
import { useGame } from '../state/gameStore';
import { Badge, Card, DataTable, Field, Note, PageHeader, Progress, Stat } from '../components/common';

const FERT_COLORS: Record<string, string> = {
  Urea: '#16a34a', ZA: '#65a30d', 'SP-36': '#2563eb', TSP: '#3b82f6', KCl: '#7c3aed',
  Kieserite: '#0891b2', Dolomit: '#94a3b8', Borat: '#f59e0b', 'Pupuk organik': '#78350f',
};

export function Pemupukan() {
  const { game, apply } = useGame();
  const [blockId, setBlockId] = useState(game?.blocks[0]?.id ?? '');
  const [type, setType] = useState('Urea');
  const [dose, setDose] = useState<number | null>(null);
  if (!game) return null;
  const block = game.blocks.find((b) => b.id === blockId) ?? game.blocks[0];
  const types = Object.keys(game.settings.fertilizerPrices);
  const baseDose = dose ?? game.settings.fertilizerDoses[type] ?? 100;
  const kg = fertilizerNeed(block?.areaHa ?? 0, baseDose, 0.92);
  const cost = kg * (game.settings.fertilizerPrices[type] ?? 5000) + (block?.areaHa ?? 0) * game.settings.laborWage * 0.35;
  const totalKg = game.fertilizers.reduce((a, f) => a + f.totalKg, 0);
  const totalCost = game.fertilizers.reduce((a, f) => a + f.cost, 0);
  const byType = types.map((t) => ({ t, kg: game.fertilizers.filter((f) => f.type === t).reduce((a, f) => a + f.totalKg, 0) }));

  return (
    <div className="stack">
      <PageHeader title="Pemupukan Berimbang" description="Sembilan jenis pupuk dengan dosis yang disesuaikan terhadap umur tanaman dan karakteristik tanah. Bukan dosis universal." actions={<Badge tone="green">{game.fertilizers.length} aplikasi</Badge>} />
      <div className="grid-4">
        <Stat label="Total pupuk terpakai" value={`${(totalKg / 1000).toFixed(2)} t`} foot={`${game.fertilizers.length} aplikasi`} tone="green" />
        <Stat label="Total biaya pupuk" value={rupiah(totalCost)} foot="Termasuk tenaga aplikasi" tone="gold" />
        <Stat label="Efisiensi rata-rata" value={`${Math.round(game.fertilizers.reduce((a, f) => a + f.efficiency, 0) / Math.max(1, game.fertilizers.length) * 100)}%`} foot="Dipengaruhi kesuburan tanah" />
        <Stat label="Status hara blok" value={`${Math.round((block?.health ?? 0) * 100)}%`} foot={`Blok ${block?.number ?? '-'}`} />
      </div>

      <div className="grid-2">
        <Card title={<span><FlaskConical size={15} /> Aplikasi pupuk</span>} subtitle="Dosis dasar adalah asumsi simulasi dan dapat diubah pada Pengaturan">
          <Field label="Blok tujuan"><select value={blockId} onChange={(e) => setBlockId(e.target.value)}>{game.blocks.map((b) => <option key={b.id} value={b.id}>Blok {b.number} · {b.areaHa} ha</option>)}</select></Field>
          <Field label="Jenis pupuk">
            <div className="choice-grid">
              {types.map((t) => (
                <button key={t} className={`choice ${type === t ? 'selected' : ''}`} onClick={() => { setType(t); setDose(null); }}>
                  <div className="name"><span className="swatch" style={{ background: FERT_COLORS[t] ?? '#64748b' }} />{t}</div>
                  <div className="desc">{rupiah(game.settings.fertilizerPrices[t] ?? 0)}/kg</div>
                </button>
              ))}
            </div>
          </Field>
          <Field label={`Dosis (kg/ha): ${baseDose}`}>
            <input type="range" min="0" max={type === 'Pupuk organik' ? 3000 : type === 'Dolomit' ? 500 : 300} step={type === 'Borat' ? 1 : 5} value={baseDose} onChange={(e) => setDose(Number(e.target.value))} />
          </Field>
          <div className="card tight" style={{ background: 'var(--slate-50)' }}>
            <div className="row tiny"><span>Kebutuhan pupuk</span><strong style={{ marginLeft: 'auto' }}>{kg.toFixed(1)} kg</strong></div>
            <div className="row tiny"><span>Biaya bahan</span><strong style={{ marginLeft: 'auto' }}>{rupiah(kg * (game.settings.fertilizerPrices[type] ?? 0))}</strong></div>
            <div className="row tiny"><span>Tenaga aplikasi</span><strong style={{ marginLeft: 'auto' }}>{rupiah((block?.areaHa ?? 0) * game.settings.laborWage * 0.35)}</strong></div>
            <div className="row tiny mt-2"><span><strong>Total</strong></span><strong style={{ marginLeft: 'auto', color: '#15803d' }}>{rupiah(cost)}</strong></div>
          </div>
          <div className="row mt-2"><button className="btn primary" disabled={cost <= 0 || !game.palms.length} onClick={() => apply((g) => applyFertilizer(g, block.id, type, baseDose))}><Droplets size={14} /> Aplikasikan sekarang</button></div>
          {!game.palms.length && <Note tone="warn">Pemupukan dapat dicatat, tetapi hanya memengaruhi produksi setelah tanaman ditanam.</Note>}
        </Card>

        <Card title={<span><Beaker size={15} /> Komposisi penggunaan</span>} subtitle="Proporsi pupuk mengikuti kebutuhan hara; bukan semua jenis diberikan setiap saat">
          <div className="stack" style={{ gap: 8 }}>
            {byType.map(({ t, kg: k }) => (
              <div key={t} className="row tiny">
                <span style={{ width: 100 }}>{t}</span>
                <div style={{ flex: 1 }}><Progress value={k / Math.max(1, totalKg) * 100} /></div>
                <span className="muted" style={{ width: 56, textAlign: 'right' }}>{k.toFixed(0)} kg</span>
              </div>
            ))}
          </div>
          <Note tone="info" className="mt-4">Sistem otomatis ({game.settings.autoFertilize ? 'AKTIF' : 'nonaktif'}) memberikan Urea, SP-36, KCl pada tanaman muda dan Urea, ZA, KCl, Borat pada tanaman menghasilkan, pada bulan Februari, Mei, Agustus, dan November. Dolomit ditambahkan bila pH tanah di bawah 5,5.</Note>
          <Note tone="warn">Pupuk organik dan kompos meningkatkan bahan organik serta daya menahan air; overdosis pupuk mineral dapat menurunkan efisiensi.</Note>
        </Card>
      </div>

      <Card title="Riwayat aplikasi pupuk">
        <DataTable empty="Belum ada pemupukan tercatat."
          columns={[
            { key: 'd', label: 'Tanggal', render: (r) => r.date },
            { key: 'b', label: 'Blok', render: (r) => `#${game.blocks.find((b) => b.id === r.blockId)?.number ?? '-'}` },
            { key: 't', label: 'Jenis', render: (r) => <Badge tone="green">{r.type}</Badge> },
            { key: 'dose', label: 'Dosis', render: (r) => `${r.kgPerHa} kg/ha` },
            { key: 'kg', label: 'Total', render: (r) => `${r.totalKg.toFixed(1)} kg` },
            { key: 'e', label: 'Efisiensi', render: (r) => `${Math.round(r.efficiency * 100)}%` },
            { key: 'c', label: 'Biaya', render: (r) => rupiah(r.cost) },
          ]} rows={game.fertilizers} />
      </Card>
      <div className="row tiny muted"><TestTube2 size={12} /><Sprout size={12} /><Leaf size={12} /> Dosis pada halaman ini adalah asumsi simulasi, bukan rekomendasi agronomi resmi. Lakukan analisis tanah sebelum menetapkan dosis aktual.</div>
    </div>
  );
}
