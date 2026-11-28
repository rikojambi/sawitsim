import React, { useState } from 'react';
import { BarChart3, Download, Gauge, LineChart, PieChart, Target } from 'lucide-react';
import { summarizeFinance } from '../engine/finance';
import { rupiah } from '../engine/utils';
import { exportExcel, exportPDF } from '../storage/export';
import { useGame } from '../state/gameStore';
import { Chart } from '../components/Charts';
import { Badge, Card, DataTable, moneyShort, Note, PageHeader, Progress, Stat, Tabs } from '../components/common';

export function Analisis() {
  const { game } = useGame();
  const [tab, setTab] = useState<'produksi' | 'finansial' | 'efisiensi'>('produksi');
  if (!game) return null;
  const fin = summarizeFinance({
    ledger: game.ledger, initialCash: game.profile.initialCapital, areaHa: game.profile.areaHa,
    totalHarvestKg: game.stats.totalHarvestKg, discountRate: game.settings.interestRate, monthsElapsed: game.monthIndex,
  });
  const byBlock = game.blocks.map((b) => {
    const harvests = game.harvests.filter((h) => h.blockId === b.id);
    const kg = harvests.reduce((a, h) => a + h.tbsKg, 0);
    const cost = game.ledger.filter((e) => e.blockId === b.id).reduce((a, e) => a + e.amount, 0);
    return { id: b.id, block: `Blok ${b.number}`, ha: b.areaHa, palms: b.cellCount, kg, cost, perHa: kg / Math.max(0.01, b.areaHa), perPalm: kg / Math.max(1, b.cellCount), eff: kg / Math.max(1, cost / 1000) };
  });
  const monthData = game.history.map((h) => ({ label: h.date.slice(2, 7), tbs: h.productionKg / 1000, sehat: h.healthyPct, harga: h.pricePerKg }));

  return (
    <div className="stack">
      <PageHeader title="Analisis Kinerja" description="Perbandingan antarblok, efisiensi biaya, produktivitas per pohon, dan korelasi cuaca–produksi."
        actions={<><button className="btn sm" onClick={() => exportExcel(game)}><Download size={14} /> Excel</button><button className="btn sm" onClick={() => exportPDF(game)}><Download size={14} /> PDF</button></>} />
      <div className="grid-4">
        <Stat label="Produktivitas" value={`${(game.stats.totalHarvestKg / 1000 / Math.max(0.01, game.profile.areaHa)).toFixed(1)} t/ha`} foot="Kumulatif seluruh siklus" tone="green" />
        <Stat label="Per pohon" value={`${(game.stats.totalHarvestKg / Math.max(1, game.palms.length)).toFixed(0)} kg`} foot="Rata-rata kumulatif" />
        <Stat label="Efisiensi biaya" value={rupiah(fin.costPerKg)} foot="Biaya operasional per kg" tone="gold" />
        <Stat label="Margin" value={`${fin.totalRevenue ? ((fin.grossProfit / fin.totalRevenue) * 100).toFixed(1) : '0'}%`} foot="Laba kotor / pendapatan" tone={fin.grossProfit >= 0 ? 'green' : 'red'} />
      </div>
      <Tabs tabs={[{ id: 'produksi', label: 'Produksi' }, { id: 'finansial', label: 'Finansial' }, { id: 'efisiensi', label: 'Efisiensi' }]} value={tab} onChange={setTab} />

      {tab === 'produksi' && (
        <div className="stack">
          <Chart title="Tren produksi TBS" data={monthData.slice(-36)} keys={[{ key: 'tbs', name: 'TBS (ton)' }]} kind="area" yFormat="ton" />
          <Chart title="Kesehatan tanaman vs produksi" data={monthData.slice(-24)} keys={[{ key: 'sehat', name: 'Sehat (%)' }]} kind="line" />
          <Card title="Produksi per blok">
            <DataTable columns={[
              { key: 'b', label: 'Blok', render: (r) => r.block },
              { key: 'ha', label: 'Luas', render: (r) => `${r.ha} ha` },
              { key: 'p', label: 'Pohon', render: (r) => r.palms },
              { key: 'kg', label: 'Total TBS', render: (r) => `${(r.kg / 1000).toFixed(2)} t` },
              { key: 'ph', label: 'Per ha', render: (r) => `${(r.perHa / 1000).toFixed(2)} t/ha` },
              { key: 'pp', label: 'Per pohon', render: (r) => `${r.perPalm.toFixed(0)} kg` },
            ]} rows={byBlock} />
          </Card>
        </div>
      )}

      {tab === 'finansial' && (
        <div className="stack">
          <Chart title="Pendapatan vs biaya" data={game.history.map((h) => ({ label: h.date.slice(2, 7), revenue: h.revenue / 1e6, cost: h.cost / 1e6 }))}
            keys={[{ key: 'revenue', name: 'Pendapatan (jt)' }, { key: 'cost', name: 'Biaya (jt)' }]} kind="bar" />
          <Chart title="Harga TBS bulanan" data={monthData} keys={[{ key: 'harga', name: 'Rp/kg' }]} kind="line" />
          <div className="grid-2">
            <Card title={<span><Target size={15} /> Titik impas (BEP)</span>}>
              <div className="row tiny"><span>Harga TBS minimal</span><strong style={{ marginLeft: 'auto' }}>{rupiah(fin.bepPrice)}/kg</strong></div>
              <div className="row tiny"><span>Produksi minimal</span><strong style={{ marginLeft: 'auto' }}>{(fin.bepProductionKg / 1000).toFixed(2)} ton</strong></div>
              <div className="row tiny"><span>Harga rata-rata aktual</span><strong style={{ marginLeft: 'auto' }}>{rupiah(game.stats.totalHarvestKg ? fin.totalRevenue / game.stats.totalHarvestKg : 0)}/kg</strong></div>
              <Note tone={fin.bepPrice < (game.stats.totalHarvestKg ? fin.totalRevenue / game.stats.totalHarvestKg : 0) ? 'info' : 'warn'} className="mt-4">
                {fin.bepPrice < (game.stats.totalHarvestKg ? fin.totalRevenue / game.stats.totalHarvestKg : 0)
                  ? 'Harga aktual berada di atas titik impas; operasi menutup seluruh biaya.'
                  : 'Harga aktual masih di bawah titik impas; perbaiki efisiensi atau tunggu pemulihan harga.'}
              </Note>
            </Card>
            <Card title={<span><Gauge size={15} /> Kesehatan finansial</span>}>
              {[
                ['Likuiditas (kas/biaya bulanan)', game.settings.maintenanceCost ? game.cash / game.settings.maintenanceCost : 0],
                ['ROI', fin.roi], ['Margin kotor', fin.totalRevenue ? fin.grossProfit / fin.totalRevenue : 0],
              ].map(([k, v]) => <div key={k as string} className="row tiny"><span className="muted">{k}</span><div style={{ flex: 1, margin: '0 8px' }}><Progress value={Math.min(100, (v as number) * 50)} /></div><strong>{typeof v === 'number' && (k as string).includes('ROI') || (k as string).includes('Margin') ? `${((v as number) * 100).toFixed(1)}%` : (v as number).toFixed(1)}</strong></div>)}
              <Note tone="warn" className="mt-4">Analisis menggunakan data simulasi. Validasi dengan pembukuan riil sebelum keputusan investasi.</Note>
            </Card>
          </div>
        </div>
      )}

      {tab === 'efisiensi' && (
        <div className="stack">
          <Card title="Peringkat efisiensi blok" subtitle="Kg TBS per Rp 1.000 biaya yang tercatat di blok tersebut">
            {byBlock.sort((a, b) => b.eff - a.eff).map((r, i) => (
              <div key={r.id} className="row tiny" style={{ gap: 8 }}>
                <Badge tone={i === 0 ? 'green' : 'gray'}>#{i + 1}</Badge><span style={{ width: 78 }}>{r.block}</span>
                <div style={{ flex: 1 }}><Progress value={r.eff / Math.max(1, byBlock[0].eff) * 100} /></div>
                <span className="muted">{r.eff.toFixed(2)} kg/Rp1rb</span>
              </div>
            ))}
          </Card>
          <div className="grid-2">
            <Card title={<span><LineChart size={15} /> Faktor produksi</span>}>
              <div className="stack tiny" style={{ gap: 8 }}>
                <div className="row"><span>Umur tanaman</span><strong style={{ marginLeft: 'auto' }}>Kurva spesifik varietas</strong></div>
                <div className="row"><span>Kesuburan tanah</span><strong style={{ marginLeft: 'auto' }}>{Math.round(game.blocks.reduce((a, b) => a + b.health, 0) / Math.max(1, game.blocks.length) * 100)}% status</strong></div>
                <div className="row"><span>Ketersediaan air</span><strong style={{ marginLeft: 'auto' }}>{game.weather.length ? Math.round(game.weather[game.weather.length - 1].rainfallMm) : 0} mm/bulan</strong></div>
                <div className="row"><span>Status hara</span><strong style={{ marginLeft: 'auto' }}>{game.fertilizers.length ? Math.round(game.fertilizers[game.fertilizers.length - 1].efficiency * 100) : 0}%</strong></div>
                <div className="row"><span>Cekaman rata-rata</span><strong style={{ marginLeft: 'auto' }}>{Math.round(game.palms.reduce((a, p) => a + p.stress, 0) / Math.max(1, game.palms.length) * 100)}%</strong></div>
                <div className="row"><span>Efisiensi panen</span><strong style={{ marginLeft: 'auto' }}>{Math.round((1 - game.settings.harvestLossRate) * 100)}%</strong></div>
              </div>
            </Card>
            <Card title={<span><PieChart size={15} /> Distribusi popularitas varietas</span>}>
              {[...new Set(game.palms.map((p) => p.varietyId))].map((vid) => {
                const count = game.palms.filter((p) => p.varietyId === vid).length;
                return <div key={vid} className="row tiny"><span style={{ width: 160 }}>{vid}</span><div style={{ flex: 1 }}><Progress value={count / Math.max(1, game.palms.length) * 100} /></div><strong>{count}</strong></div>;
              })}
              {!game.palms.length && <Note>Belum ada tanaman.</Note>}
            </Card>
          </div>
        </div>
      )}
      <div className="row tiny muted"><BarChart3 size={12} /> Grafik dapat diekspor ke Excel bersamaan dengan seluruh data transaksi.</div>
    </div>
  );
}
