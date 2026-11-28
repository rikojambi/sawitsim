import React, { useMemo, useState } from 'react';
import { CheckCircle2, FileText, Leaf, ShieldAlert, Shovel } from 'lucide-react';
import { climateById } from '../data/climate';
import { SOIL_TYPES, soilById } from '../data/soils';
import { evaluateSuitability } from '../engine/suitability';
import { acknowledgeSuitability, prepareLand } from '../engine/simulation';
import { moneyShort } from '../components/common';
import { useGame } from '../state/gameStore';
import { Badge, Card, Field, Note, PageHeader, Progress } from '../components/common';

export function Tanah() {
  const { game, apply } = useGame();
  const [selected, setSelected] = useState(game?.profile.soilTypeId ?? 'podsolik');
  const [rain, setRain] = useState<number | ''>('');
  const [dry, setDry] = useState<number | ''>('');
  const [slope, setSlope] = useState(4);
  const [salinity, setSalinity] = useState(0.5);
  const [peat, setPeat] = useState<number | ''>('');
  const [drainage, setDrainage] = useState(0.75);
  if (!game) return null;
  const climate = climateById(game.profile.climateRegionId);
  const soil = soilById(selected);
  const result = useMemo(() => evaluateSuitability({
    soil, climate,
    rainfallMm: rain === '' ? undefined : Number(rain),
    dryMonths: dry === '' ? undefined : Number(dry),
    slopeDeg: slope, salinityDsM: salinity,
    peatDepthCm: peat === '' ? undefined : Number(peat),
    drainageQuality: drainage,
  }), [soil, climate, rain, dry, slope, salinity, peat, drainage]);

  return (
    <div className="stack">
      <PageHeader title="Database Jenis Tanah & Analisis Lahan" description="Delapan jenis tanah Indonesia dengan karakteristik dan penilaian kesesuaian S1–N." actions={<Badge tone="green">{SOIL_TYPES.length} jenis tanah</Badge>} />
      <div className="choice-grid">
        {SOIL_TYPES.map((s) => (
          <button key={s.id} className={`choice ${selected === s.id ? 'selected' : ''}`} onClick={() => { setSelected(s.id); setPeat(s.id === 'organosol' ? 200 : 0); }}>
            <div className="name"><span className="swatch" style={{ background: s.color }} />{s.name}</div>
            <div className="desc">{s.texture} · pH {s.ph} · drainase {s.drainage}</div>
          </button>
        ))}
      </div>

      <div className="grid-2">
        <Card title={<span><Leaf size={15} /> {soil.name}</span>} subtitle={soil.origin}>
          <p className="small" style={{ lineHeight: 1.6 }}>{soil.description}</p>
          <div className="grid-2 mt-4 tiny">
            {[
              ['Tekstur', soil.texture], ['Struktur', soil.structure],
              ['Kesuburan', `${Math.round(soil.fertility * 100)}%`], ['Bahan organik', `${soil.organicMatter}%`],
              ['Daya menahan air', `${Math.round(soil.waterHolding * 100)}%`], ['Drainase', soil.drainage],
              ['pH', soil.ph.toFixed(1)], ['Kedalaman efektif', `${soil.effectiveDepth} cm`],
              ['Risiko erosi', `${Math.round(soil.erosionRisk * 100)}%`], ['Risiko genangan', `${Math.round(soil.floodingRisk * 100)}%`],
              ['Potensi produktivitas', `${Math.round(soil.productivityPotential * 100)}%`], ['Faktor biaya kelola', `${soil.managementCostFactor}×`],
            ].map(([k, v]) => <div key={k} className="row"><span className="muted">{k}</span><strong style={{ marginLeft: 'auto' }}>{v}</strong></div>)}
          </div>
          <div className="mt-4"><div className="tiny muted mb-2">Indeks ketersediaan hara (relatif)</div>
            {Object.entries(soil.nutrients).map(([k, v]) => <div key={k} className="row tiny" style={{ gap: 8 }}>
              <span style={{ width: 20 }}>{k}</span><div style={{ flex: 1 }}><Progress value={v * 100} /></div><span className="muted">{Math.round(v * 100)}</span>
            </div>)}
          </div>
        </Card>

        <Card title={<span><FileText size={15} /> Analisis kesesuaian lahan</span>} subtitle="Basis pedoman penilaian kesesuaian lahan Kementerian Pertanian (S1/S2/S3/N)">
          <div className="grid-2">
            <Field label={`Curah hujan (mm/tahun) · profil ${climate.name}`}><input type="number" placeholder={String(climate.rainfallMm)} value={rain} onChange={(e) => setRain(e.target.value === '' ? '' : Number(e.target.value))} /></Field>
            <Field label={`Bulan kering · profil ${climate.dryMonths}`}><input type="number" placeholder={String(climate.dryMonths)} value={dry} onChange={(e) => setDry(e.target.value === '' ? '' : Number(e.target.value))} /></Field>
            <Field label="Kemiringan (derajat)"><input type="number" value={slope} onChange={(e) => setSlope(Number(e.target.value))} /></Field>
            <Field label="Salinitas (dS/m)"><input type="number" step="0.1" value={salinity} onChange={(e) => setSalinity(Number(e.target.value))} /></Field>
            <Field label="Kedalaman gambut (cm)"><input type="number" placeholder="0 untuk bukan gambut" value={peat} onChange={(e) => setPeat(e.target.value === '' ? '' : Number(e.target.value))} /></Field>
            <Field label={`Kualitas tata air / drainase (0–1): ${drainage}`}><input type="range" min="0" max="1" step="0.05" value={drainage} onChange={(e) => setDrainage(Number(e.target.value))} /></Field>
          </div>
          <div className="card tight mt-2" style={{ background: 'var(--slate-50)' }}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <div><div className="tiny muted">Hasil evaluasi</div><strong style={{ fontSize: 20 }}>{result.klass} – {result.label}</strong></div>
              <Badge tone={result.klass === 'S1' ? 'green' : result.klass === 'N' ? 'red' : 'gold'}>Skor {Math.round(result.score * 100)}</Badge>
            </div>
            <div className="tiny muted mt-2">Faktor pembatas: {result.limitingFactors.join(' · ')}</div>
          </div>
          <div className="mt-4">
            <div className="tiny bold mb-2">Penilaian per parameter</div>
            {result.factors.map((f) => <div key={f.name} className="row tiny" style={{ gap: 8 }}>
              <span style={{ width: 130 }}>{f.name}</span><div style={{ flex: 1 }}><Progress value={f.score * 100} /></div><span className="muted" style={{ width: 100, textAlign: 'right' }}>{f.note}</span>
            </div>)}
          </div>
        </Card>
      </div>

      <div className="grid-2">
        <Card title={<span><CheckCircle2 size={15} /> Rekomendasi pengelolaan</span>}>
          <ul className="small" style={{ lineHeight: 1.8, margin: 0, paddingLeft: 18 }}>{result.recommendations.map((r, i) => <li key={i}>{r}</li>)}</ul>
        </Card>
        <Card title={<span><ShieldAlert size={15} /> Peringatan konservasi</span>}>
          {result.warnings.map((w, i) => <Note key={i} tone={result.klass === 'N' || selected === 'organosol' ? 'danger' : 'warn'}>{w}</Note>)}
          {!result.plantingAllowed && <Note tone="danger">Sistem tidak mengizinkan penanaman pada lahan N tanpa perbaikan. Ubah parameter atau pilih lahan lain.</Note>}
          {!game.acknowledgedSuitability && result.requiresAcknowledgement && <button className="btn mt-2" onClick={() => apply(acknowledgeSuitability)}>Saya memahami peringatan</button>}
        </Card>
      </div>

      <Card title={<span><Shovel size={15} /> Persiapan lahan</span>} subtitle="Survei, analisis tanah, lubang tanam, penutup tanah, jalan dan parit">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div className="small">Estimasi biaya: <strong>{moneyShort(game.profile.areaHa * game.settings.landPreparationCostPerHa)}</strong> · luas {game.profile.areaHa} ha</div>
          <button className="btn primary" disabled={game.phase !== 'planning'} onClick={() => apply(prepareLand)}>Laksanakan persiapan lahan</button>
        </div>
        {game.phase !== 'planning' && <Note tone="info">Persiapan lahan sudah dilakukan pada fase sebelumnya. Riwayat biaya tersedia di Keuangan.</Note>}
      </Card>
    </div>
  );
}
