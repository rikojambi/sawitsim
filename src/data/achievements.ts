export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  icon: string;
  check: (s: {
    palms: number; harvestKg: number; generations: number; revenue: number;
    productivePalms: number; cash: number; events: number;
  }) => boolean;
}

/** Pencapaian berbasis hasil permainan, bukan lamanya waktu bermain. */
export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'petani_pemula', name: 'Petani Pemula', description: 'Membuat kebun pertama dan menyiapkan lahan', icon: '🌱', check: (s) => s.palms > 0 },
  { id: 'kebun_pertama', name: 'Kebun Pertama', description: 'Menanam bibit pertama di kebun', icon: '🌴', check: (s) => s.palms > 0 },
  { id: 'seribu_pohon', name: '1.000 Pohon', description: 'Memiliki 1.000 pohon sawit tertanam', icon: '🌳', check: (s) => s.palms >= 1000 },
  { id: 'panen_perdana', name: 'Panen Perdana', description: 'Menghasilkan TBS pertama', icon: '🧺', check: (s) => s.harvestKg > 0 },
  { id: 'produksi_100', name: 'Produksi 100 Ton', description: 'Total panen TBS mencapai 100 ton', icon: '📦', check: (s) => s.harvestKg >= 100000 },
  { id: 'produksi_500', name: 'Produksi 500 Ton', description: 'Total panen TBS mencapai 500 ton', icon: '🚚', check: (s) => s.harvestKg >= 500000 },
  { id: 'kebun_produktif', name: 'Kebun Produktif', description: 'Memiliki 100 tanaman produktif', icon: '✅', check: (s) => s.productivePalms >= 100 },
  { id: 'manajer', name: 'Manajer Perkebunan', description: 'Mengelola kebun hingga pendapatan Rp 1 miliar', icon: '📊', check: (s) => s.revenue >= 1e9 },
  { id: 'ahli_agronomi', name: 'Ahli Agronomi', description: 'Menjaga 95% tanaman tetap sehat', icon: '🔬', check: (s) => s.palms >= 100 && s.productivePalms >= 100 },
  { id: 'investor', name: 'Investor Perkebunan', description: 'Saldo kas mencapai Rp 500 juta', icon: '💰', check: (s) => s.cash >= 5e8 },
  { id: 'replanting_pertama', name: 'Replanting Pertama', description: 'Menjalankan peremajaan kebun pertama', icon: '♻️', check: (s) => s.generations >= 2 },
  { id: 'regenerasi', name: 'Regenerasi Perkebunan', description: 'Berhasil memulai generasi ketiga', icon: '🌿', check: (s) => s.generations >= 3 },
];
