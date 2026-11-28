import React, { useState } from 'react';
import { Banknote, Building2, HandCoins, Landmark, Percent, Users } from 'lucide-react';
import { repayLoan, takeLoan } from '../engine/simulation';
import { rupiah } from '../engine/utils';
import { useGame } from '../state/gameStore';
import { Badge, Card, DataTable, Field, Note, PageHeader, Progress, Stat } from '../components/common';

const SOURCES = [
  { name: 'Bank BRI', rate: 0.11, icon: <Building2 size={14} />, desc: 'KUR pertanian; bunga simulasi mengikuti pengaturan.' },
  { name: 'Bank Mandiri', rate: 0.115, icon: <Landmark size={14} />, desc: 'Kredit investasi perkebunan dengan angsuran bulanan.' },
  { name: 'Koperasi', rate: 0.09, icon: <Users size={14} />, desc: 'Bunga lebih rendah, plafon terbatas.' },
  { name: 'Modal pribadi / keluarga', rate: 0.06, icon: <HandCoins size={14} />, desc: 'Tanpa biaya administrasi bank; dicatat sebagai pinjaman.' },
];

export function Pinjaman() {
  const { game, apply } = useGame();
  const [source, setSource] = useState(SOURCES[0].name);
  const [principal, setPrincipal] = useState(100000000);
  if (!game) return null;
  const active = game.loans.filter((l) => l.active);
  const totalOutstanding = active.reduce((a, l) => a + l.outstanding, 0);
  const totalInterest = game.ledger.filter((e) => e.category === 'bunga').reduce((a, e) => a + e.amount, 0);

  return (
    <div className="stack">
      <PageHeader title="Pinjaman & Permodalan" description="Pengajuan kredit, bunga bulanan, angsuran otomatis, dan biaya administrasi. Semua bunga adalah asumsi simulasi." actions={<Badge tone="green">{active.length} pinjaman aktif</Badge>} />
      <div className="grid-4">
        <Stat label="Saldo kas" value={rupiah(game.cash)} foot="Likuiditas saat ini" tone="green" />
        <Stat label="Total pokok terutang" value={rupiah(totalOutstanding)} foot={`${active.length} pinjaman aktif`} tone="gold" />
        <Stat label="Bunga dibayar" value={rupiah(totalInterest)} foot="Kumulatif" />
        <Stat label="Rasio utang/kas" value={`${(totalOutstanding / Math.max(1, game.cash)).toFixed(2)}×`} foot={totalOutstanding > game.cash * 3 ? 'Perlu perhatian' : 'Masih terkendali'} tone={totalOutstanding > game.cash * 3 ? 'red' : ''} />
      </div>

      <div className="grid-2">
        <Card title={<span><Banknote size={15} /> Ajukan pinjaman</span>} subtitle="Dana langsung masuk kas; biaya admin 1% dipotong dari pencatatan dan pokok tetap diangsur">
          <Field label="Sumber dana">
            <div className="stack" style={{ gap: 6 }}>
              {SOURCES.map((s) => <button key={s.name} className={`choice ${source === s.name ? 'selected' : ''}`} onClick={() => setSource(s.name)}>
                <div className="row">{s.icon}<strong className="name">{s.name}</strong><span className="tiny muted" style={{ marginLeft: 'auto' }}>{(s.rate * 100).toFixed(1)}%/th</span></div>
                <div className="desc">{s.desc}</div>
              </button>)}
            </div>
          </Field>
          <Field label="Jumlah pinjaman (Rp)"><input type="number" min="1000000" step="1000000" value={principal} onChange={(e) => setPrincipal(Number(e.target.value))} /></Field>
          <div className="grid-2 tiny">
            <div className="row"><span>Bunga tahunan</span><strong style={{ marginLeft: 'auto' }}>{(game.settings.interestRate * 100).toFixed(1)}%</strong></div>
            <div className="row"><span>Biaya admin (1%)</span><strong style={{ marginLeft: 'auto' }}>{rupiah(principal * 0.01)}</strong></div>
            <div className="row"><span>Jangka waktu</span><strong style={{ marginLeft: 'auto' }}>{game.settings.loanTermMonths} bulan</strong></div>
            <div className="row"><span>Angsuran pokok/bulan</span><strong style={{ marginLeft: 'auto' }}>{rupiah(principal / game.settings.loanTermMonths)}</strong></div>
          </div>
          <Note tone="warn" className="mt-4">Bunga dihitung dari saldo pokok yang tersisa. Jika kas tidak cukup, angsuran ditunda dan dicatat sebagai peringatan; bunga tetap berjalan.</Note>
          <div className="row mt-2"><button className="btn primary" disabled={principal <= 0} onClick={() => apply((g) => takeLoan(g, principal, source, SOURCES.find((s) => s.name === source)?.rate ?? g.settings.interestRate, g.settings.loanTermMonths))}><HandCoins size={14} /> Ajukan sekarang</button></div>
        </Card>

        <Card title={<span><Percent size={15} /> Portofolio pinjaman</span>} subtitle="Klik lunasi untuk membayar pokok secara sukarela">
          {!active.length && <Note>Belum ada pinjaman aktif.</Note>}
          <div className="stack" style={{ gap: 10 }}>
            {active.map((l) => (
              <div key={l.id} className="card tight">
                <div className="row" style={{ justifyContent: 'space-between' }}><strong className="small">{l.source}</strong><Badge tone="gold">{(l.annualRate * 100).toFixed(1)}%/th</Badge></div>
                <div className="row tiny mt-2"><span>Pokok awal</span><strong style={{ marginLeft: 'auto' }}>{rupiah(l.principal)}</strong></div>
                <div className="row tiny"><span>Sisa pokok</span><strong style={{ marginLeft: 'auto' }}>{rupiah(l.outstanding)}</strong></div>
                <div className="mt-2"><Progress value={(1 - l.outstanding / l.principal) * 100} /></div>
                <div className="row tiny mt-2"><span>Angsuran {l.paidMonths}/{l.termMonths}</span><button className="btn sm" disabled={game.cash < l.outstanding} onClick={() => apply((g) => repayLoan(g, l.id))}>Lunasi</button></div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card title="Riwayat pinjaman">
        <DataTable empty="Belum ada pinjaman."
          columns={[
            { key: 's', label: 'Sumber', render: (r) => r.source },
            { key: 'p', label: 'Pokok', render: (r) => rupiah(r.principal) },
            { key: 'r', label: 'Bunga/th', render: (r) => `${(r.annualRate * 100).toFixed(1)}%` },
            { key: 't', label: 'Tenor', render: (r) => `${r.termMonths} bln` },
            { key: 'd', label: 'Mulai', render: (r) => r.startedOn },
            { key: 'o', label: 'Sisa', render: (r) => rupiah(r.outstanding) },
            { key: 'a', label: 'Status', render: (r) => <Badge tone={r.active ? 'gold' : 'green'}>{r.active ? 'Berjalan' : 'Lunas'}</Badge> },
          ]} rows={game.loans} />
      </Card>
      <div className="row tiny muted"><Banknote size={12} /> Suku bunga, tenor, dan biaya admin dapat diubah pada menu Pengaturan. Semua nilai di halaman ini adalah asumsi simulasi.</div>
    </div>
  );
}
