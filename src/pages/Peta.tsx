import React, { useState } from 'react';
import { MapPinned, TreePalm } from 'lucide-react';
import { soilById } from '../data/soils';
import { varietyById } from '../data/varieties';
import { calculatePopulation } from '../engine/population';
import { diffMonths } from '../engine/utils';
import { useGame } from '../state/gameStore';
import { FarmCanvas } from '../components/FarmCanvas';
import { Badge, Card, DataTable, Note, PageHeader, Tabs } from '../components/common';

type MapMode = 'normal' | 'health' | 'soil' | 'productivity';
type View = 'estate' | 'block' | 'facilities';

export function Peta() {
  const { game } = useGame();
  const [mode, setMode] = useState<MapMode>('normal');
  const [view, setView] = useState<View>('estate');
  const [blockId, setBlockId] = useState<string | undefined>();
  const [selected, setSelected] = useState<string | null>(null);
  if (!game) return null;
  const pop = calculatePopulation(game.profile);
  const palm = game.palms.find((p) => p.id === selected);

  return (
    <div className="stack">
      <PageHeader title="Peta dan Pembagian Blok" description="Visualisasi kebun, fasilitas, dan kondisi tiap blok." actions={<Badge tone="green">{game.blocks.length} blok</Badge>} />
      <Card title={<span><MapPinned size={15} /> Peta perkebunan</span>} subtitle="Klik pohon untuk melihat identitasnya. Gunakan tombol zoom pada peta."
        actions={<div className="row"><select style={{ width: 150 }} value={mode} onChange={(e) => setMode(e.target.value as MapMode)}>
          <option value="normal">Tampilan normal</option><option value="health">Peta kesehatan</option>
          <option value="soil">Peta jenis tanah</option><option value="productivity">Peta produktivitas</option>
        </select><select style={{ width: 140 }} value={view} onChange={(e) => { setView(e.target.value as View); setBlockId(undefined); }}>
          <option value="estate">Seluruh kebun</option><option value="block">Per blok</option><option value="facilities">Fasilitas</option>
        </select></div>}>
        {view === 'block' && <div className="row mb-2"><select style={{ width: 180 }} defaultValue="" onChange={(e) => setBlockId(e.target.value || undefined)}>
          <option value="">Pilih blok…</option>{game.blocks.map((b) => <option key={b.id} value={b.id}>Blok {b.number}</option>)}
        </select></div>}
        <FarmCanvas game={game} view={view} blockId={blockId || undefined} mapMode={mode} height={460} onSelect={(p) => setSelected(p.id)} />
        {palm && (
          <div className="card tight mt-2" style={{ background: 'var(--slate-50)' }}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <div><strong className="small">Pohon {palm.id} · Blok {game.blocks.find((b) => b.id === palm.blockId)?.number}</strong>
                <div className="tiny muted">Varietas {varietyById(palm.varietyId).name} · Tanah {soilById(palm.soilTypeId).name} · Generasi {palm.generation}</div></div>
              <Badge tone={palm.health === 'sehat' ? 'green' : palm.health === 'mati' ? 'red' : 'gold'}>{palm.health}</Badge>
            </div>
            <div className="grid-4 mt-2 tiny">
              <div><span className="muted">Umur</span><br /><strong>{palm.plantedOn ? diffMonths(palm.plantedOn, game.date) : 0} bulan</strong></div>
              <div><span className="muted">Tahap</span><br /><strong>{palm.stage}</strong></div>
              <div><span className="muted">Tinggi</span><br /><strong>{palm.heightM} m</strong></div>
              <div><span className="muted">Total panen</span><br /><strong>{palm.cumulativeKg.toFixed(1)} kg</strong></div>
            </div>
          </div>
        )}
      </Card>

      {mode === 'health' && <Note>Hijau = sehat, kuning = perlu perhatian, merah = bermasalah, abu = mati.</Note>}
      {mode === 'soil' && <Note>Warna pohon mengikuti warna jenis tanah. Lihat menu Tanah untuk karakteristik lengkap.</Note>}
      {mode === 'productivity' && <Note>Biru = TBM, hijau = produktif, kuning = matang, merah = tua/menurun.</Note>}

      <Card title={<span><TreePalm size={15} /> Data blok</span>} subtitle="Perbandingan produktivitas, biaya, dan kondisi antarblok">
        <DataTable columns={[
          { key: 'number', label: 'Blok', render: (r) => `#${r.number}` },
          { key: 'area', label: 'Luas', render: (r) => `${r.areaHa} ha` },
          { key: 'soil', label: 'Jenis tanah', render: (r) => soilById(r.soilTypeId).name },
          { key: 'variety', label: 'Varietas', render: (r) => varietyById(r.varietyId).name },
          { key: 'pop', label: 'Populasi', render: (r) => r.cellCount },
          { key: 'health', label: 'Kesehatan', render: (r) => <Badge tone={r.health > 0.75 ? 'green' : r.health > 0.5 ? 'gold' : 'red'}>{Math.round(r.health * 100)}%</Badge> },
          { key: 'prod', label: 'Produksi blok', render: (r) => `${(game.harvests.filter((h) => h.blockId === r.id).reduce((a, h) => a + h.tbsKg, 0) / 1000).toFixed(2)} t` },
          { key: 'cost', label: 'Biaya blok', render: (r) => moneyShort(game.ledger.filter((e) => e.blockId === r.id).reduce((a, e) => a + e.amount, 0)) },
          { key: 'conservation', label: 'Konservasi', render: (r) => r.conservation ? <Badge tone="gold">Ya</Badge> : '-' },
        ]} rows={game.blocks} />
      </Card>

      <div className="grid-3">
        <Card title="Ringkasan lahan"><div className="tiny stack" style={{ gap: 6 }}>
          <div className="row"><span>Luas bruto</span><strong style={{ marginLeft: 'auto' }}>{game.profile.areaHa} ha</strong></div>
          <div className="row"><span>Area tanam efektif</span><strong style={{ marginLeft: 'auto' }}>{pop.effectiveAreaHa} ha</strong></div>
          <div className="row"><span>Jalan & parit</span><strong style={{ marginLeft: 'auto' }}>{game.profile.roadPct + game.profile.drainPct}%</strong></div>
          <div className="row"><span>Konservasi</span><strong style={{ marginLeft: 'auto' }}>{game.profile.conservationPct}%</strong></div>
          <div className="row"><span>Jarak tanam</span><strong style={{ marginLeft: 'auto' }}>{game.profile.spacingM} × {game.profile.spacingM} m</strong></div>
        </div></Card>
        <Card title="Populasi"><div className="tiny stack" style={{ gap: 6 }}>
          <div className="row"><span>Pohon/ha teoritis</span><strong style={{ marginLeft: 'auto' }}>{pop.grossPalmsPerHa}</strong></div>
          <div className="row"><span>Pohon/ha efektif</span><strong style={{ marginLeft: 'auto' }}>{pop.netPalmsPerHa}</strong></div>
          <div className="row"><span>Total tertanam</span><strong style={{ marginLeft: 'auto' }}>{game.palms.length}</strong></div>
          <div className="row"><span>Cadangan</span><strong style={{ marginLeft: 'auto' }}>{pop.reservePalms}</strong></div>
        </div></Card>
        <Card title="Fasilitas"><div className="tiny stack" style={{ gap: 6 }}>
          <div>🛣️ Jalan kebun: {game.profile.roadPct}% luas</div>
          <div>💧 Parit / kanal: {game.profile.drainPct}% luas</div>
          <div>🏚️ Tempat pengumpulan TBS: 1 unit</div>
          <div>🧰 Gudang peralatan: 1 unit</div>
          <div>🌿 Area konservasi: {game.profile.conservationPct}% luas</div>
        </div></Card>
      </div>
    </div>
  );
}

function moneyShort(v: number) { return `Rp ${(v / 1e6).toFixed(1)} jt`; }
