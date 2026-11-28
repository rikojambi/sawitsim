import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Leaf, Sprout, TreePalm } from 'lucide-react';
import { AREA_OPTIONS, CLIMATE_REGIONS, LAND_STATUSES, PROVINCES } from '../data/climate';
import { DEFAULT_PROFILE, DEFAULT_SETTINGS } from '../data/defaults';
import { SOIL_TYPES, soilById } from '../data/soils';
import { VARIETIES, varietyById } from '../data/varieties';
import { evaluateSuitability } from '../engine/suitability';
import { calculatePopulation } from '../engine/population';
import { rupiah } from '../engine/utils';
import type { EstateProfile, SoilType } from '../types';
import { Badge, Field, Note } from './common';

const STEPS = ['Identitas', 'Lahan & Iklim', 'Jenis Tanah', 'Varietas', 'Konfirmasi'];

export function Wizard({ onCreate }: { onCreate: (p: EstateProfile) => void }) {
  const [step, setStep] = useState(0);
  const [p, setP] = useState<EstateProfile>({ ...DEFAULT_PROFILE });
  const [ack, setAck] = useState(false);
  const [soilChoice, setSoilChoice] = useState<SoilType>(SOIL_TYPES[1]);
  const [goal, setGoal] = useState<'tonase' | 'minyak' | 'tahan-penyakit' | 'modal-kecil'>('tonase');

  const climate = CLIMATE_REGIONS.find((c) => c.id === p.climateRegionId) ?? CLIMATE_REGIONS[0];
  const suit = useMemo(() => evaluateSuitability({ soil: soilChoice, climate }), [soilChoice, climate]);
  const pop = useMemo(() => calculatePopulation(p), [p]);

  const set = <K extends keyof EstateProfile>(key: K, value: EstateProfile[K]) => setP((s) => ({ ...s, [key]: value }));
  const recommended = useMemo(() => {
    const pool = VARIETIES.filter((v) => v.confidence === 'terverifikasi');
    if (goal === 'tonase') return [...pool].sort((a, b) => (b.production.tbsTonPerHaPerYear ?? 25) - (a.production.tbsTonPerHaPerYear ?? 25))[0];
    if (goal === 'minyak') return [...pool].sort((a, b) => (b.production.oilRecoveryPct ?? 25) - (a.production.oilRecoveryPct ?? 25))[0];
    if (goal === 'tahan-penyakit') return pool.find((v) => v.diseaseTolerance.length) ?? pool[0];
    return [...pool].sort((a, b) => a.sim.seedlingCost - b.sim.seedlingCost)[0];
  }, [goal]);

  const next = () => setStep((s) => Math.min(4, s + 1));
  const prev = () => setStep((s) => Math.max(0, s - 1));
  const finish = () => onCreate({ ...p, soilTypeId: soilChoice.id });

  return (
    <div className="wizard-wrap">
      <div className="wizard">
        <div className="wizard-hero">
          <div className="row" style={{ gap: 12 }}>
            <span style={{ fontSize: 34 }}>🌴</span>
            <div>
              <h1>Palm Estate Simulator</h1>
              <p>Bangun Perkebunanmu, Kelola Tanamanmu, Raih Keuntungan, dan Mulai Kembali.</p>
              <p style={{ opacity: .6, fontSize: 11 }}>Indonesia Edition · Simulasi berjalan offline · Data tersimpan lokal</p>
            </div>
          </div>
        </div>
        <div className="wizard-steps">
          {STEPS.map((s, i) => <div key={s} className={`step ${i === step ? 'active' : ''} ${i < step ? 'done' : ''}`}>{i < step ? <Check size={12} /> : i + 1}. {s}</div>)}
        </div>
        <div className="wizard-body">
          {step === 0 && (
            <div className="stack">
              <h3 className="section-title">Identitas perkebunan</h3>
              <div className="grid-2">
                <Field label="Nama perkebunan"><input value={p.name} onChange={(e) => set('name', e.target.value)} /></Field>
                <Field label="Nama pemilik"><input value={p.owner} onChange={(e) => set('owner', e.target.value)} /></Field>
              </div>
              <div className="grid-2">
                <Field label="Provinsi"><select value={p.province} onChange={(e) => set('province', e.target.value)}>{PROVINCES.map((x) => <option key={x}>{x}</option>)}</select></Field>
                <Field label="Kabupaten / Kota"><input value={p.regency} onChange={(e) => set('regency', e.target.value)} /></Field>
                <Field label="Kecamatan"><input value={p.district} onChange={(e) => set('district', e.target.value)} /></Field>
                <Field label="Desa / kelurahan"><input value={p.village} onChange={(e) => set('village', e.target.value)} /></Field>
              </div>
              <Field label="Lokasi singkat" hint="Contoh: Sumatera bagian tengah"><input value={p.location} onChange={(e) => set('location', e.target.value)} /></Field>
              <Note>Berjalan dengan menekan <strong>Play</strong> di bilah atas. Waktu simulasi dapat dipercepat hingga 100x.</Note>
            </div>
          )}

          {step === 1 && (
            <div className="stack">
              <h3 className="section-title">Lahan, iklim, dan modal</h3>
              <Field label="Luas perkebunan (maksimum 20 hektare)">
                <div className="choice-grid">
                  {AREA_OPTIONS.map((a) => (
                    <button key={a} className={`choice ${p.areaHa === a ? 'selected' : ''}`} onClick={() => set('areaHa', a)}>
                      <div className="name">{a} hektare</div>
                      <div className="desc">{Math.round(calculatePopulation({ ...p, areaHa: a }).totalPalms)} pohonEstimasi</div>
                    </button>
                  ))}
                </div>
              </Field>
              <div className="grid-3">
                <Field label="Tahun mulai simulasi"><input type="number" value={p.startYear} onChange={(e) => set('startYear', Number(e.target.value))} /></Field>
                <Field label="Modal awal (Rp)"><input type="number" value={p.initialCapital} onChange={(e) => set('initialCapital', Number(e.target.value))} /></Field>
                <Field label="Status lahan"><select value={p.landStatus} onChange={(e) => set('landStatus', e.target.value)}>{LAND_STATUSES.map((x) => <option key={x}>{x}</option>)}</select></Field>
              </div>
              <Field label="Profil iklim simulasi">
                <div className="choice-grid">
                  {CLIMATE_REGIONS.map((c) => (
                    <button key={c.id} className={`choice ${p.climateRegionId === c.id ? 'selected' : ''}`} onClick={() => { set('climateRegionId', c.id); set('province', c.name === 'Wilayah Indonesia lainnya' ? 'Lainnya' : c.name); }}>
                      <div className="name">{c.name}</div>
                      <div className="desc">{c.rainfallMm} mm/th · {c.dryMonths} bulan kering</div>
                    </button>
                  ))}
                </div>
                <div className="hint">Profil ini adalah asumsi simulasi, bukan data cuaca historis. Dapat diubah di Pengaturan.</div>
              </Field>
            </div>
          )}

          {step === 2 && (
            <div className="stack">
              <h3 className="section-title">Jenis tanah</h3>
              <div className="choice-grid">
                {SOIL_TYPES.map((s) => (
                  <button key={s.id} className={`choice ${soilChoice.id === s.id ? 'selected' : ''}`} onClick={() => setSoilChoice(s)}>
                    <div className="name"><span className="swatch" style={{ background: s.color }} />{s.name}</div>
                    <div className="desc">{s.description.slice(0, 96)}…</div>
                  </button>
                ))}
              </div>
              <Note tone={suit.klass === 'N' ? 'danger' : suit.klass === 'S3' || soilChoice.id === 'organosol' ? 'warn' : ''}>
                <strong>Kesesuaian lahan: {suit.klass} – {suit.label}</strong> (skor {Math.round(suit.score * 100)}).<br />
                Faktor pembatas: {suit.limitingFactors.join(', ')}.<br />
                {soilChoice.conservationNotes.map((c, i) => <div key={i}>• {c}</div>)}
              </Note>
              {suit.requiresAcknowledgement && (
                <label className="row" style={{ alignItems: 'flex-start' }}>
                  <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} style={{ width: 16 }} />
                  <span className="small">Saya memahami peringatan kesesuaian lahan dan akan melakukan analisis/pengelolaan sebelum menanam.</span>
                </label>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="stack">
              <h3 className="section-title">Varietas awal</h3>
              <Field label="Tujuan produksi utama">
                <div className="row">
                  {([['tonase', 'Tonase TBS'], ['minyak', 'Rendemen minyak'], ['tahan-penyakit', 'Tahan penyakit'], ['modal-kecil', 'Biaya bibit rendah']] as const).map(([id, label]) => (
                    <button key={id} className={`btn ${goal === id ? 'primary' : ''}`} onClick={() => setGoal(id)}>{label}</button>
                  ))}
                </div>
              </Field>
              <Note tone="info">
                Rekomendasi berdasarkan tujuan dan data yang bersumber dari eBenih/PPKS. Potensi produksi adalah potensi genetik, bukan jaminan hasil.
              </Note>
              <div className="card">
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <div><div className="card-title">{recommended?.name}</div><div className="card-sub">{recommended?.owner}</div></div>
                  <Badge tone={recommended?.confidence === 'terverifikasi' ? 'green' : 'gold'}>{recommended?.confidence === 'terverifikasi' ? 'SK terverifikasi' : 'Perlu verifikasi'}</Badge>
                </div>
                <p className="small mt-2">{recommended?.dataNotes}</p>
                <div className="row mt-2">
                  {recommended?.production.tbsTonPerHaPerYear && <Badge tone="green">{recommended.production.tbsTonPerHaPerYear} t TBS/ha/th potensi</Badge>}
                  {recommended?.production.oilRecoveryPct && <Badge tone="gold">Rendemen {recommended.production.oilRecoveryPct}%</Badge>}
                  <Badge>Panen ~{recommended?.firstHarvestMonths} bulan</Badge>
                </div>
              </div>
              <Field label="Pilih varietas untuk seluruh kebun (dapat diubah per blok nanti)">
                <select value={p.varietyId} onChange={(e) => set('varietyId', e.target.value)}>
                  {VARIETIES.map((v) => <option key={v.id} value={v.id}>{v.name} — {v.owner}</option>)}
                </select>
              </Field>
            </div>
          )}

          {step === 4 && (
            <div className="stack">
              <h3 className="section-title">Ringkasan perkebunan</h3>
              <div className="grid-4">
                <div className="stat-card"><div className="label">Nama kebun</div><div className="value" style={{ fontSize: 16 }}>{p.name}</div></div>
                <div className="stat-card"><div className="label">Luas</div><div className="value">{p.areaHa} ha</div></div>
                <div className="stat-card"><div className="label">Modal awal</div><div className="value" style={{ fontSize: 16 }}>{rupiah(p.initialCapital)}</div></div>
                <div className="stat-card"><div className="label">Mulai</div><div className="value" style={{ fontSize: 16 }}>{p.startYear}</div></div>
              </div>
              <div className="grid-4">
                <div className="stat-card"><div className="label">Jenis tanah</div><div className="value" style={{ fontSize: 16 }}>{soilChoice.name}</div><div className="foot">{suit.klass} – {suit.label}</div></div>
                <div className="stat-card"><div className="label">Varietas</div><div className="value" style={{ fontSize: 16 }}>{varietyById(p.varietyId).name}</div></div>
                <div className="stat-card"><div className="label">Populasi</div><div className="value">{pop.totalPalms}</div><div className="foot">{pop.netPalmsPerHa} pohon/ha efektif</div></div>
                <div className="stat-card"><div className="label">Bibit dibutuhkan</div><div className="value">{pop.seedlingsNeeded}</div><div className="foot">termasuk {pop.reservePalms} cadangan</div></div>
              </div>
              {suit.klass === 'N' && <Note tone="danger">Kesesuaian lahan N: sistem tetap memulai permainan, tetapi penanaman akan diberi peringatan keras dan produktivitas diprediksi sangat rendah.</Note>}
              <Note tone="info">Setelah dibuat, lakukan persiapan lahan → pembibitan → penanaman. Seluruh harga awal adalah asumsi simulasi dan dapat diubah kapan saja.</Note>
            </div>
          )}
        </div>
        <div className="wizard-actions">
          <button className="btn" onClick={prev} disabled={step === 0}><ArrowLeft size={14} /> Kembali</button>
          <div className="row">
            {step < 4 ? <button className="btn primary" onClick={next}>Lanjut <ArrowRight size={14} /></button>
              : <button className="btn primary" onClick={finish}><Sprout size={14} /> Mulai Simulasi</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
