import React, { useState } from 'react';
import { CheckCircle2, Grid3X3, MapPin, Sprout, Trees } from 'lucide-react';
import { calculatePopulation } from '../engine/population';
import { diffMonths } from '../engine/utils';
import { plantSeedlings } from '../engine/simulation';
import { varietyById } from '../data/varieties';
import { soilById } from '../data/soils';
import { useGame } from '../state/gameStore';
import { FarmCanvas } from '../components/FarmCanvas';
import { Badge, Card, DataTable, Field, Note, PageHeader, Stat } from '../components/common';

export function Penanaman({ go }: { go: (id: string) => void }) {
  const { game, apply } = useGame();
  const [showMap, setShowMap] = useState(false);
  if (!game) return null;
  const pop = calculatePopulation(game.profile);
  const planted = game.palms.length;
  const cycle = game.cycles[game.cycles.length - 1];

  return (
    <div className="stack">
      <PageHeader title="Penanaman & Identitas Tanaman" description="Penanaman pada pola segitiga dengan identitas unik setiap pohon dan siklus tanam." actions={<Badge tone="green">Generasi {game.generation}</Badge>} />
      <div className="grid-4">
        <Stat label="Populasi target" value={pop.totalPalms} foot={`${pop.netPalmsPerHa} pohon/ha efektif`} />
        <Stat label="Tertanam" value={planted} foot={`${Math.round(planted / Math.max(1, pop.totalPalms) * 100)}% dari target`} tone="green" />
        <Stat label="Bibit tersedia" value={game.nursery?.ready ?? 0} foot={game.nursery ? 'Hasil pembibitan' : 'Belum ada pembibitan'} />
        <Stat label="Umur tanaman" value={`${cycle ? diffMonths(cycle.startedOn, game.date) : 0} bln`} foot={cycle ? `Mulai ${cycle.startedOn}` : '-'} tone="gold" />
      </div>

      <div className="grid-2">
        <Card title={<span><Grid3X3 size={15} /> Pola tanam dan lahan</span>} subtitle="Perhitungan populasi mengikuti jarak tanam segitiga dengan pengurangan area non-tanam">
          <div className="grid-2 tiny">
            <div className="row"><span>Luas bruto</span><strong style={{ marginLeft: 'auto' }}>{game.profile.areaHa} ha</strong></div>
            <div className="row"><span>Luas efektif</span><strong style={{ marginLeft: 'auto' }}>{pop.effectiveAreaHa} ha</strong></div>
            <div className="row"><span>Jarak tanam</span><strong style={{ marginLeft: 'auto' }}>{game.profile.spacingM} × {game.profile.spacingM} m</strong></div>
            <div className="row"><span>Populasi teoritis</span><strong style={{ marginLeft: 'auto' }}>{pop.grossPalmsPerHa}/ha</strong></div>
            <div className="row"><span>Populasi efektif</span><strong style={{ marginLeft: 'auto' }}>{pop.netPalmsPerHa}/ha</strong></div>
            <div className="row"><span>Area non-tanam</span><strong style={{ marginLeft: 'auto' }}>{pop.nonPlantingAreaHa} ha</strong></div>
            <div className="row"><span>Cadangan bibit</span><strong style={{ marginLeft: 'auto' }}>{pop.reservePalms}</strong></div>
            <div className="row"><span>Total bibit dibutuhkan</span><strong style={{ marginLeft: 'auto' }}>{pop.seedlingsNeeded}</strong></div>
          </div>
          <div className="mt-4">
            <Field label={`Jarak tanam (meter) – saat ini ${game.profile.spacingM} m`}>
              <input type="range" min="7" max="12" step="0.5" value={game.profile.spacingM} onChange={(e) => apply((g) => ({ ...g, profile: { ...g.profile, spacingM: Number(e.target.value) } }))} />
            </Field>
            <div className="tiny muted">Catatan: mengubah jarak tanam setelah penanaman tidak mengubah pohon yang sudah ada.</div>
          </div>
        </Card>

        <Card title={<span><MapPin size={15} /> Pembagian blok</span>} subtitle={`${game.blocks.length} blok · ${game.blocks.filter((b) => b.conservation).length} area konservasi`}>
          <DataTable columns={[
            { key: 'n', label: 'Blok', render: (r) => `#${r.number}` },
            { key: 'a', label: 'Luas', render: (r) => `${r.areaHa} ha` },
            { key: 'v', label: 'Varietas', render: (r) => varietyById(r.varietyId).name },
            { key: 's', label: 'Tanah', render: (r) => soilById(r.soilTypeId).name },
            { key: 'p', label: 'Pohon', render: (r) => r.cellCount },
          ]} rows={game.blocks} />
          <div className="row mt-2"><button className="btn sm" onClick={() => setShowMap((v) => !v)}>{showMap ? 'Sembunyikan' : 'Tampilkan'} peta blok</button></div>
          {showMap && <div className="mt-2"><FarmCanvas game={game} height={300} view="block" /></div>}
        </Card>
      </div>

      {!planted ? (
        <Card title={<span><Sprout size={15} /> Pelaksanaan penanaman</span>} subtitle="Sistem akan menanam seluruh populasi target; kekurangan bibit dibeli otomatis dengan harga asumsi simulasi.">
          {['planning', 'land-prep', 'nursery'].includes(game.phase) ? (
            <>
              {game.phase === 'planning' && <Note tone="warn">Persiapan lahan belum dilakukan. Sebaiknya lakukan persiapan lahan terlebih dahulu di menu Tanah.</Note>}
              {game.nursery && game.nursery.ready < pop.totalPalms && <Note tone="warn">Bibit siap tanam baru {game.nursery.ready} dari {pop.totalPalms} yang dibutuhkan. Selisih akan dibeli otomatis.</Note>}
              <div className="row mt-2"><button className="btn primary" onClick={() => apply(plantSeedlings)}><Trees size={14} /> Tanam {pop.totalPalms} pohon sekarang</button>
                <button className="btn" onClick={() => go('pembibitan')}>Kembali ke pembibitan</button></div>
            </>
          ) : <Note tone="danger">Kebun sudah ditanami pada siklus sebelumnya.</Note>}
        </Card>
      ) : (
        <Card title={<span><CheckCircle2 size={15} /> Siklus tanam aktif</span>} subtitle="Setiap pohon memiliki ID unik yang dipakai untuk pencatatan panen dan kesehatan.">
          <div className="grid-3 tiny">
            <div><span className="muted">ID siklus</span><br /><strong>{cycle?.id}</strong></div>
            <div><span className="muted">Jenis bahan tanam</span><br /><strong>{cycle?.varietyIds.map((v) => varietyById(v).name).join(', ')}</strong></div>
            <div><span className="muted">Alasan</span><br /><strong>{cycle?.reason}</strong></div>
          </div>
          <div className="table-wrap mt-4" style={{ maxHeight: 250, overflowY: 'auto' }}>
            <table><thead><tr><th>ID pohon</th><th>Blok</th><th>Varietas</th><th>Tanam</th><th>Status</th><th>Tinggi</th><th>Total panen</th></tr></thead><tbody>
              {game.palms.slice(0, 40).map((p) => <tr key={p.id}><td className="tiny">{p.id}</td><td>#{game.blocks.find((b) => b.id === p.blockId)?.number}</td><td className="tiny">{varietyById(p.varietyId).name}</td><td>{p.plantedOn}</td><td><Badge tone={p.health === 'sehat' ? 'green' : p.health === 'mati' ? 'red' : 'gold'}>{p.health}</Badge></td><td>{p.heightM} m</td><td>{p.cumulativeKg.toFixed(1)} kg</td></tr>)}
            </tbody></table>
          </div>
          {game.palms.length > 40 && <div className="tiny muted mt-2">Menampilkan 40 dari {game.palms.length} pohon. Lihat seluruhnya di menu Peta Kebun.</div>}
        </Card>
      )}

      {game.cycles.length > 1 && (
        <Card title="Riwayat siklus tanam">
          <DataTable columns={[
            { key: 'g', label: 'Generasi', render: (r) => r.generation },
            { key: 's', label: 'Mulai', render: (r) => r.startedOn },
            { key: 'e', label: 'Selesai', render: (r) => r.endedOn ?? 'Masih aktif' },
            { key: 'p', label: 'Jumlah pohon', render: (r) => r.plantedPalms },
            { key: 'r', label: 'Alasan', render: (r) => r.reason },
          ]} rows={game.cycles} />
        </Card>
      )}
    </div>
  );
}
