import React, { useState } from 'react';
import { FlaskConical, Play, RotateCcw, Sparkles, TestTube2 } from 'lucide-react';
import { MODE_PRESETS } from '../data/defaults';
import { runScenario, SCENARIO_PRESETS, type ScenarioConfig, type ScenarioResult } from '../engine/scenario';
import { rupiah } from '../engine/utils';
import { useGame } from '../state/gameStore';
import { Badge, Card, Field, Note, PageHeader, Progress, Stat } from '../components/common';

export function Eksperimen() {
  const { game } = useGame();
  const [months, setMonths] = useState(120);
  const [results, setResults] = useState<ScenarioResult[]>([]);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  if (!game) return null;

  const run = () => {
    setRunning(true);
    setResults([]);
    setProgress(0);
    const configs: ScenarioConfig[] = SCENARIO_PRESETS.map((p) => ({ ...p, months }));
    // Jalankan bertahap agar UI tidak membeku; setiap skenario memakai engine yang sama.
    let i = 0;
    const next = () => {
      if (i >= configs.length) { setRunning(false); return; }
      const r = runScenario(configs[i], game.profile, { ...game.settings, ...MODE_PRESETS.realistis });
      setResults((prev) => [...prev, r]);
      i++;
      setProgress(i / configs.length * 100);
      window.setTimeout(next, 30);
    };
    window.setTimeout(next, 30);
  };

  return (
    <div className="stack">
      <PageHeader title="Eksperimen & Skenario" description="Jalankan strategi alternatif dalam sandbox terpisah tanpa mengubah permainan utama. Perbandingan memakai engine yang identik." actions={<Badge tone="green">{SCENARIO_PRESETS.length} skenario</Badge>} />
      <Card title={<span><FlaskConical size={15} /> Konfigurasi percobaan</span>} subtitle={`Profil dasar: ${game.profile.name} · ${game.profile.areaHa} ha · ${game.profile.soilTypeId}`}>
        <div className="grid-3">
          <Field label={`Durasi simulasi: ${months} bulan (${(months / 12).toFixed(0)} tahun)`} hint="Maksimum 360 bulan (30 tahun)">
            <input type="range" min="60" max="360" step="12" value={months} onChange={(e) => setMonths(Number(e.target.value))} />
          </Field>
          <Field label="Mode dasar"><select value="realistis" disabled><option value="realistis">Realistis</option></select></Field>
          <div className="card tight" style={{ background: 'var(--slate-50)' }}>
            <div className="tiny muted">Kondisi kebun utama tidak berubah saat eksperimen berjalan.</div>
            <div className="tiny mt-2">Deterministik: seed yang sama menghasilkan hasil yang sama.</div>
          </div>
        </div>
        <div className="row mt-2"><button className="btn primary" disabled={running} onClick={run}><Play size={14} /> {running ? 'Menjalankan…' : 'Jalankan semua skenario'}</button>
          <button className="btn" disabled={running} onClick={() => { setResults([]); setProgress(0); }}><RotateCcw size={14} /> Hapus hasil</button></div>
        {running && <div className="mt-4"><Progress value={progress} /><div className="tiny muted mt-2">{Math.round(progress)}% selesai</div></div>}
      </Card>

      {results.length > 0 && (
        <div className="stack">
          <div className="grid-4">
            {(() => {
              const best = results.reduce((a, b) => b.npv > a.npv ? b : a);
              return <>
                <Stat label="Skenario terbaik (NPV)" value={best.name} foot={rupiah(best.npv)} tone="green" />
                <Stat label="Produksi skenario terbaik" value={`${best.productionTon.toFixed(1)} t`} foot={`${best.generations} generasi`} />
                <Stat label="Rata-rata ROI" value={`${(results.reduce((a, r) => a + r.roi, 0) / results.length * 100).toFixed(1)}%`} foot={`${results.length} skenario`} tone="gold" />
                <Stat label="Kesehatan tertinggi" value={`${Math.max(...results.map((r) => r.healthyPct))}%`} foot="Pada akhir simulasi" />
              </>;
            })()}
          </div>
          <Card title="Hasil perbandingan" subtitle="Semua angka adalah hasil simulasi dengan asumsi yang tercantum">
            <div className="table-wrap"><table className="table-striped"><thead><tr>
              <th>Skenario</th><th>Produksi</th><th>Pendapatan</th><th>Biaya</th><th>Laba</th><th>ROI</th><th>NPV</th><th>IRR</th><th>Sehat</th><th>Gen</th>
            </tr></thead><tbody>
              {results.map((r) => <tr key={r.id}>
                <td className="small"><strong>{r.name}</strong></td>
                <td>{r.productionTon.toFixed(1)} t</td>
                <td>{rupiah(r.revenue)}</td>
                <td>{rupiah(r.cost)}</td>
                <td className={r.profit >= 0 ? '' : 'muted'}>{rupiah(r.profit)}</td>
                <td><Badge tone={r.roi >= 0 ? 'green' : 'red'}>{(r.roi * 100).toFixed(1)}%</Badge></td>
                <td>{rupiah(r.npv)}</td>
                <td>{r.irr ? `${(r.irr * 100).toFixed(1)}%` : '-'}</td>
                <td>{r.healthyPct}%</td>
                <td>{r.generations}</td>
              </tr>)}
            </tbody></table></div>
          </Card>
          <Card title="Penjelasan skenario">
            <div className="grid-2">
              {SCENARIO_PRESETS.map((s) => <div key={s.id} className="article">
                <h3>{s.name}</h3>
                <p>{s.id === 'baseline' ? 'Pemupukan, pengendalian OPT, dan penjualan otomatis sesuai pengaturan.'
                  : s.id === 'no-fertilizer' ? 'Pemupukan otomatis dimatikan; status hara turun ke 45% sehingga produksi menurun.'
                    : s.id === 'fixed-price' ? 'Harga TBS tetap; cocok untuk mempelajari dampak biaya tanpa volatilitas harga.'
                      : s.id === 'dynamic-price' ? 'Harga mengikuti musim, inflasi, dan kejadian pasar.'
                        : s.id === 'low-risk' ? 'Mortality, hama, dan frekuensi kejadian diturunkan menyerupai mode Pemula.'
                          : s.id === 'replant-20' ? 'Peremajaan dilakukan saat tanaman berumur 20 tahun.'
                            : 'Peremajaan dilakukan saat tanaman berumur 25 tahun.'}</p>
              </div>)}
            </div>
          </Card>
        </div>
      )}

      {results.length === 0 && !running && (
        <div className="grid-3">
          {SCENARIO_PRESETS.map((s) => <Card key={s.id} title={<span><TestTube2 size={15} /> {s.name}</span>} subtitle={`${s.months} bulan`}>
            <div className="tiny muted">{Object.keys(s.settings).length ? `Modifikasi: ${Object.keys(s.settings).join(', ')}` : 'Sesuai pengaturan saat ini'}</div>
          </Card>)}
        </div>
      )}
      <Note tone="info"><Sparkles size={13} /> Eksperimen berguna untuk mempelajari sensitivitas hasil terhadap pupuk, harga, risiko, dan waktu replanting. Hasilnya tidak dipindahkan ke permainan utama.</Note>
    </div>
  );
}
