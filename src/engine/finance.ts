import type { LedgerEntry, LedgerCategory } from '../types';

export interface FinanceSummary {
  initialCash: number;
  totalInvestment: number;
  totalOperational: number;
  totalRevenue: number;
  depreciation: number;
  assets: number;
  loanDisbursed: number;
  principalPaid: number;
  interestPaid: number;
  taxes: number;
  other: number;
  grossProfit: number;
  netProfit: number;
  cash: number;
  costPerKg: number;
  costPerHa: number;
  revenuePerHa: number;
  roi: number;
  npv: number;
  irr: number | null;
  paybackMonths: number | null;
  bepPrice: number;
  bepProductionKg: number;
  transactions: number;
}

const sum = (l: LedgerEntry[], cats: LedgerCategory[]) =>
  l.reduce((s, e) => (cats.includes(e.category) ? s + e.amount : s), 0);

export function npv(rate: number, flows: number[]): number {
  return flows.reduce((s, f, i) => s + f / Math.pow(1 + rate, i), 0);
}

/** IRR dengan metode biseksi pada range [-0.9, 10]; null bila tidak ada solusi. */
export function irr(flows: number[]): number | null {
  if (!flows.some((f) => f < 0) || !flows.some((f) => f > 0)) return null;
  const f = (r: number) => npv(r, flows);
  let lo = -0.9;
  let hi = 10;
  let flo = f(lo);
  let fhi = f(hi);
  if (flo * fhi > 0) return null;
  for (let i = 0; i < 160; i++) {
    const mid = (lo + hi) / 2;
    const fm = f(mid);
    if (Math.abs(fm) < 1e-6) return mid;
    if (flo * fm <= 0) { hi = mid; fhi = fm; } else { lo = mid; flo = fm; }
  }
  return (lo + hi) / 2;
}

export function payback(flows: number[]): number | null {
  let cum = 0;
  for (let i = 0; i < flows.length; i++) {
    const prev = cum;
    cum += flows[i];
    if (cum >= 0 && prev < 0 && flows[i] !== 0) {
      return i - 1 + Math.abs(prev) / flows[i];
    }
  }
  return null;
}

export interface FinanceInput {
  ledger: LedgerEntry[];
  initialCash: number;
  areaHa: number;
  totalHarvestKg: number;
  discountRate: number;
  monthsElapsed: number;
}

/**
 * Ringkasan akuntansi perkebunan. Biaya investasi (capex) tidak dibebankan
 * langsung ke laba rugi; penyusutan dicatat terpisah dan bersifat non-kas.
 */
export function summarizeFinance(input: FinanceInput): FinanceSummary {
  const { ledger, initialCash, areaHa, totalHarvestKg, discountRate } = input;
  const totalInvestment = sum(ledger, ['investasi']);
  const totalOperational = sum(ledger, ['operasional', 'lainnya']);
  const totalRevenue = sum(ledger, ['pendapatan']);
  const depreciation = sum(ledger, ['penyusutan']);
  const assets = sum(ledger, ['aset']);
  const loanDisbursed = sum(ledger, ['pinjaman']);
  const principalPaid = sum(ledger, ['angsuran']);
  const interestPaid = sum(ledger, ['bunga']);
  const taxes = sum(ledger, ['pajak']);
  const other = sum(ledger, ['lainnya']);

  const cash = initialCash + totalRevenue + loanDisbursed
    - totalInvestment - totalOperational - assets - principalPaid - interestPaid - taxes;
  const grossProfit = totalRevenue - totalOperational;
  const netProfit = grossProfit - depreciation - interestPaid - taxes;
  const costPerKg = totalHarvestKg > 0 ? (totalOperational + depreciation) / totalHarvestKg : 0;
  const roi = totalInvestment > 0 ? netProfit / totalInvestment : 0;
  const fixedCosts = depreciation + interestPaid + taxes + totalInvestment * 0.08;
  const varPerKg = totalHarvestKg > 0 ? totalOperational / totalHarvestKg : 0;
  const avgPrice = totalHarvestKg > 0 ? totalRevenue / totalHarvestKg : 0;
  const bepPrice = varPerKg + (totalHarvestKg > 0 ? fixedCosts / totalHarvestKg : 0);
  const bepProductionKg = avgPrice > varPerKg ? fixedCosts / (avgPrice - varPerKg) : 0;

  // Arus kas tahunan untuk NPV/IRR: tahun 0 = -modal awal
  const byYear = new Map<number, number>();
  byYear.set(0, -initialCash);
  for (const e of ledger) {
    const y = Math.floor(e.monthIndex / 12) + 1;
    const sign = ['pendapatan', 'pinjaman'].includes(e.category) ? 1 : -1;
    byYear.set(y, (byYear.get(y) ?? 0) + sign * e.amount);
  }
  // Tahun tanpa transaksi tetap harus menjadi arus kas 0, jika tidak NPV/IRR
  // akan "memampatkan" waktu dan menghasilkan angka yang terlalu optimistis.
  const maxYear = Math.max(0, ...Array.from(byYear.keys()));
  const flows = Array.from({ length: maxYear + 1 }, (_, y) => byYear.get(y) ?? 0);
  const npvValue = npv(discountRate, flows);

  return {
    initialCash, totalInvestment, totalOperational, totalRevenue, depreciation, assets,
    loanDisbursed, principalPaid, interestPaid, taxes, other, grossProfit, netProfit, cash,
    costPerKg,
    costPerHa: areaHa > 0 ? totalOperational / areaHa : 0,
    revenuePerHa: areaHa > 0 ? totalRevenue / areaHa : 0,
    roi, npv: npvValue, irr: irr(flows), paybackMonths: payback(flows),
    bepPrice, bepProductionKg, transactions: ledger.length,
  };
}

/** Arus kas kumulatif bulanan untuk grafik. */
export function monthlyCashFlow(ledger: LedgerEntry[], initialCash: number): { monthIndex: number; flow: number; cumulative: number }[] {
  const map = new Map<number, number>();
  for (const e of ledger) {
    const sign = ['pendapatan', 'pinjaman'].includes(e.category) ? 1 : -1;
    map.set(e.monthIndex, (map.get(e.monthIndex) ?? 0) + sign * e.amount);
  }
  let cum = initialCash;
  return Array.from(map.entries()).sort((a, b) => a[0] - b[0]).map(([monthIndex, flow]) => {
    cum += flow;
    return { monthIndex, flow, cumulative: cum };
  });
}
