import React, { useEffect, useState } from 'react';
import { AlertTriangle, Bell, X } from 'lucide-react';
import { Sidebar, Topbar, NAV_ITEMS } from './components/Layout';
import { Wizard } from './components/Wizard';
import { useGame } from './state/gameStore';
import { decideEvent } from './engine/simulation';
import { moneyShort } from './components/common';
import { Dashboard } from './pages/Dashboard';
import { Peta } from './pages/Peta';
import { Tanah } from './pages/Tanah';
import { Varietas } from './pages/Varietas';
import { Pembibitan } from './pages/Pembibitan';
import { Penanaman } from './pages/Penanaman';
import { Pemeliharaan } from './pages/Pemeliharaan';
import { Pemupukan } from './pages/Pemupukan';
import { Hama } from './pages/Hama';
import { Cuaca } from './pages/Cuaca';
import { Panen } from './pages/Panen';
import { Penjualan } from './pages/Penjualan';
import { Keuangan } from './pages/Keuangan';
import { Pinjaman } from './pages/Pinjaman';
import { Replanting } from './pages/Replanting';
import { Analisis } from './pages/Analisis';
import { Eksperimen } from './pages/Eksperimen';
import { Ensiklopedia } from './pages/Ensiklopedia';
import { Pengaturan } from './pages/Pengaturan';
import { Simpan } from './pages/Simpan';

const PAGES: Record<string, React.ComponentType<{ go?: (id: string) => void }>> = {
  dashboard: Dashboard, peta: Peta, tanah: Tanah, varietas: Varietas,
  pembibitan: Pembibitan, penanaman: Penanaman, pemeliharaan: Pemeliharaan,
  pemupukan: Pemupukan, hama: Hama, cuaca: Cuaca, panen: Panen,
  penjualan: Penjualan, keuangan: Keuangan, pinjaman: Pinjaman,
  replanting: Replanting, analisis: Analisis, eksperimen: Eksperimen,
  ensiklopedia: Ensiklopedia, pengaturan: Pengaturan, simpan: Simpan,
};

export default function App() {
  const { game, loading, newGame, apply, saveNow } = useGame();
  const [active, setActive] = useState('dashboard');
  const [collapsed, setCollapsed] = useState(true);
  const [showEvent, setShowEvent] = useState(false);

  useEffect(() => {
    const handler = () => setCollapsed((c) => !c);
    window.addEventListener('toggle-sidebar', handler);
    return () => window.removeEventListener('toggle-sidebar', handler);
  }, []);

  if (loading) {
    return <div className="wizard-wrap"><div className="card center"><div className="pulse" style={{ fontSize: 32 }}>🌴</div><div className="tiny muted mt-2">Memuat kebun dari penyimpanan lokal…</div></div></div>;
  }

  if (!game) return <Wizard onCreate={(p) => newGame(p)} />;

  const Page = PAGES[active] ?? Dashboard;
  const pageTitle = NAV_ITEMS.find((i) => i.id === active)?.label ?? 'Dashboard';
  const pending = game.events.filter((e) => !e.resolved);

  return (
    <div className="app-shell">
      <Sidebar active={active} onChange={setActive} collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      <div className="main-area">
        <Topbar pageTitle={pageTitle} onSave={() => void saveNow()} />
        <main className="page-content">
          {pending.length > 0 && !showEvent && (
            <div className="card tight mb-4" style={{ borderColor: '#fde68a', background: '#fffbeb' }}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <div className="row tiny"><AlertTriangle size={15} color="#d97706" /><strong>{pending.length} keputusan menunggu:</strong> {pending[0].title}</div>
                <button className="btn sm" onClick={() => setShowEvent(true)}><Bell size={13} /> Lihat & tanggapi</button>
              </div>
            </div>
          )}
          <Page go={setActive} />
        </main>
      </div>
      {showEvent && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowEvent(false); }}>
          <div className="modal">
            <div className="modal-header"><strong>Keputusan Perkebunan</strong><button className="btn icon ghost" onClick={() => setShowEvent(false)}><X size={16} /></button></div>
            <div className="modal-body stack">
              {pending.length === 0 && <div className="center muted small">Semua keputusan sudah dijawab.</div>}
              {pending.map((ev) => (
                <div key={ev.id} className="card tight" style={{ borderColor: '#fde68a', background: '#fffbeb' }}>
                  <div className="row" style={{ justifyContent: 'space-between' }}><strong className="small">{ev.title}</strong><span className="badge gold">Risiko {(ev.risk * 100).toFixed(0)}%</span></div>
                  <p className="tiny muted">{ev.description}</p>
                  <div className="row">
                    {ev.options.map((o) => <button key={o.id} className="btn sm" title={o.effect}
                      onClick={() => apply((g) => decideEvent(g, ev.id, o.id))}>
                      {o.label}{o.cost > 0 ? ` · ${moneyShort(o.cost)}` : ''}
                    </button>)}
                  </div>
                  <div className="tiny muted mt-2">{ev.date}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
