import React, { useState } from 'react';
import { Banknote, CalendarRange, CircleDollarSign, Store, Truck } from 'lucide-react';
import { currentPrice, sellTBS } from '../engine/simulation';
import { rupiah } from '../engine/utils';
import { useGame } from '../state/gameStore';
import { Badge, Card, DataTable, Field, Note, PageHeader, Stat } from '../components/common';

const BUYERS = [
  { id: 'pabrik' as const, label: 'Pabrik / mill', factor: 1, deduction: 0.02, desc: 'Harga tertinggi, potongan administrasi kecil, pembayaran relatif tertunda.' },
  { id: 'pengepul' as const, label: 'Pengepul', factor: 0.94, deduction: 0.035, desc: 'Harga lebih rendah, tetapi pembayaran lebih cepat dan fleksibel.' },
  { id: 'independen' as const, label: 'Pembeli independen', factor: 0.89, deduction: 0.035, desc: 'Cocok untuk kebun kecil; harga paling rendah dengan risiko kualitas.' },
];

export function Penjualan() {
  const { game, apply } = useGame();
  const [buyer, setBuyer] = useState(game?.settings.buyer ?? 'pabrik');
  const [kg, setKg] = useState<number | null>(null);
  const [manual, setManual] = useState<number | null>(null);
  if (!game) return null;
  const b = BUYERS.find((x) => x.id === buyer)!;
  const base = game.settings.priceMode === 'manual' ? (manual ?? game.settings.manualPrice) : currentPrice(game);
  const price = Math.max(100, base * b.factor * game.marketShock);
  const amount = Math.min(kg ?? game.stockKg, game.stockKg);
  const gross = amount * price;
  const deduction = gross * b.deduction;
  const transport = amount * 0.035 + game.profile.areaHa * game.settings.transportCostPerKm * 0.5;
  const net = gross - deduction - transport;
  const totalRevenue = game.sales.reduce((a, s) => a + s.net, 0);
  const avgPrice = game.sales.length ? game.sales.reduce((a, s) => a + s.pricePerKg, 0) / game.sales.length : 0;

  return (
    <div className="stack">
      <PageHeader title="Penjualan TBS" description="Tiga pilihan pembeli, tiga mode harga, dan perhitungan potongan serta biaya angkut yang transparan." actions={<Badge tone="green">{game.sales.length} transaksi</Badge>} />
      <div className="grid-4">
        <Stat label="Stok TBS" value={`${(game.stockKg / 1000).toFixed(2)} t`} foot="Siap dijual" tone="green" />
        <Stat label="Pendapatan bersih" value={rupiah(totalRevenue)} foot="Setelah potongan & angkut" tone="gold" />
        <Stat label="Harga rata-rata" value={rupiah(avgPrice)} foot={`Mode: ${game.settings.priceMode}`} />
        <Stat label="Harga saat ini" value={rupiah(currentPrice(game))} foot={`Pengali pasar ${game.marketShock.toFixed(2)}`} />
      </div>

      <div className="grid-2">
        <Card title={<span><Store size={15} /> Buat transaksi penjualan</span>} subtitle="Penjualan mengurangi stok dan langsung menambah saldo kas bersih">
          <Field label="Pembeli">
            <div className="stack" style={{ gap: 6 }}>
              {BUYERS.map((x) => <button key={x.id} className={`choice ${buyer === x.id ? 'selected' : ''}`} onClick={() => setBuyer(x.id)}>
                <div className="row"><strong className="name">{x.label}</strong><span className="tiny muted" style={{ marginLeft: 'auto' }}>{(x.factor * 100).toFixed(0)}% harga dasar</span></div>
                <div className="desc">{x.desc}</div>
              </button>)}
            </div>
          </Field>
          <div className="grid-2">
            <Field label={`Jumlah dijual (kg) · stok ${game.stockKg.toFixed(0)} kg`}><input type="number" min="0" max={game.stockKg} value={kg ?? Math.floor(game.stockKg)} onChange={(e) => setKg(Number(e.target.value))} /></Field>
            {game.settings.priceMode === 'manual' && <Field label="Harga manual (Rp/kg)"><input type="number" value={manual ?? game.settings.manualPrice} onChange={(e) => setManual(Number(e.target.value))} /></Field>}
          </div>
          <div className="card tight" style={{ background: 'var(--slate-50)' }}>
            <div className="row tiny"><span>Harga dasar</span><strong style={{ marginLeft: 'auto' }}>{rupiah(base)}/kg</strong></div>
            <div className="row tiny"><span>Harga setelah pembeli & pasar</span><strong style={{ marginLeft: 'auto' }}>{rupiah(price)}/kg</strong></div>
            <div className="row tiny"><span>Pendapatan kotor</span><strong style={{ marginLeft: 'auto' }}>{rupiah(gross)}</strong></div>
            <div className="row tiny"><span>Potongan ({b.deduction * 100}%)</span><strong style={{ marginLeft: 'auto' }}>-{rupiah(deduction)}</strong></div>
            <div className="row tiny"><Truck size={11} /><span>Biaya angkut</span><strong style={{ marginLeft: 'auto' }}>-{rupiah(transport)}</strong></div>
            <div className="row tiny mt-2"><span><strong>Pendapatan bersih</strong></span><strong style={{ marginLeft: 'auto', color: '#15803d' }}>{rupiah(net)}</strong></div>
          </div>
          <div className="row mt-2"><button className="btn primary" disabled={amount <= 0} onClick={() => apply((g) => sellTBS(g, amount, buyer, manual ?? undefined))}><Banknote size={14} /> Jual sekarang</button></div>
          {game.settings.autoSell && <Note tone="info">Penjualan otomatis AKTIF: seluruh stok terjual pada akhir bulan dengan pembeli dan mode harga dari Pengaturan.</Note>}
        </Card>

        <Card title={<span><CircleDollarSign size={15} /> Riwayat harga</span>} subtitle="Harga dinamis dipengaruhi musim, inflasi, kejadian pasar, dan pengali pasar">
          <DataTable empty="Belum ada penjualan."
            columns={[
              { key: 'd', label: 'Tanggal', render: (r) => r.date },
              { key: 'b', label: 'Pembeli', render: (r) => BUYERS.find((x) => x.id === r.buyer)?.label ?? r.buyer },
              { key: 'kg', label: 'Kg', render: (r) => r.kg.toLocaleString('id-ID') },
              { key: 'p', label: 'Harga/kg', render: (r) => rupiah(r.pricePerKg) },
              { key: 'n', label: 'Bersih', render: (r) => rupiah(r.net) },
            ]} rows={[...game.sales].reverse().slice(0, 20)} />
          {game.events.filter((e) => e.type.startsWith('harga')).length > 0 && (
            <Note tone="warn" className="mt-4">Ada {game.events.filter((e) => e.type.startsWith('harga') && !e.resolved).length} keputusan harga yang belum dijawab di Dashboard.</Note>
          )}
        </Card>
      </div>

      <Card title="Seluruh transaksi penjualan">
        <DataTable empty="Belum ada transaksi."
          columns={[
            { key: 'd', label: 'Tanggal', render: (r) => r.date },
            { key: 'b', label: 'Pembeli', render: (r) => r.buyer },
            { key: 'kg', label: 'Kg', render: (r) => r.kg.toLocaleString('id-ID', { maximumFractionDigits: 2 }) },
            { key: 'g', label: 'Kotor', render: (r) => rupiah(r.gross) },
            { key: 'p', label: 'Potongan', render: (r) => rupiah(r.deduction) },
            { key: 't', label: 'Angkut', render: (r) => rupiah(r.transport) },
            { key: 'n', label: 'Bersih', render: (r) => rupiah(r.net) },
          ]} rows={[...game.sales].reverse()} />
      </Card>
      <div className="row tiny muted"><CalendarRange size={12} /> Semua harga awal adalah asumsi simulasi. Ubah pada menu Pengaturan sesuai kondisi lokal Anda.</div>
    </div>
  );
}
