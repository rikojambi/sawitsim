import React, { useMemo, useState } from 'react';
import { BookMarked, GitCompareArrows, Plus, Search, Sparkles } from 'lucide-react';
import { climateById } from '../data/climate';
import { soilById, SOIL_TYPES } from '../data/soils';
import { SOURCES, sourceById } from '../data/sources';
import { allVarieties, registerVariety, verifiedCount } from '../data/varieties';
import type { Variety } from '../types';
import { recommendVarieties } from '../engine/recommend';
import { useGame } from '../state/gameStore';
import { Badge, Card, Field, Modal, Note, PageHeader, Tabs } from '../components/common';

export function Varietas() {
  const { game } = useGame();
  const [tab, setTab] = useState<'katalog' | 'rekomendasi' | 'sumber'>('katalog');
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('semua');
  const [detail, setDetail] = useState<Variety | null>(null);
  const [compare, setCompare] = useState<string[]>([]);
  const [goal, setGoal] = useState<'tonase' | 'minyak' | 'tahan-penyakit' | 'modal-kecil'>('tonase');
  const [addOpen, setAddOpen] = useState(false);
  const [newV, setNewV] = useState({ name: '', owner: '', sk: '', year: '', source: '', note: '', tbs: 25, price: 20000 });
  if (!game) return null;
  const list = allVarieties().filter((v) => {
    const okQ = `${v.name} ${v.owner}`.toLowerCase().includes(query.toLowerCase());
    const okT = typeFilter === 'semua' || (typeFilter === 'terverifikasi' ? v.confidence === 'terverifikasi' : v.materialType === typeFilter);
    return okQ && okT;
  });
  const recs = useMemo(() => recommendVarieties({
    soil: soilById(game.profile.soilTypeId), climate: climateById(game.profile.climateRegionId),
    goal, capital: game.profile.initialCapital,
  }), [game.profile.soilTypeId, game.profile.climateRegionId, goal, game.profile.initialCapital]);

  const toggleCompare = (id: string) => setCompare((c) => c.includes(id) ? c.filter((x) => x !== id) : c.length < 4 ? [...c, id] : c);

  return (
    <div className="stack">
      <PageHeader title="Katalog Varietas & Bahan Tanam" description="Identitas varietas bersumber dari eBenih, Ditjen Perkebunan, PPKS, dan publikasi resmi. Tidak ada varietas fiktif."
        actions={<><Badge tone="green">{verifiedCount()} terverifikasi</Badge><Badge tone="gold">{allVarieties().length} entri</Badge></>} />
      <Tabs tabs={[{ id: 'katalog', label: 'Katalog' }, { id: 'rekomendasi', label: 'Rekomendasi' }, { id: 'sumber', label: 'Sumber data' }]} value={tab} onChange={setTab} />

      {tab === 'katalog' && (
        <>
          <Card title={<span><Search size={15} /> Telusuri katalog</span>} className="tight">
            <div className="row">
              <input style={{ flex: 1, minWidth: 200 }} placeholder="Cari nama varietas atau pemilik…" value={query} onChange={(e) => setQuery(e.target.value)} />
              <select style={{ width: 180 }} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                <option value="semua">Semua entri</option><option value="terverifikasi">Terverifikasi (SK)</option>
                <option value="DxP">DxP</option><option value="DP">DP</option><option value="klon">Klon</option><option value="sumber-genetik">Sumber genetik</option>
              </select>
              <button className="btn" onClick={() => setAddOpen(true)}><Plus size={14} /> Tambah dari sumber resmi</button>
            </div>
          </Card>
          {compare.length > 0 && (
            <Card title={<span><GitCompareArrows size={15} /> Perbandingan ({compare.length}/4)</span>} actions={<button className="btn sm" onClick={() => setCompare([])}>Hapus semua</button>}>
              <div className="table-wrap"><table><thead><tr><th>Aspek</th>{compare.map((id) => <th key={id}>{allVarieties().find((v) => v.id === id)?.name}</th>)}</tr></thead><tbody>
                {[
                  ['Pemilik', (v: Variety) => v.owner],
                  ['Jenis bahan tanam', (v: Variety) => v.materialType],
                  ['SK pelepasan', (v: Variety) => v.skNumber ?? 'Belum tersedia'],
                  ['Tahun', (v: Variety) => v.releaseYear ?? '-'],
                  ['Status', (v: Variety) => v.confidence],
                  ['Potensi TBS', (v: Variety) => v.production.tbsTonPerHaPerYear ? `${v.production.tbsTonPerHaPerYear} t/ha` : '-'],
                  ['Rendemen', (v: Variety) => v.production.oilRecoveryPct ? `${v.production.oilRecoveryPct}%` : '-'],
                  ['Tandan/pohon', (v: Variety) => v.production.bunchesPerPalmPerYear ?? '-'],
                  ['Berat tandan', (v: Variety) => v.production.bunchWeightKg ? `${v.production.bunchWeightKg} kg` : '-'],
                  ['Mulai panen', (v: Variety) => `${v.firstHarvestMonths} bulan`],
                  ['Estimasi bibit', (v: Variety) => `Rp ${v.sim.seedlingCost.toLocaleString('id-ID')}`],
                  ['Toleransi', (v: Variety) => v.diseaseTolerance.join(', ') || '-'],
                ].map(([label, fn]) => <tr key={label as string}><td className="tiny muted">{label as string}</td>{compare.map((id) => <td key={id} className="tiny">{(fn as (v: Variety) => string)(allVarieties().find((v) => v.id === id)!)}</td>)}</tr>)}
              </tbody></table></div>
            </Card>
          )}
          <div className="grid-3">
            {list.map((v) => (
              <div key={v.id} className="card tight" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div><div className="card-title" style={{ fontSize: 13 }}>{v.name}</div><div className="card-sub">{v.owner}</div></div>
                  <Badge tone={v.confidence === 'terverifikasi' ? 'green' : 'gold'}>{v.confidence === 'terverifikasi' ? 'Terverifikasi' : 'Perlu verifikasi'}</Badge>
                </div>
                <div className="row tiny">
                  {v.production.tbsTonPerHaPerYear && <Badge tone="green">{v.production.tbsTonPerHaPerYear} t TBS/ha</Badge>}
                  {v.materialType !== 'DxP' && <Badge tone="blue">{v.materialType}</Badge>}
                  {v.diseaseTolerance.length > 0 && <Badge tone="gold">Tahan penyakit</Badge>}
                </div>
                <div className="tiny muted" style={{ flex: 1 }}>{v.dataNotes.slice(0, 130)}{v.dataNotes.length > 130 ? '…' : ''}</div>
                <div className="row">
                  <button className="btn sm" onClick={() => setDetail(v)}>Detail</button>
                  <button className={`btn sm ${compare.includes(v.id) ? 'primary' : ''}`} onClick={() => toggleCompare(v.id)}>{compare.includes(v.id) ? 'Dibandingkan' : 'Bandingkan'}</button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === 'rekomendasi' && (
        <div className="stack">
          <Card title={<span><Sparkles size={15} /> Rekomendasi berbasis bukti</span>} subtitle={`Tanah ${soilById(game.profile.soilTypeId).name} · Iklim ${climateById(game.profile.climateRegionId).name} · Modal ${game.profile.initialCapital.toLocaleString('id-ID')}`}>
            <div className="row mb-4">
              {([['tonase', 'Tonase TBS'], ['minyak', 'Rendemen minyak'], ['tahan-penyakit', 'Tahan penyakit'], ['modal-kecil', 'Modal terbatas']] as const).map(([id, label]) => (
                <button key={id} className={`btn ${goal === id ? 'primary' : ''}`} onClick={() => setGoal(id)}>{label}</button>
              ))}
            </div>
            <div className="stack" style={{ gap: 10 }}>
              {recs.map((r, i) => (
                <div key={r.variety.id} className="card tight">
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <div><strong className="small">#{i + 1} {r.variety.name}</strong><div className="tiny muted">{r.variety.owner}</div></div>
                    <div className="row"><Badge tone={r.confidence === 'tinggi' ? 'green' : r.confidence === 'sedang' ? 'gold' : 'red'}>Kepastian {r.confidence}</Badge><Badge>Skor {Math.round(r.score * 100)}</Badge></div>
                  </div>
                  <ul className="tiny mt-2" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.7 }}>{r.reasons.map((x, j) => <li key={j}>{x.trim()}</li>)}</ul>
                  <div className="row mt-2"><button className="btn sm" onClick={() => setDetail(r.variety)}>Lihat data lengkap</button></div>
                </div>
              ))}
            </div>
          </Card>
          <Note tone="info">Rekomendasi mempertimbangkan kesesuaian lingkungan hanya bila terdapat bukti pada literatur. Jika data tidak tersedia, sistem menyatakannya sebagai kepastian rendah.</Note>
        </div>
      )}

      {tab === 'sumber' && (
        <Card title={<span><BookMarked size={15} /> Metadata sumber referensi</span>} subtitle="Nama sumber, URL, tanggal akses, parameter yang didukung, dan status verifikasi">
          <div className="table-wrap"><table><thead><tr><th>Sumber</th><th>Status</th><th>Diakses</th><th>Mendukung</th><th>URL</th></tr></thead><tbody>
            {SOURCES.map((s) => <tr key={s.id}><td className="small"><strong>{s.name}</strong></td><td><Badge tone={s.status === 'resmi' ? 'green' : s.status === 'asumsi' ? 'red' : 'gold'}>{s.status}</Badge></td><td>{s.accessedAt}</td><td className="tiny">{s.supports.join(', ')}</td><td className="tiny">{s.url ? <a href={s.url} target="_blank" rel="noreferrer">Buka</a> : '-'}</td></tr>)}
          </tbody></table></div>
          <Note tone="warn" className="mt-4">Nilai simulasi (harga, kurva produksi, biaya) bukan data ilmiah aktual dan diberi label Asumsi simulasi.</Note>
        </Card>
      )}

      {detail && <DetailModal v={detail} onClose={() => setDetail(null)} />}
      {addOpen && <AddVariety onClose={() => setAddOpen(false)} onSave={(v) => { registerVariety(v); setAddOpen(false); }} />}
    </div>
  );
}

function DetailModal({ v, onClose }: { v: Variety; onClose: () => void }) {
  return (
    <Modal title={v.name} onClose={onClose}>
      <div className="row mb-2"><Badge tone={v.confidence === 'terverifikasi' ? 'green' : 'gold'}>{v.confidence}</Badge><Badge tone="blue">{v.materialType}</Badge>{v.releaseYear && <Badge>Dilepas {v.releaseYear}</Badge>}</div>
      <div className="grid-2">
        <div><div className="tiny muted">Pemilik varietas</div><strong className="small">{v.owner}</strong></div>
        <div><div className="tiny muted">Nomor SK pelepasan</div><strong className="small">{v.skNumber ?? 'Belum tersedia / perlu verifikasi'}</strong></div>
        <div><div className="tiny muted">Tipe persilangan</div><strong className="small">{v.crossType ?? 'Tidak terdokumentasi pada sumber'}</strong></div>
        <div><div className="tiny muted">Mulai panen</div><strong className="small">{v.firstHarvestMonths} bulan</strong></div>
      </div>
      <h4 className="mt-4 small">Karakteristik pertumbuhan</h4>
      <div className="tiny">{v.growth.heightAt7YearsM ? `Tinggi umur 7 tahun: ${v.growth.heightAt7YearsM} m · ` : ''}{v.growth.heightGrowthCmPerYear ? `Pertumbuhan meninggi: ${v.growth.heightGrowthCmPerYear} cm/tahun · ` : ''}{v.growth.frondLengthM ? `Pelepah: ${v.growth.frondLengthM} m` : 'Data tinggi tidak tersedia'}</div>
      <h4 className="mt-4 small">Potensi produksi (potensi genetik dari publikasi)</h4>
      <div className="grid-3 tiny">
        <div>TBS: <strong>{v.production.tbsTonPerHaPerYear ?? '-'} t/ha/th</strong></div>
        <div>Rendemen: <strong>{v.production.oilRecoveryPct ?? '-'}%</strong></div>
        <div>CPO: <strong>{v.production.cpoTonPerHaPerYear ?? '-'} t/ha/th</strong></div>
        <div>Tandan: <strong>{v.production.bunchesPerPalmPerYear ?? '-'}/pohon/th</strong></div>
        <div>Berat tandan: <strong>{v.production.bunchWeightKg ?? '-'} kg</strong></div>
        <div>Estimasi bibit: <strong>Rp {v.sim.seedlingCost.toLocaleString('id-ID')}</strong> <span className="muted">(asumsi)</span></div>
      </div>
      <h4 className="mt-4 small">Ketahanan & lingkungan</h4>
      <div className="tiny">{v.diseaseTolerance.join(' · ') || 'Belum didokumentasikan'} · {v.environment.join(' · ') || 'Belum didokumentasikan'}</div>
      <h4 className="mt-4 small">Keunggulan & keterbatasan</h4>
      <div className="tiny">＋ {v.strengths.join(' · ') || '-'}<br />－ {v.limitations.join(' · ') || '-'}</div>
      <Note tone="info" className="mt-4">{v.dataNotes}</Note>
      <h4 className="mt-4 small">Sumber</h4>
      <div className="tiny">{v.sourceIds.map((id) => { const s = sourceById(id); return <div key={id}>• {s ? `${s.name} (${s.url || 'asumsi'})` : id}</div>; })}</div>
    </Modal>
  );
}

function AddVariety({ onClose, onSave }: { onClose: () => void; onSave: (v: Variety) => void }) {
  const [f, setF] = useState(newVState());
  function newVState() { return { name: '', owner: '', sk: '', year: '', source: '', note: '', tbs: 25, price: 20000 }; }
  const save = () => {
    if (!f.name.trim() || !f.owner.trim()) return;
    onSave({
      id: `custom_${Date.now()}`, name: f.name.trim(), owner: f.owner.trim(),
      materialType: 'DxP', skNumber: f.sk.trim() || null,
      releaseYear: f.year ? Number(f.year) : null,
      sourceIds: ['pengguna'], crossType: null, growth: {},
      production: { tbsTonPerHaPerYear: Number(f.tbs) },
      firstHarvestMonths: 30, diseaseTolerance: [], environment: [],
      seedAvailability: 'Dikonfirmasi oleh pengguna', confidence: f.sk.trim() ? 'terverifikasi' : 'perlu-verifikasi',
      dataNotes: f.note || 'Ditambahkan pengguna dari sumber resmi; verifikasi mandiri diperlukan.',
      strengths: [], limitations: [],
      sim: { yieldFactor: 0.85, heightFactor: 1, diseaseResistance: 0.5, droughtTolerance: 0.5, seedlingCost: Number(f.price), earlyYieldFactor: 1 },
    });
  };
  return (
    <Modal title="Tambah varietas dari sumber resmi" onClose={onClose} small>
      <Note tone="warn">Jangan menambahkan nama rekaan. Isi sesuai dokumen eBenih/SK pelepasan/PPKS yang dapat diverifikasi.</Note>
      <div className="mt-4"><Field label="Nama resmi varietas"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Pemilik / produsen"><input value={f.owner} onChange={(e) => setF({ ...f, owner: e.target.value })} /></Field>
        <div className="grid-2"><Field label="Nomor SK"><input value={f.sk} onChange={(e) => setF({ ...f, sk: e.target.value })} /></Field>
          <Field label="Tahun pelepasan"><input type="number" value={f.year} onChange={(e) => setF({ ...f, year: e.target.value })} /></Field></div>
        <Field label="URL sumber"><input value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })} placeholder="https://…" /></Field>
        <Field label="Catatan karakteristik"><textarea rows={3} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
        <div className="grid-2"><Field label="Potensi TBS (t/ha/th)"><input type="number" value={f.tbs} onChange={(e) => setF({ ...f, tbs: Number(e.target.value) })} /></Field>
          <Field label="Estimasi harga bibit (Rp)"><input type="number" value={f.price} onChange={(e) => setF({ ...f, price: Number(e.target.value) })} /></Field></div>
      </div>
      <div className="row" style={{ justifyContent: 'flex-end' }}><button className="btn" onClick={onClose}>Batal</button><button className="btn primary" onClick={save}>Simpan varietas</button></div>
    </Modal>
  );
}
