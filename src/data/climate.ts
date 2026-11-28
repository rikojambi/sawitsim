import type { ClimateRegion } from '../types';

/**
 * Profil iklim simulasi. Ini BUKAN data cuaca historis; angka di bawah adalah
 * asumsi simulasi yang dapat diubah pengguna melalui menu Pengaturan.
 */
export const CLIMATE_REGIONS: ClimateRegion[] = [
  { id: 'jambi', name: 'Jambi', rainfallMm: 2300, dryMonths: 2, tempC: 27.2, humidity: 82, elevationM: 60, floodRisk: 0.35, droughtRisk: 0.2, note: 'Curah hujan merata dengan musim kemarau pendek.' },
  { id: 'sumut', name: 'Sumatera Utara', rainfallMm: 2100, dryMonths: 3, tempC: 26.4, humidity: 80, elevationM: 180, floodRisk: 0.25, droughtRisk: 0.28, note: 'Variasi tinggi antara dataran rendah dan dataran tinggi.' },
  { id: 'riau', name: 'Riau', rainfallMm: 2500, dryMonths: 1, tempC: 27.5, humidity: 84, elevationM: 40, floodRisk: 0.45, droughtRisk: 0.15, note: 'Basah sepanjang tahun, risiko genangan pada lahan rendah.' },
  { id: 'sumsel', name: 'Sumatera Selatan', rainfallMm: 2200, dryMonths: 3, tempC: 27.8, humidity: 81, elevationM: 50, floodRisk: 0.4, droughtRisk: 0.25, note: 'Musim kemarau lebih terasa di bagian selatan.' },
  { id: 'kalbar', name: 'Kalimantan Barat', rainfallMm: 2700, dryMonths: 2, tempC: 27.3, humidity: 85, elevationM: 35, floodRisk: 0.5, droughtRisk: 0.12, note: 'Curah hujan tinggi dengan risiko banjir pada lahan aluvial.' },
  { id: 'kalteng', name: 'Kalimantan Tengah', rainfallMm: 2600, dryMonths: 2, tempC: 27.1, humidity: 86, elevationM: 30, floodRisk: 0.55, droughtRisk: 0.12, note: 'Banyak lahan gambut; tata air menjadi perhatian utama.' },
  { id: 'kaltim', name: 'Kalimantan Timur', rainfallMm: 2200, dryMonths: 3, tempC: 27.0, humidity: 80, elevationM: 70, floodRisk: 0.3, droughtRisk: 0.22, note: 'Kombinasi lahan mineral dan lahan berbukit.' },
  { id: 'lainnya', name: 'Wilayah Indonesia lainnya', rainfallMm: 2300, dryMonths: 3, tempC: 27.0, humidity: 80, elevationM: 100, floodRisk: 0.3, droughtRisk: 0.25, note: 'Profil umum; sesuaikan melalui pengaturan simulasi.' },
];

export const climateById = (id: string) => CLIMATE_REGIONS.find((c) => c.id === id) ?? CLIMATE_REGIONS[0];

export const PROVINCES = [
  'Jambi', 'Sumatera Utara', 'Riau', 'Sumatera Selatan',
  'Kalimantan Barat', 'Kalimantan Tengah', 'Kalimantan Timur', 'Lainnya',
];

export const LAND_STATUSES = ['Hak Milik (SHM)', 'Hak Guna Usaha (HGU)', 'Hak Pakai', 'Sewa / bagi hasil', 'Status belum jelas'];

export const AREA_OPTIONS = [0.25, 0.5, 1, 2, 3, 5, 7.5, 10, 15, 20];
