import { describe, expect, it } from 'vitest';
import { irr, monthlyCashFlow, npv, payback, summarizeFinance } from '../engine/finance';
import { entry } from './helpers';

describe('Finansial: NPV, IRR, payback, BEP', () => {
  it('NPV mendiskonto arus kas dengan benar', () => {
    expect(npv(0.1, [-100, 110])).toBeCloseTo(0, 6);
    expect(npv(0.1, [-1000, 0, 1210])).toBeCloseTo(0, 6);
    expect(npv(0, [-100, 50, 70])).toBeCloseTo(20, 6);
  });

  it('IRR biseksi menemukan tingkat diskonto nol-NPV', () => {
    expect(irr([-100, 110])).toBeCloseTo(0.1, 3);
    expect(irr([-1000, 0, 1210])).toBeCloseTo(0.1, 3);
    expect(irr([-100, -50])).toBeNull();
    expect(irr([100, 110])).toBeNull();
  });

  it('payback menginterpolasi bulan pengembalian modal', () => {
    expect(payback([-100, 50, 60])).toBeCloseTo(1.8333, 3);
    expect(payback([-100, 10, 10])).toBeNull();
  });

  it('ringkasan finansial konsisten dengan buku besar buatan', () => {
    const fin = summarizeFinance({
      ledger: [
        entry(0, 'investasi', 200000),
        entry(1, 'operasional', 100000),
        entry(1, 'pendapatan', 300000),
        entry(2, 'bunga', 10000),
        entry(2, 'angsuran', 50000),
        entry(2, 'pinjaman', 100000),
      ],
      initialCash: 1000000,
      areaHa: 2,
      totalHarvestKg: 10000,
      discountRate: 0.1,
      monthsElapsed: 3,
    });
    expect(fin.totalInvestment).toBe(200000);
    expect(fin.totalOperational).toBe(100000);
    expect(fin.totalRevenue).toBe(300000);
    expect(fin.loanDisbursed).toBe(100000);
    expect(fin.principalPaid).toBe(50000);
    expect(fin.interestPaid).toBe(10000);
    expect(fin.cash).toBe(1040000);
    expect(fin.grossProfit).toBe(200000);
    expect(fin.netProfit).toBe(190000);
    expect(fin.roi).toBeCloseTo(0.95, 6);
    expect(fin.costPerKg).toBeCloseTo(10, 6);
    expect(fin.costPerHa).toBeCloseTo(50000, 6);
    expect(fin.revenuePerHa).toBeCloseTo(150000, 6);
    expect(fin.bepPrice).toBeCloseTo(12.6, 6);
    expect(fin.bepProductionKg).toBeCloseTo(1300, 6);
    expect(fin.transactions).toBe(6);
    // Semua transaksi terjadi pada tahun pertama (bulan 0–11), sehingga
    // arus kas tahun 0 adalah modal awal dan tahun 1 adalah neto 40 ribu.
    expect(fin.npv).toBeCloseTo(npv(0.1, [-1000000, 40000]), 6);
    expect(fin.irr).toBeNull();
  });

  it('BEP tidak menghasilkan angka negatif bila belum ada produksi', () => {
    const fin = summarizeFinance({
      ledger: [entry(0, 'investasi', 100000)],
      initialCash: 500000, areaHa: 1, totalHarvestKg: 0,
      discountRate: 0.1, monthsElapsed: 1,
    });
    expect(fin.costPerKg).toBe(0);
    expect(fin.bepPrice).toBeGreaterThanOrEqual(0);
    expect(fin.bepProductionKg).toBe(0);
    expect(fin.npv).toBeCloseTo(npv(0.1, [-500000, -100000]), 6);
  });

  it('arus kas bulanan mengakumulasi penerimaan dan pengeluaran', () => {
    const flows = monthlyCashFlow([
      entry(0, 'investasi', 100),
      entry(1, 'pendapatan', 250),
      entry(1, 'operasional', 50),
    ], 1000);
    expect(flows.map((f) => f.flow)).toEqual([-100, 200]);
    expect(flows.map((f) => f.cumulative)).toEqual([900, 1100]);
  });
});
