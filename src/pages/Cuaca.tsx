import React from 'react';
import { CloudRain, Droplets, Sun, Thermometer, Wind } from 'lucide-react';
import { climateById, CLIMATE_REGIONS } from '../data/climate';
import { waterFactor } from '../engine/weather';
import { useGame } from '../state/gameStore';
import { Chart } from '../components/Charts';
import { Badge, Card, Note, PageHeader, Progress, Stat } from '../components/common';

export function Cuaca() {
  const { game } = useGame();
  if (!game) return null;
  const climate = climateById(game.profile.climateRegionId);
  const current = game.weather[game.weather.length - 1];
  const data = game.weather.slice(-24).map((w) => ({
    label: w.date.slice(2, 7), hujan: w.rainfallMm, hari: w.rainyDays, suhu: w.tempC, kelembapan: w.humidity,
  }));
  const avgRain = game.weather.length ? game.weather.reduce((a, w) => a + w.rainfallMm, 0) / game.weather.length : climate.rainfallMm / 12;
  const droughts = game.weather.filter((w) => w.drought).length;
  const floods = game.weather.filter((w) => w.flood).length;
  const wf = current ? waterFactor(current, climate, 0.75) : 0.75;

  return (
    <div className="stack">
      <PageHeader title="Cuaca & Iklim" description="Cuaca bulanan dibangkitkan secara deterministik dari profil iklim. Kekeringan dan banjir memengaruhi produksi nyata." actions={<Badge tone="green">{climate.name}</Badge>} />
      <div className="grid-4">
        <Stat label="Curah hujan bulan ini" value={`${current?.rainfallMm.toLocaleString('id-ID') ?? '-'} mm`} foot={`Rata-rata simulasi ${avgRain.toFixed(0)} mm`} tone="green" />
        <Stat label="Hari hujan" value={current?.rainyDays ?? '-'} foot="Hari per bulan" />
        <Stat label="Suhu rata-rata" value={`${current?.tempC.toFixed(1) ?? climate.tempC} °C`} foot={`Kelembapan ${current?.humidity ?? climate.humidity}%`} />
        <Stat label="Faktor air" value={`${Math.round(wf * 100)}%`} foot="Ketersediaan air tanah" tone={wf < 0.5 ? 'red' : 'gold'} />
      </div>

      <div className="grid-2">
        <Card title={<span><CloudRain size={15} /> Curah hujan 24 bulan terakhir</span>} subtitle="Data simulasi, bukan data historis aktual">
          {data.length ? <Chart title="" data={data} keys={[{ key: 'hujan', name: 'Curah hujan (mm)' }]} kind="bar" height={230} /> : <Note>Belum ada data cuaca. Waktu simulasi belum berjalan satu bulan pun.</Note>}
        </Card>
        <Card title={<span><Droplets size={15} /> Profil iklim simulasi</span>} subtitle="Delapan wilayah iklim perkebunan Indonesia">
          <div className="grid-2 tiny">
            <div className="row"><span>Curah hujan tahunan</span><strong style={{ marginLeft: 'auto' }}>{climate.rainfallMm} mm</strong></div>
            <div className="row"><span>Bulan kering</span><strong style={{ marginLeft: 'auto' }}>{climate.dryMonths}</strong></div>
            <div className="row"><span>Suhu rata-rata</span><strong style={{ marginLeft: 'auto' }}>{climate.tempC} °C</strong></div>
            <div className="row"><span>Kelembapan</span><strong style={{ marginLeft: 'auto' }}>{climate.humidity}%</strong></div>
            <div className="row"><span>Ketinggian</span><strong style={{ marginLeft: 'auto' }}>{climate.elevationM} m</strong></div>
            <div className="row"><span>Risiko banjir</span><strong style={{ marginLeft: 'auto' }}>{Math.round(climate.floodRisk * 100)}%</strong></div>
            <div className="row"><span>Risiko kekeringan</span><strong style={{ marginLeft: 'auto' }}>{Math.round(climate.droughtRisk * 100)}%</strong></div>
            <div className="row"><span>Bulan kekeringan</span><strong style={{ marginLeft: 'auto' }}>{droughts}</strong></div>
            <div className="row"><span>Bulan banjir</span><strong style={{ marginLeft: 'auto' }}>{floods}</strong></div>
          </div>
          <Note tone="info" className="mt-4">{climate.note}</Note>
        </Card>
      </div>

      <Card title="Wilayah iklim yang tersedia">
        <div className="choice-grid">
          {CLIMATE_REGIONS.map((c) => (
            <div key={c.id} className="card tight" style={{ borderColor: c.id === climate.id ? 'var(--green-700)' : undefined }}>
              <div className="card-title" style={{ fontSize: 12 }}>{c.name}</div>
              <div className="tiny muted">{c.rainfallMm} mm/th · {c.dryMonths} bulan kering · {c.elevationM} m dpl</div>
              {c.id === climate.id && <Badge tone="green" >Digunakan</Badge>}
            </div>
          ))}
        </div>
      </Card>

      {current && <Card title="Catatan bulan berjalan">
        <div className="grid-3">
          <div className="row tiny"><Sun size={14} /> <span>Hari hujan: <strong>{current.rainyDays}</strong></span></div>
          <div className="row tiny"><Wind size={14} /> <span>Kelembapan: <strong>{current.humidity}%</strong></span></div>
          <div className="row tiny"><Thermometer size={14} /> <span>Suhu: <strong>{current.tempC} °C</strong></span></div>
        </div>
        <div className="row mt-4 tiny"><span>Ketersediaan air untuk tanaman</span><div style={{ flex: 1, maxWidth: 300 }}><Progress value={wf * 100} /></div><strong>{Math.round(wf * 100)}%</strong></div>
        {current.drought && <Note tone="danger">Bulan ini mengalami kekeringan. Cekaman air menaikkan stres dan menurunkan produksi.</Note>}
        {current.flood && <Note tone="warn">Bulan ini mengalami banjir/genangan. Akses panen dan risiko penyakit pangkal batang meningkat.</Note>}
      </Card>}
      <div className="row tiny muted"><CloudRain size={12} /> Faktor curah hujan dapat disesuaikan pada menu Pengaturan. Nilai di atas adalah hasil simulasi yang deterministik untuk tanggal dan seed yang sama.</div>
    </div>
  );
}
