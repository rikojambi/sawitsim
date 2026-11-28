import React, { useState } from 'react';
import { ArrowRightLeft, Clock, Coins, Recycle, TrendingDown, TrendingUp } from 'lucide-react';
import { diffMonths, rupiah } from '../engine/utils';
import { projectReplanting, replant } from '../engine/simulation';
import { varietyById } from '../data/varieties';
import { useGame } from '../state/gameStore';
import { Badge, Card, DataTable, Note, PageHeader, Progress, Stat } from '../components/common';

export function Replanting() {
  const { game, apply } = useGame();
  const [decision, setDecision] = useState<'replant' | 'tunda' | 'pertahankan'>('replant');
  if (!game) return null;
  const age = game.palms.length ? diffMonths(game.palms[0].plantedOn ?? game.date, game.date) : 0;
  const proj = projectReplanting(game);
  const recent = game.history.slice(-12);
  const yieldPerHa = recent.reduce((a, h) => a + h.productionKg, 0) / 1000 / Math.max(0.01, game.profile.areaHa);
  const last = game.replantings[game.replantings.length - 1];

  return (
    <div className="stack">
      <PageHeader title="Replanting & Generasi" description="Evaluasi peremajaan kebun berdasarkan umur, produksi historis, biaya, dan proyeksi ekonomi generations berikutnya."
        actions={<Badge tone="green">Generasi {game.generation}</Badge>} />
      <div className="grid-4">
        <Stat label="Umur tanaman" value={`${(age / 12).toFixed(1)} tahun`} foot={`${age} bulan sejak tanam`} tone="gold" />
        <Stat label="Produksi 12 bulan" value={`${yieldPerHa.toFixed(2)} t/ha`} foot="Berdasarkan riwayat panen" />
        <Stat label="Biaya replanting" value={rupiah(proj.cost)} foot={`${rupiah(game.settings.replantCostPerHa)}/ha`} />
        <Stat label="Rekomendasi sistem" value={proj.recommendation === 'replant' ? 'Replanting' : proj.recommendation === 'tunda' ? 'Tunda' : 'Pertahankan'} foot={`Siklus ke-${game.generation + 1}`} tone="green" />
      </div>

      <div className="grid-2">
        <Card title={<span><Recycle size={15} /> Perbandingan keputusan</span>} subtitle="Proyeksi nilai ekonomi 5 tahun ke depan (asumsi simulasi)">
          <div className="stack" style={{ gap: 8 }}>
            {[
              { id: 'pertahankan' as const, label: 'Pertahankan tanaman lama', value: proj.keepNetPresent, desc: 'Produksi menurun bertahap; biaya panen masih berjalan.' },
              { id: 'replant' as const, label: 'Replanting sekarang', value: proj.replantNetPresent, desc: 'Biaya peremajaan tinggi, tetapi generasi baru kembali produktif.' },
              { id: 'tunda' as const, label: 'Tunda 2–3 tahun', value: proj.delayNetPresent, desc: 'Amortisasi investasi sebelum peremajaan.' },
            ].map((o) => (
              <button key={o.id} className={`choice ${decision === o.id ? 'selected' : ''}`} onClick={() => setDecision(o.id)} style={{ width: '100%' }}>
                <div className="row"><strong className="name">{o.label}</strong><span className="tiny muted" style={{ marginLeft: 'auto' }}>{rupiah(o.value)}</span></div>
                <div className="desc">{o.desc}</div>
              </button>
            ))}
          </div>
          <Note tone={proj.recommendation === 'replant' ? 'info' : 'warn'} className="mt-4"><strong>Analisis:</strong> {proj.explanation}</Note>
          <div className="row mt-4" style={{ justifyContent: 'space-between' }}>
            <div className="tiny muted">Saldo kas: <strong>{rupiah(game.cash)}</strong></div>
            <button className="btn primary" disabled={decision === 'replant' && game.cash < proj.cost} onClick={() => apply((g) => replant(g, decision))}>
              {decision === 'replant' ? <Recycle size={14} /> : <Clock size={14} />}
              {decision === 'replant' ? 'Laksanakan replanting' : 'Simpan keputusan'}
            </button>
          </div>
          {decision === 'replant' && game.cash < proj.cost && <Note tone="danger" className="mt-2">Saldo kas tidak cukup. Ajukan pinjaman pada menu Pinjaman & Modal.</Note>}
        </Card>

        <Card title={<span><ArrowRightLeft size={15} /> Perbandingan generasi</span>} subtitle="Produksi, biaya, dan umur antar siklus tanam">
          {game.cycles.length > 1 || last ? (
            <DataTable columns={[
              { key: 'g', label: 'Generasi', render: (r) => r.generation },
              { key: 'a', label: 'Umur saat eval.', render: (r) => `${(r.ageMonths / 12).toFixed(1)} th` },
              { key: 'y', label: 'Produksi lama', render: (r) => `${r.oldYieldTonPerHa} t/ha` },
              { key: 'k', label: 'Nilai pertahankan', render: (r) => rupiah(r.projectedKeep) },
              { key: 'r', label: 'Nilai replant', render: (r) => rupiah(r.projectedReplant) },
              { key: 'c', label: 'Biaya', render: (r) => rupiah(r.cost) },
              { key: 'd', label: 'Keputusan', render: (r) => <Badge tone={r.decision === 'replant' ? 'green' : 'gold'}>{r.decision}</Badge> },
            ]} rows={game.replantings} />
          ) : <Note>Belum ada evaluasi replanting. Rekomendasi akan muncul berdasarkan umur dan produksi aktual.</Note>}
          <div className="grid-3 mt-4 tiny">
            <div><span className="muted">Tanaman saat ini</span><br /><strong>{game.palms.length} pohon</strong></div>
            <div><span className="muted">Varietas</span><br /><strong>{[...new Set(game.palms.map((p) => p.varietyId))].map((v) => varietyById(v).name).join(', ') || '-'}</strong></div>
            <div><span className="muted">Siklus ke-</span><br /><strong>{game.generation}</strong></div>
          </div>
        </Card>
      </div>

      <Card title={<span><TrendingUp size={15} /> Kurva penurunan produksi (asumsi simulasi)</span>} subtitle="Produksi relatif menurun setelah umur 15 tahun dan lebih cepat setelah 20 tahun">
        <div className="grid-4">
          {[['< 5 th', 1], ['5–12 th', 1], ['12–15 th', 0.94], ['15–20 th', 0.78], ['20–25 th', 0.55], ['> 25 th', 0.38]].map(([label, f]) => (
            <div key={label as string} className="card tight">
              <div className="tiny muted">{label}</div>
              <strong className="small">{(f as number * 100).toFixed(0)}% potensi</strong>
              <div className="mt-2"><Progress value={f as number * 100} /></div>
            </div>
          ))}
        </div>
        <div className="row mt-4"><TrendingDown size={14} /><span className="tiny muted">Penurunan produksi dan biaya perawatan tanaman tua menjadi dasar rekomendasi replanting.</span></div>
      </Card>
      <Note tone="info">Animasi peremajaan ditampilkan pada Peta Kebun: setelah replanting, seluruh pohon kembali ke tahap bibit dengan generasi baru, sementara catatan keuangan generasi lama tetap tersimpan.</Note>
    </div>
  );
}
