import React, { useState } from 'react';
import { BarChart3, Download, FileSpreadsheet, FileText, PieChart, Receipt, TrendingUp, Wallet } from 'lucide-react';
import { summarizeFinance, monthlyCashFlow } from '../engine/finance';
import { rupiah } from '../engine/utils';
import { exportCSV, exportExcel, exportPDF } from '../storage/export';
import { useGame } from '../state/gameStore';
import { Chart } from '../components/Charts';
import { Badge, Card, DataTable, Note, PageHeader, Stat, Tabs } from '../components/common';

const CATS = ['investasi', 'operasional', 'pendapatan', 'bunga', 'angsuran', 'lainnya', 'penyusutan', 'aset', 'pajak'];

export function Keuangan() {
  const { game } = useGame();
  const [tab, setTab] = useState<'ringkasan' | 'bukuber' | 'aruskas'>('ringkasan');
  const [cat, setCat] = useState('semua');
  if (!game) return null;
  const fin = summarizeFinance({
    ledger: game.ledger, initialCash: game.profile.initialCapital, areaHa: game.profile.areaHa,
    totalHarvestKg: game.stats.totalHarvestKg, discountRate: game.settings.interestRate, monthsElapsed: game.monthIndex,
  });
  const ledger = game.ledger.filter((e) => cat === 'semua' || e.category === cat).slice().reverse();
  const flow = monthlyCashFlow(game.ledger, game.profile.initialCapital);
  const chartData = flow.slice(-36).map((f) => ({ label: `B${f.monthIndex}`, arus: f.flow, kumulatif: f.cumulative / 1e6 }));
  const composition = CATS.map((c) => ({ name: c, nilai: game.ledger.filter((e) => e.category === c).reduce((a, e) => a + e.amount, 0) })).filter((x) => x.nilai > 0);

  return (
    <div className="stack">
      <PageHeader title="Laporan Keuangan" description="Pembukuan lengkap: investasi, operasional, pendapatan, laba rugi, arus kas, NPV, IRR, payback, dan BEP."
        actions={<><button className="btn sm" onClick={() => exportExcel(game)}><FileSpreadsheet size={14} /> Excel</button><button className="btn sm" onClick={() => exportPDF(game)}><FileText size={14} /> PDF</button><button className="btn sm" onClick={() => exportCSV(game)}><Download size={14} /> CSV</button></>} />
      <div className="grid-4">
        <Stat label="Saldo kas" value={rupiah(game.cash)} foot={`Modal ${rupiah(game.profile.initialCapital)}`} tone="green" />
        <Stat label="Total pendapatan" value={rupiah(fin.totalRevenue)} foot={`${game.sales.length} transaksi`} tone="gold" />
        <Stat label="Total biaya" value={rupiah(fin.totalInvestment + fin.totalOperational)} foot={`Investasi ${rupiah(fin.totalInvestment)}`} />
        <Stat label="Laba bersih" value={rupiah(fin.netProfit)} foot={`ROI ${(fin.roi * 100).toFixed(1)}%`} tone={fin.netProfit >= 0 ? 'green' : 'red'} />
      </div>

      <Tabs tabs={[{ id: 'ringkasan', label: 'Ringkasan' }, { id: 'aruskas', label: 'Arus kas & grafik' }, { id: 'bukuber', label: 'Buku besar' }]} value={tab} onChange={setTab} />

      {tab === 'ringkasan' && (
        <div className="stack">
          <div className="grid-3">
            <Card title={<span><Wallet size={15} /> Neraca & laba rugi</span>}>
              {[
                ['Modal awal', fin.initialCash], ['Total investasi (capex)', fin.totalInvestment],
                ['Biaya operasional', fin.totalOperational], ['Penyusutan (non-kas)', fin.depreciation],
                ['Bunga pinjaman', fin.interestPaid], ['Pokok dibayar', fin.principalPaid],
                ['Pajak', fin.taxes], ['Pendapatan', fin.totalRevenue],
                ['Laba kotor', fin.grossProfit], ['Laba bersih', fin.netProfit],
              ].map(([k, v]) => <div key={k as string} className="row tiny"><span className="muted">{k}</span><strong style={{ marginLeft: 'auto' }}>{rupiah(v as number)}</strong></div>)}
            </Card>
            <Card title={<span><TrendingUp size={15} /> Kinerja investasi</span>}>
              {[
                ['ROI', `${(fin.roi * 100).toFixed(2)}%`], ['NPV', rupiah(fin.npv)],
                ['IRR', fin.irr ? `${(fin.irr * 100).toFixed(2)}%` : 'Belum terdeterminasi'],
                ['Payback (tahun)', fin.paybackMonths ? (fin.paybackMonths / 12).toFixed(2) : 'Belum tercapai'],
                ['Biaya per kg TBS', rupiah(fin.costPerKg)],
                ['Biaya per ha', rupiah(fin.costPerHa)],
                ['Pendapatan per ha', rupiah(fin.revenuePerHa)],
                ['BEP harga TBS', rupiah(fin.bepPrice)],
                ['BEP produksi', `${(fin.bepProductionKg / 1000).toFixed(2)} t`],
                ['Jumlah transaksi', String(fin.transactions)],
              ].map(([k, v]) => <div key={k as string} className="row tiny"><span className="muted">{k}</span><strong style={{ marginLeft: 'auto' }}>{v}</strong></div>)}
              <Note tone="info" className="mt-4">NPV/IRR dihitung dari arus kas tahunan dengan tahun 0 = modal awal. Tingkat diskon mengikuti suku bunga pinjaman pada Pengaturan.</Note>
            </Card>
            <Card title={<span><PieChart size={15} /> Komposisi transaksi</span>}>
              {composition.map((c) => <div key={c.name} className="row tiny"><span style={{ width: 90 }}>{c.name}</span><div style={{ flex: 1 }}><div className="progress"><div style={{ width: `${c.nilai / Math.max(1, fin.totalInvestment + fin.totalOperational + fin.totalRevenue) * 100}%` }} /></div></div><span className="muted">{rupiah(c.nilai)}</span></div>)}
              <Note tone="warn" className="mt-4">Biaya investasi tidak dibebankan seluruhnya ke laba rugi; penyusutan dicatat terpisah sebagai biaya non-kas.</Note>
            </Card>
          </div>
          <Card title={<span><Receipt size={15} /> Ringkasan per tahun</span>}>
            <DataTable columns={[
              { key: 'y', label: 'Tahun', render: (r) => r.year },
              { key: 'p', label: 'Produksi', render: (r) => `${r.prod.toFixed(1)} t` },
              { key: 'rev', label: 'Pendapatan', render: (r) => rupiah(r.rev) },
              { key: 'cost', label: 'Biaya', render: (r) => rupiah(r.cost) },
              { key: 'pr', label: 'Laba', render: (r) => rupiah(r.rev - r.cost) },
            ]} rows={Array.from(new Set(game.history.map((h) => h.date.slice(0, 4)))).map((year) => {
              const rows = game.history.filter((h) => h.date.startsWith(year));
              return { id: year, year, prod: rows.reduce((a, h) => a + h.productionKg, 0) / 1000, rev: rows.reduce((a, h) => a + h.revenue, 0), cost: rows.reduce((a, h) => a + h.cost, 0) };
            })} />
          </Card>
        </div>
      )}

      {tab === 'aruskas' && (
        <div className="stack">
          <Chart title="Arus kas bulanan" data={chartData} keys={[{ key: 'arus', name: 'Arus kas' }]} kind="bar" yFormat="rupiah" />
          <Chart title="Saldo kas kumulatif (juta Rp)" data={chartData} keys={[{ key: 'kumulatif', name: 'Kas kumulatif (jt)' }]} kind="area" />
          <Chart title="Produksi, pendapatan, biaya" data={game.history.slice(-24).map((h) => ({ label: h.date.slice(2, 7), tbs: h.productionKg / 1000, revenue: h.revenue / 1e6, cost: h.cost / 1e6 }))}
            keys={[{ key: 'revenue', name: 'Pendapatan (jt)' }, { key: 'cost', name: 'Biaya (jt)' }]} kind="line" />
        </div>
      )}

      {tab === 'bukuber' && (
        <Card title="Buku besar / jurnal umum" subtitle={`${game.ledger.length} transaksi tercatat`} actions={<select style={{ width: 160 }} value={cat} onChange={(e) => setCat(e.target.value)}><option value="semua">Semua kategori</option>{CATS.map((c) => <option key={c}>{c}</option>)}</select>}>
          <DataTable columns={[
            { key: 'd', label: 'Tanggal', render: (r) => r.date },
            { key: 'b', label: 'Bulan', render: (r) => r.monthIndex },
            { key: 'c', label: 'Kategori', render: (r) => <Badge tone={r.category === 'pendapatan' ? 'green' : r.category === 'investasi' ? 'gold' : 'gray'}>{r.category}</Badge> },
            { key: 'a', label: 'Akun', render: (r) => r.account },
            { key: 'm', label: 'Jumlah', render: (r) => rupiah(r.amount) },
            { key: 'k', label: 'Keterangan', render: (r) => r.description },
          ]} rows={ledger} />
        </Card>
      )}

      <div className="row tiny muted"><BarChart3 size={12} /> Ekspor Excel berisi 7 lembar: ringkasan, transaksi, panen, penjualan, cuaca, bulanan, dan tanaman.</div>
    </div>
  );
}
