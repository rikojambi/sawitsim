import React, { useState } from 'react';
import { BookOpen, Bug, CircleHelp, Leaf, Sprout, TreeDeciduous } from 'lucide-react';
import { ACHIEVEMENTS } from '../data/achievements';
import { CLIMATE_REGIONS } from '../data/climate';
import { SOIL_TYPES } from '../data/soils';
import { SOURCES } from '../data/sources';
import { VARIETIES, verifiedCount } from '../data/varieties';
import { stageLabel } from '../engine/growth';
import { useGame } from '../state/gameStore';
import { Badge, Card, Note, PageHeader, Tabs } from '../components/common';

const STAGES = [
  { id: 'kecambah', desc: 'Kecambah hasil seleksi benih siap ditanam pada media pre-nursery.' },
  { id: 'bibit', desc: 'Bibit muda di pre-nursery dan main nursery sebelum dipindahkan ke lapang.' },
  { id: 'tbm', desc: 'Tanaman Belum Menghasilkan (0–30 bulan). Fokus pada pertumbuhan vegetatif dan pembentukan kanopi.' },
  { id: 'tm_awal', desc: 'Tanaman Menghasilkan awal (mulai panen pertama hingga 30 bulan setelahnya). Produksi masih meningkat.' },
  { id: 'tm_produktif', desc: 'Tanaman produktif puncak (hingga umur 12 tahun). Produksi stabil dengan pengelolaan baik.' },
  { id: 'tm_matang', desc: 'Tanaman matang (12–18 tahun). Produksi mulai menurun perlahan.' },
  { id: 'tm_tua', desc: 'Tanaman tua (18–25 tahun). Penurunan produksi lebih jelas; evaluasi replanting diperlukan.' },
  { id: 'replanting', desc: 'Tanaman siap diremajakan (>25 tahun). Nilai ekonomi generasi baru perlu dibandingkan.' },
];

const ARTICLES = [
  { title: 'Apa itu TBS?', body: 'Tandan Buah Segar (TBS) adalah hasil panen kebun sawit yang dikirim ke pabrik untuk diolah menjadi CPO dan kernel. Harga dipengaruhi rendemen (OER), kualitas buah, dan jarak ke pabrik.' },
  { title: 'Mengapa jarak tanam 9 × 9 m?', body: 'Pola segitiga dengan jarak 9 m menghasilkan sekitar 143 pohon/hektare secara teoritis. Pada lahan nyata, populasi dikurangi jalan, parit, bangunan, dan area konservasi.' },
  { title: 'Apa beda DxP, DP, dan klon?', body: 'DxP adalah benih hasil persilangan dua parent seleksi. DP berasal dari keturunan DxP yang dipilih. Klon diperbanyak vegetatif dari satu tanaman unggul. Sumber genetik (misalnya provenan) bukan varietas benih siap tanam.' },
  { title: 'Mengapa lahan gambut perlu hati-hati?', body: 'Gambut memiliki kandungan air tinggi, rentan kekeringan dan kebakaran, serta memerlukan tata air yang presisi. Penanaman pada gambut dalam dilarang atau dibatasi oleh regulasi; sistem memberi peringatan keras.' },
  { title: 'Apa itu Ganoderma?', body: 'Penyakit pangkal batang yang disebabkan jamur Ganoderma boninense. Gejalanya adalah jamur merah di pangkal batang dan daun menguning. Pengendalian terbaik adalah drainase, sanitasi, dan penggantian tanaman sakit.' },
  { title: 'Bagaimana cara kerja waktu simulasi?', body: 'Satu klik Play memajukan hari. Setiap kali tanggal melewati awal bulan, seluruh sistem diperbarui sekali: cuaca, tanaman, hama, pupuk, panen, penjualan, bunga pinjaman, dan kejadian. Percepatan 100× tidak melewati bulan mana pun.' },
  { title: 'Apakah harga di aplikasi harga pasar?', body: 'Tidak. Seluruh harga, biaya, dan kurva produksi adalah asumsi simulasi yang diberi label jelas. Data varietas yang bersumber dari eBenih, PPKS, dan Ditjenbun dipisahkan dari data simulasi.' },
  { title: 'Bagaimana cara menyimpan progres?', body: 'Progres disimpan otomatis ke IndexedDB. Menu Simpan / Backup menyediakan slot manual, ekspor JSON, dan pemulihan. Preferensi disimpan di localStorage.' },
];

export function Ensiklopedia() {
  const { game } = useGame();
  const [tab, setTab] = useState<'panduan' | 'istilah' | 'pencapaian' | 'referensi'>('panduan');
  if (!game) return null;
  return (
    <div className="stack">
      <PageHeader title="Ensiklopedia" description="Panduan bermain, daftar istilah, tahap pertumbuhan, pencapaian, dan referensi data." />
      <Tabs tabs={[{ id: 'panduan', label: 'Panduan' }, { id: 'istilah', label: 'Istilah & tahap' }, { id: 'pencapaian', label: 'Pencapaian' }, { id: 'referensi', label: 'Referensi' }]} value={tab} onChange={setTab} />

      {tab === 'panduan' && (
        <div className="stack">
          <Card title={<span><CircleHelp size={15} /> Cara memainkan simulasi</span>}>
            <div className="grid-2">
              <div className="stack" style={{ gap: 8 }}>
                {[
                  ['1', 'Buat kebun melalui wizard 5 langkah: identitas, lahan & iklim, jenis tanah, varietas, konfirmasi.'],
                  ['2', 'Buka menu Tanah, baca peringatan kesesuaian, lalu laksanakan persiapan lahan.'],
                  ['3', 'Buka Pembibitan dan jalankan keenam aksi pembibitan secara berurutan.'],
                  ['4', 'Buka Penanaman dan tanam populasi target. Setiap pohon mendapat ID unik.'],
                  ['5', 'Tekan Play untuk menjalankan waktu. Atur kecepatan 1×–100× atau lewati bulan/tahun.'],
                  ['6', 'Pantau pemupukan, hama, cuaca, panen, penjualan, dan keuangan. Jawab keputusan yang muncul.'],
                  ['7', 'Evaluasi replanting setelah tanaman tua dan bandingkan generasi.'],
                  ['8', 'Simpan progres, ekspor laporan Excel/PDF, atau jalankan eksperimen skenario.'],
                ].map(([n, text]) => <div key={n} className="row tiny" style={{ alignItems: 'flex-start' }}><Badge tone="green">{n}</Badge><span>{text}</span></div>)}
              </div>
              <div className="stack" style={{ gap: 8 }}>
                <Note tone="info">Waktu hanya berjalan saat tombol Play ditekan. Gunakan menu “Lewati” untuk melompat 1 hari hingga 1 tahun, atau “Sampai panen berikutnya”.</Note>
                <Note tone="warn">Percepatan tetap memproses setiap bulan satu per satu. Tidak ada transaksi yang terlewat atau dihitung dua kali.</Note>
                <Note>Data tanah dan varietas bersifat informatif. Asumsi simulasi dapat diubah sepenuhnya melalui menu Pengaturan.</Note>
              </div>
            </div>
          </Card>
          <div className="grid-2">{ARTICLES.map((a) => <Card key={a.title} title={a.title}><p className="small" style={{ lineHeight: 1.7, margin: 0 }}>{a.body}</p></Card>)}</div>
        </div>
      )}

      {tab === 'istilah' && (
        <div className="stack">
          <Card title={<span><TreeDeciduous size={15} /> Enam tahap pertumbuhan</span>} subtitle="Kurva produksi dan tinggi berbeda menurut varietas">
            {STAGES.map((s) => <div key={s.id} className="row tiny" style={{ alignItems: 'flex-start', borderBottom: '1px solid var(--slate-100)', padding: '8px 0' }}>
              <Badge tone="green" >{stageLabel[s.id as keyof typeof stageLabel] ?? s.id}</Badge><span>{s.desc}</span>
            </div>)}
          </Card>
          <div className="grid-3">
            <Card title={<span><Leaf size={15} /> Jenis tanah</span>}>{SOIL_TYPES.map((s) => <div key={s.id} className="tiny" style={{ padding: '5px 0' }}><span className="swatch" style={{ background: s.color }} /> <strong>{s.name}</strong> – {s.texture}</div>)}</Card>
            <Card title={<span><Sprout size={15} /> Varietas</span>}>
              <div className="tiny muted mb-2">{verifiedCount()} dari {VARIETIES.length} entri memiliki SK terverifikasi.</div>
              <div style={{ maxHeight: 260, overflowY: 'auto' }}>{VARIETIES.slice(0, 30).map((v) => <div key={v.id} className="tiny" style={{ padding: '4px 0' }}><strong>{v.name}</strong> <span className="muted">· {v.owner}</span></div>)}</div>
            </Card>
            <Card title={<span><Bug size={15} /> Wilayah iklim</span>}>{CLIMATE_REGIONS.map((c) => <div key={c.id} className="tiny" style={{ padding: '5px 0' }}><strong>{c.name}</strong> – {c.rainfallMm} mm/th, {c.dryMonths} bln kering</div>)}</Card>
          </div>
        </div>
      )}

      {tab === 'pencapaian' && (
        <Card title={<span>{game.achievements.length}/{ACHIEVEMENTS.length} pencapaian terbuka</span>} subtitle="Berbasis hasil nyata di dalam simulasi, bukan lama waktu bermain">
          <div className="grid-3">
            {ACHIEVEMENTS.map((a) => {
              const got = game.achievements.find((x) => x.id === a.id);
              return <div key={a.id} className={`achievement ${got ? '' : 'locked'}`}>
                <span className="emoji">{a.icon}</span><span><strong className="small">{a.name}</strong><div className="tiny muted">{a.description}</div><div className="tiny" style={{ color: got ? '#15803d' : undefined }}>{got ? `Terbuka ${got.unlockedOn}` : 'Belum terbuka'}</div></span>
              </div>;
            })}
          </div>
        </Card>
      )}

      {tab === 'referensi' && (
        <Card title={<span><BookOpen size={15} /> Daftar sumber data</span>} subtitle="Nama, URL, tanggal akses, dan cakupan parameter">
          <div className="table-wrap"><table><thead><tr><th>Sumber</th><th>Status</th><th>Diakses</th><th>Mendukung</th><th>URL</th></tr></thead><tbody>
            {SOURCES.map((s) => <tr key={s.id}><td className="small">{s.name}</td><td><Badge tone={s.status === 'resmi' ? 'green' : 'gold'}>{s.status}</Badge></td><td className="tiny">{s.accessedAt}</td><td className="tiny">{s.supports.join(', ')}</td><td className="tiny">{s.url ? <a href={s.url} target="_blank" rel="noreferrer">Buka</a> : 'Asumsi simulasi'}</td></tr>)}
          </tbody></table></div>
          <Note tone="warn" className="mt-4">Seluruh data yang tidak memiliki sumber resmi ditandai sebagai asumsi simulasi. Tidak ada nama varietas, nomor SK, atau angka produksi yang direkayasa.</Note>
        </Card>
      )}
    </div>
  );
}
