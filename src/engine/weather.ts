import type { ClimateRegion, WeatherRecord } from '../types';
import { addMonths, clamp, hashSeed, mulberry32, round } from './utils';

/**
 * Cuaca bulanan simulasi. Profil iklim adalah asumsi simulasi, bukan data historis.
 * Variasi antarbulan dihasilkan dari seed deterministik agar restore tidak mengubah hasil.
 */
export function generateWeather(
  climate: ClimateRegion,
  seed: number,
  monthIndex: number,
  startDate: string,
  rainfallFactor = 1,
  previousRainfall?: number,
): WeatherRecord {
  const rnd = mulberry32(hashSeed(seed, monthIndex + 7919));
  const date = addMonths(startDate, monthIndex);
  const monthOfYear = Number(date.slice(5, 7)) - 1;
  // Pola tahunan: puncak hujan sekitar Nov–Jan, kering around Jun–Agustus
  const seasonal = 1 + 0.32 * Math.cos(((monthOfYear - 0.5) / 12) * Math.PI * 2);
  const variability = 0.78 + rnd() * 0.46;
  const persistence = previousRainfall ? 0.25 * (previousRainfall / Math.max(1, climate.rainfallMm / 12)) : 0;
  const monthlyMm = Math.max(5, (climate.rainfallMm / 12) * seasonal * variability * rainfallFactor * (0.85 + persistence * 0.3));
  const temp = round(climate.tempC + (rnd() - 0.5) * 2.4 + (monthOfYear >= 3 && monthOfYear <= 8 ? -0.6 : 0.4), 1);
  const humidity = Math.round(clamp(climate.humidity + (rnd() - 0.5) * 10 - (monthOfYear >= 5 && monthOfYear <= 8 ? 8 : 0), 45, 98));
  const rainyDays = Math.round(clamp(monthlyMm / 85 + (rnd() - 0.5) * 3, 0, 28));
  const drought = monthlyMm < (climate.rainfallMm / 12) * 0.5 || (monthlyMm < 90 && (previousRainfall ?? 999) < 100);
  const flood = monthlyMm > (climate.rainfallMm / 12) * 1.75 || (previousRainfall ?? 0) > (climate.rainfallMm / 12) * 1.9;
  return {
    monthIndex, date, rainfallMm: round(monthlyMm, 1), rainyDays, tempC: temp, humidity,
    drought: drought || (climate.dryMonths > 0 && monthOfYear >= 5 && monthOfYear <= 6 && rnd() < 0.4),
    flood: flood && climate.floodRisk > 0.2,
  };
}

export function waterFactor(w: WeatherRecord, climate: ClimateRegion, drainageQuality = 0.7): number {
  const ideal = climate.rainfallMm / 12;
  let f = clamp(1 - Math.abs(w.rainfallMm - ideal) / (ideal * 2.2), 0.4, 1.05);
  if (w.drought) f *= 0.72;
  if (w.flood) f *= clamp(0.55 + drainageQuality * 0.4, 0.5, 0.95);
  return clamp(f, 0.25, 1.05);
}

export const seasonLabel = (monthOfYear: number) => {
  if ([11, 0, 1].includes(monthOfYear)) return 'Musim hujan';
  if ([2, 3, 4].includes(monthOfYear)) return 'Peralihan';
  if ([5, 6, 7, 8].includes(monthOfYear)) return 'Musim kemarau';
  return 'Peralihan';
};
