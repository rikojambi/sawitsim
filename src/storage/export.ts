import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { summarizeFinance } from '../engine/finance';
import { STARTPOINT } from '../engine/simulation';
import { rupiah } from '../engine/utils';
import type { GameState } from '../types';

/** Ekspor laporan ke Excel (multi-sheet). */
export function exportExcel(game: GameState) {
  const wb = XLSX.utils.book_new();
  const fin = summarizeFinance({
    ledger: game.ledger, initialCash: game.profile.initialCapital, areaHa: game.profile.areaHa,
    totalHarvestKg: game.stats.totalHarvestKg, discountRate: game.settings.interestRate,
    monthsElapsed: game.monthIndex,
  });
  const summary = [
    ['Palm Estate Simulator – Indonesia Edition'],
    ['Nama kebun', game.profile.name], ['Pemilik', game.profile.owner],
    ['Luas (ha)', game.profile.areaHa], ['Generasi', game.generation],
    ['Tanggal simulasi', game.date], ['Total investasi', fin.totalInvestment],
    ['Total biaya operasional', fin.totalOperational], ['Total pendapatan', fin.totalRevenue],
    ['Laba kotor', fin.grossProfit], ['Laba bersih', fin.netProfit],
    ['Saldo kas', fin.cash], ['Biaya per kg TBS', fin.costPerKg],
    ['ROI', fin.roi], ['NPV', fin.npv], ['IRR', fin.irr ?? 'n/a'],
    ['Total TBS (kg)', game.stats.totalHarvestKg], ['Total pohon', game.palms.length],
  ];
  const add = (name: string, rows: (string | number)[][]) => {
    const ws = XLSX.utils.aoa_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31));
  };
  add('Ringkasan', summary);
  add('Transaksi', [['Tanggal', 'Bulan', 'Kategori', 'Akun', 'Jumlah', 'Keterangan'],
    ...game.ledger.map((e) => [e.date, e.monthIndex, e.category, e.account, e.amount, e.description])]);
  add('Panen', [['Tanggal', 'Blok', 'Tandan', 'Berat rata2 (kg)', 'TBS (kg)', 'Loss (kg)', 'Biaya', 'Metode'],
    ...game.harvests.map((h) => [h.date, h.blockId, h.bunches, h.avgBunchKg, h.tbsKg, h.lossKg, h.cost, h.method])]);
  add('Penjualan', [['Tanggal', 'Pembeli', 'Kg', 'Harga/kg', 'Kotor', 'Potongan', 'Angkut', 'Bersih'],
    ...game.sales.map((v) => [v.date, v.buyer, v.kg, v.pricePerKg, v.gross, v.deduction, v.transport, v.net])]);
  add('Cuaca', [['Bulan', 'Curah hujan (mm)', 'Hari hujan', 'Suhu', 'Kelembapan', 'Kekeringan', 'Banjir'],
    ...game.weather.map((w) => [w.date, w.rainfallMm, w.rainyDays, w.tempC, w.humidity, w.drought ? 'Ya' : 'Tidak', w.flood ? 'Ya' : 'Tidak'])]);
  add('Bulanan', [['Bulan', 'Produksi kg', 'Pendapatan', 'Biaya', 'Laba', 'Kas', 'Harga TBS', 'Sehat %'],
    ...game.history.map((h) => [h.date, h.productionKg, h.revenue, h.cost, h.profit, h.cash, h.pricePerKg, h.healthyPct])]);
  add('Tanaman', [['ID', 'Blok', 'Varietas', 'Tanam', 'Generasi', 'Status', 'Tinggi (m)', 'Total kg'],
    ...game.palms.map((p) => [p.id, p.blockId, p.varietyId, p.plantedOn, p.generation, p.health, p.heightM, p.cumulativeKg])]);
  XLSX.writeFile(wb, `laporan-${game.profile.name.replace(/[^\w\s-]/g, '')}.xlsx`);
}

/** Ekspor ringkasan ke PDF menggunakan font standar ASCII (kompatibel offline). */
export function exportPDF(game: GameState) {
  const doc = new jsPDF();
  const fin = summarizeFinance({
    ledger: game.ledger, initialCash: game.profile.initialCapital, areaHa: game.profile.areaHa,
    totalHarvestKg: game.stats.totalHarvestKg, discountRate: game.settings.interestRate,
    monthsElapsed: game.monthIndex,
  });
  doc.setFontSize(16);
  doc.text('Palm Estate Simulator - Laporan Perkebunan', 14, 18);
  doc.setFontSize(10);
  doc.text(`${game.profile.name} | ${game.profile.owner} | ${game.profile.areaHa} ha`, 14, 26);
  doc.text(`Tanggal simulasi: ${game.date} | Generasi: ${game.generation}`, 14, 32);
  autoTable(doc, {
    startY: 38,
    head: [['Indikator', 'Nilai']],
    body: [
      ['Total investasi', rupiah(fin.totalInvestment)],
      ['Total biaya operasional', rupiah(fin.totalOperational)],
      ['Total pendapatan', rupiah(fin.totalRevenue)],
      ['Laba kotor', rupiah(fin.grossProfit)],
      ['Laba bersih', rupiah(fin.netProfit)],
      ['Saldo kas', rupiah(fin.cash)],
      ['Biaya per kg TBS', rupiah(fin.costPerKg)],
      ['ROI', `${(fin.roi * 100).toFixed(2)}%`],
      ['NPV', rupiah(fin.npv)],
      ['IRR', fin.irr ? `${(fin.irr * 100).toFixed(2)}%` : '-'],
      ['Payback (bulan)', fin.paybackMonths ? fin.paybackMonths.toFixed(1) : '-'],
      ['BEP harga TBS', rupiah(fin.bepPrice)],
      ['Total TBS', `${(game.stats.totalHarvestKg / 1000).toFixed(2)} ton`],
      ['Jumlah pohon', String(game.palms.length)],
    ],
  });
  const y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  doc.text('Ringkasan 12 bulan terakhir', 14, y);
  autoTable(doc, {
    startY: y + 4,
    head: [['Bulan', 'TBS (kg)', 'Pendapatan', 'Biaya', 'Kas']],
    body: game.history.slice(-12).map((h) => [h.date, h.productionKg, h.revenue, h.cost, h.cash]),
  });
  doc.save(`laporan-${game.profile.name.replace(/[^\w\s-]/g, '')}.pdf`);
}

export function exportCSV(game: GameState) {
  const header = 'Tanggal,Produksi kg,Pendapatan,Biaya,Laba,Kas,Harga TBS,Sehat persen\n';
  const rows = game.history.map((h) =>
    [h.date, h.productionKg, h.revenue, h.cost, h.profit, h.cash, h.pricePerKg, h.healthyPct].join(',')).join('\n');
  const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `riwayat-${game.profile.name}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export const simulationStartDate = STARTPOINT;
