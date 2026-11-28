import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Bell, X } from 'lucide-react';
import { Sidebar, Topbar, NAV_ITEMS } from './components/Layout';
import { Wizard } from './components/Wizard';
import { useGame } from './state/gameStore';
import { decideEvent } from './engine/simulation';
import { Modal, moneyShort } from './components/common';
import { ToastHost, type ToastItem } from './components/Toasts';
import { getPreference } from './storage/db';
import type { Milestone } from './types';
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
  const [showMilestones, setShowMilestones] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const seenMilestones = useRef(0);
  const lastGameId = useRef<string | null>(null);

  useEffect(() => {
    const handler = () => setCollapsed((c) => !c);
    window.addEventListener('toggle-sidebar', handler);
    return () => window.removeEventListener('toggle-sidebar', handler);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.toastId !== id));
  }, []);

  const pushToasts = useCallback((items: Milestone[]) => {
    if (!items.length || !getPreference('notifications', true)) return;
    const fresh = items.slice(-4).map((m, i) => ({ ...m, toastId: `${m.id}-${Date.now()}-${i}` }));
    setToasts((prev) => [...prev, ...fresh].slice(-4));
  }, []);

  // Notifikasi muncul hanya untuk penanda BARU, bukan seluruh riwayat saat memuat save.
  useEffect(() => {
    if (!game) {
      lastGameId.current = null;
      seenMilestones.current = 0;
      setToasts([]);
      return;
    }
    const list = game.milestones ?? [];
    if (lastGameId.current !== game.id) {
      lastGameId.current = game.id;
      seenMilestones.current = list.length;
      pushToasts(list.slice(-2));
      return;
    }
    if (list.length < seenMilestones.current) {
      // Save lama/slot lain dimuat: jangan banjiri dengan notifikasi lama.
      seenMilestones.current = list.length;
      return;
    }
    if (list.length > seenMilestones.current) {
      pushToasts(list.slice(seenMilestones.current));
      seenMilestones.current = list.length;
    }
  }, [game?.id, game?.milestones.length, pushToasts]);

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
        <Topbar pageTitle={pageTitle} onSave={() => void saveNow()} onMilestones={() => setShowMilestones(true)} />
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
      {showMilestones && (
        <Modal title="Riwayat penyelesaian tahap" onClose={() => setShowMilestones(false)}>
          <p className="tiny muted">Setiap tahap yang selesai dicatat permanen di penyimpanan lokal dan memunculkan popup notifikasi saat terjadi.</p>
          {(game.milestones ?? []).length === 0 ? <div className="center muted small">Belum ada tahap yang selesai.</div> : (
            <div className="stack" style={{ gap: 0 }}>
              {[...(game.milestones ?? [])].reverse().map((m) => (
                <div key={m.id} className="milestone-row">
                  <span className="ms-icon">{m.icon}</span>
                  <div style={{ flex: 1 }}>
                    <strong className="small">{m.title}</strong>
                    <div className="tiny muted">{m.detail}</div>
                  </div>
                  <span className="ms-date">{m.date}</span>
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}
      <ToastHost items={toasts} onDismiss={dismissToast} />
    </div>
  );
}
