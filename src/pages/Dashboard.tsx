import React from 'react';
import { Activity, AlertTriangle, Award, Banknote, CalendarRange, CircleCheck, Coins, Leaf, Sprout, TreeDeciduous } from 'lucide-react';
import { ACHIEVEMENTS } from '../data/achievements';
import { climateById } from '../data/climate';
import { SOIL_TYPES } from '../data/soils';
import { varietyById } from '../data/varieties';
import { summarizeFinance } from '../engine/finance';
import { decideEvent } from '../engine/simulation';
import { rupiah } from '../engine/utils';
import { moneyShort } from '../components/common';
import { useGame } from '../state/gameStore';
import { Chart } from '../components/Charts';
import { FarmCanvas } from '../components/FarmCanvas';
import { Badge, Card, Empty, Note, PageHeader, Progress, Stat } from '../components/common';

export function Dashboard({ go }: { go: (id: string) => void }) {
  const { game, apply } = useGame();
  if (!game) return null;
  const fin = summarizeFinance({
    ledger: game.ledger, initialCash: game.profile.initialCapital, areaHa: game.profile.areaHa,
    totalHarvestKg: game.stats.totalHarvestKg, discountRate: game.settings.interestRate, monthsElapsed: game.monthIndex,
  });
  const last = game.history[game.history.length - 1];
  const yearStart = `${game.date.slice(0, 4)}-01`;
  const yearProduction = game.history.filter((h) => h.date.startsWith(game.date.slice(0, 4))).reduce((a, h) => a + h.productionKg, 0);
  const stages = game.palms.reduce((acc: Record<string, number>, p) => { acc[p.stage] = (acc[p.stage] ?? 0) + 1; return acc; }, {});
  const healthy = game.palms.filter((p) => p.health === 'sehat').length;
  const pending = game.events.filter((e) => !e.resolved);
  const climate = climateById(game.profile.climateRegionId);
  const chartData = game.history.slice(-12).map((h) => ({
    label: h.date.slice(2, 7), produksi: h.productionKg / 1000, pendapatan: h.revenue, biaya: h.cost,
  }));

  const milestones = game.milestones ?? [];
  const recentBy = (prefix: string) => [...milestones].reverse().find((m) => m.key.startsWith(prefix));
  const steps: { key: string; name: string; icon: string; done: boolean }[] = [
    { key: 'phase-land-prep', name: 'Persiapan lahan', icon: '🗺️', done: milestones.some((m) => m.key === 'phase-land-prep') },
    { key: 'nursery-seleksi', name: 'Pembibitan', icon: '🌱', done: milestones.some((m) => m.key === 'nursery-seleksi') },
    { key: 'planting', name: 'Penanaman', icon: '🌳', done: milestones.some((m) => m.key.startsWith('planting-gen')) },
    { key: 'harvest', name: 'Panen pertama', icon: '🧺', done: milestones.some((m) => m.key.startsWith('harvest-first-gen')) },
    { key: 'replant', name: 'Replanting', icon: '♻️', done: game.generation > 1 || milestones.some((m) => m.key.startsWith('replant-gen')) },
  ];

  return (
    <div className="stack">
      <PageHeader
        title={`Selamat datang, ${game.profile.owner}`}
        description={`${game.profile.name} · ${game.profile.areaHa} ha · ${game.profile.regency}, ${game.profile.province}`}
        actions={<Badge tone="green">Generasi {game.generation}</Badge>}
      />

      <Card title={<span><CircleCheck size={15} /> Penanda tahap selesai</span>}
        subtitle="Tahap yang telah dilalui tercatat permanen; notifikasi popup muncul saat tahap baru selesai."
        actions={<span className="badge green">{milestones.length} penanda</span>}>
        <div className="stage-track">
          {steps.map((s) => {
            const mark = recentBy(s.key);
            return (
              <div key={s.key} className={`stage-chip ${s.done ? 'done' : ''}`}>
                <span className="stage-icon">{s.icon}</span>
                <div><div className="stage-name">{s.name}</div><div className="stage-date">{s.done ? mark?.date.slice(5) ?? 'selesai' : 'belum'}</div></div>
              </div>
            );
          })}
        </div>
        {milestones.length > 0 && (
          <div className="mt-4">
            <div className="tiny muted mb-2">Penanda terbaru</div>
            {[...milestones].slice(-4).reverse().map((m) => (
              <div key={m.id} className="milestone-row">
                <span className="ms-icon">{m.icon}</span>
                <div style={{ flex: 1 }}><strong className="small">{m.title}</strong><div className="tiny muted">{m.detail}</div></div>
                <span className="ms-date">{m.date.slice(5)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      {pending.length > 0 && (
        <Card title={<span><AlertTriangle size={15} color="#d97706" /> Keputusan diperlukan</span>} subtitle="Setiap pilihan memiliki konsekuensi ekonomi.">
          <div className="grid-2">
            {pending.slice(0, 4).map((ev) => (
              <div key={ev.id} className="card tight" style={{ background: '#fffbeb', borderColor: '#fde68a' }}>
                <div className="row" style={{ justifyContent: 'space-between' }}><strong className="small">{ev.title}</strong><Badge tone="gold">Risiko {(ev.risk * 100).toFixed(0)}%</Badge></div>
                <p className="tiny muted" style={{ margin: '6px 0' }}>{ev.description}</p>
                <div className="row">
                  {ev.options.map((o) => <button key={o.id} className="btn sm" onClick={() => apply((g) => decideEvent(g, ev.id, o.id))} title={o.effect}>{o.label}{o.cost > 0 ? ` · ${moneyShort(o.cost)}` : ''}</button>)}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="grid-4">
        <Stat label="Saldo kas" value={moneyShort(game.cash)} foot={`Modal awal ${moneyShort(game.profile.initialCapital)}`} tone="green" />
        <Stat label="Produksi bulan ini" value={`${((last?.productionKg ?? 0) / 1000).toFixed(2)} t`} foot={`Tahun ini ${(yearProduction / 1000).toFixed(1)} t`} />
        <Stat label="Total TBS kumulatif" value={`${(game.stats.totalHarvestKg / 1000).toFixed(1)} t`} foot={`${game.stats.bunches.toFixed(0)} tandan dipanen`} />
        <Stat label="Pendapatan kumulatif" value={moneyShort(game.stats.totalRevenue)} foot={`Laba bersih ${moneyShort(fin.netProfit)}`} tone="gold" />
      </div>

      <div className="grid-2">
        <Card title={<span><TreeDeciduous size={15} /> Kondisi kebun</span>} subtitle="Status tanaman dan pemeliharaan terkini" actions={<button className="btn sm" onClick={() => go('peta')}>Lihat peta</button>}>
          <div className="grid-2">
            <div><div className="row"><span className="tiny muted">Tanaman sehat</span><strong className="tiny" style={{ marginLeft: 'auto' }}>{game.palms.length ? Math.round(healthy / game.palms.length * 100) : 0}%</strong></div><Progress value={game.palms.length ? healthy / game.palms.length * 100 : 0} /></div>
            <div><div className="row"><span className="tiny muted">Tanaman produktif</span><strong className="tiny" style={{ marginLeft: 'auto' }}>{last?.productivePalms ?? 0}</strong></div><Progress value={game.palms.length ? (last?.productivePalms ?? 0) / game.palms.length * 100 : 0} /></div>
          </div>
          <div className="grid-3 mt-4">
            <div className="tiny"><strong>{game.palms.length}</strong><div className="muted">Total pohon</div></div>
            <div className="tiny"><strong>{game.stats.deadPalms}</strong><div className="muted">Pohon mati</div></div>
            <div className="tiny"><strong>{stages.tbm ?? 0}</strong><div className="muted">TBM</div></div>
            <div className="tiny"><strong>{stages.tm_awal ?? 0}</strong><div className="muted">TM awal</div></div>
            <div className="tiny"><strong>{stages.tm_produktif ?? 0}</strong><div className="muted">TM produktif</div></div>
            <div className="tiny"><strong>{stages.tm_matang ?? 0}</strong><div className="muted">TM matang</div></div>
          </div>
          <div className="row mt-4"><Badge tone="green">Tanah: {SOIL_TYPES.find((s) => s.id === game.profile.soilTypeId)?.name}</Badge><Badge tone="gold">{varietyById(game.profile.varietyId).name}</Badge><Badge>{climate.name}</Badge></div>
        </Card>

        <Card title={<span><Leaf size={15} /> Visual kebun</span>} subtitle="Klik pohon untuk melihat detailnya" actions={<button className="btn sm" onClick={() => go('peta')}>Perbesar</button>}>
          <FarmCanvas game={game} height={290} />
        </Card>
      </div>

      <div className="grid-2">
        <Chart title="Produksi & arus kas 12 bulan" data={chartData} keys={[{ key: 'produksi', name: 'TBS (ton)' }, { key: 'pendapatan', name: 'Pendapatan', color: '#eab308' }]} kind="area" height={230} yFormat="rupiah" />
        <Card title={<span><Activity size={15} /> Ringkasan keuangan</span>} actions={<button className="btn sm" onClick={() => go('keuangan')}>Laporan lengkap</button>}>
          <div className="grid-2">
            {[
              ['Total investasi', fin.totalInvestment], ['Biaya operasional', fin.totalOperational],
              ['Laba kotor', fin.grossProfit], ['Laba bersih', fin.netProfit],
              ['Biaya/kg TBS', fin.costPerKg], ['ROI', fin.roi * 100],
            ].map(([label, value]) => (
              <div key={label as string} className="card tight" style={{ background: 'var(--slate-50)' }}>
                <div className="tiny muted">{label}</div>
                <strong className="small">{label === 'ROI' ? `${(value as number).toFixed(1)}%` : label === 'Biaya/kg TBS' ? rupiah(value as number) : moneyShort(value as number)}</strong>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid-2">
        <Card title={<span><CalendarRange size={15} /> Catatan kejadian</span>} subtitle="Riwayat aktivitas simulasi">
          {game.logs.length === 0 ? <Empty text="Belum ada kejadian." /> : (
            <div className="stack" style={{ gap: 6, maxHeight: 250, overflowY: 'auto' }}>
              {game.logs.slice(0, 12).map((l, i) => (
                <div key={i} className="row tiny" style={{ alignItems: 'flex-start', gap: 8 }}>
                  <span className="muted" style={{ minWidth: 62 }}>{l.date.slice(5)}</span>
                  <span>{l.text}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card title={<span><Award size={15} /> Pencapaian</span>} subtitle={`${game.achievements.length} dari ${ACHIEVEMENTS.length} terbuka`}>
          <div className="grid-3">
            {ACHIEVEMENTS.map((a) => {
              const got = game.achievements.find((x) => x.id === a.id);
              return <div key={a.id} className={`achievement ${got ? '' : 'locked'}`} title={a.description}><span className="emoji">{a.icon}</span><span className="tiny"><strong>{a.name}</strong><div className="muted" style={{ fontSize: 9 }}>{got ? got.unlockedOn : 'Terkunci'}</div></span></div>;
            })}
          </div>
        </Card>
      </div>

      {!game.palms.length && (
        <Note tone="info">
          <strong>Langkah berikutnya:</strong> buka <button className="btn sm" onClick={() => go('tanah')}>Tanah</button> untuk analisis dan persiapan lahan, lalu <button className="btn sm" onClick={() => go('pembibitan')}>Pembibitan</button> dan <button className="btn sm" onClick={() => go('penanaman')}>Penanaman</button>.
        </Note>
      )}
      <div className="row tiny muted"><CircleCheck size={12} /> Simulasi berjalan berdasarkan waktu permainan. Percepatan tidak melewati transaksi apa pun.<Banknote size={12} /><Sprout size={12} /></div>
    </div>
  );
}
