import React, { useState } from 'react';
import {
  Activity, BarChart3, Bell, BookOpen, CalendarDays, CloudSun, Coins, Droplets, FlaskConical,
  HandCoins, LayoutDashboard, Leaf, Map, Menu, Pause, Play, Recycle, Save, Scissors,
  Settings, ShieldAlert, Sprout, Store, Trees, Users, Wallet, X,
} from 'lucide-react';
import { fullDate, compactRupiah } from '../engine/utils';
import type { Speed } from '../state/gameStore';
import { useGame } from '../state/gameStore';

export const NAV_ITEMS: { id: string; label: string; icon: React.ReactNode; group: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} />, group: 'Utama' },
  { id: 'peta', label: 'Peta Kebun', icon: <Map size={16} />, group: 'Utama' },
  { id: 'tanah', label: 'Tanah', icon: <Leaf size={16} />, group: 'Utama' },
  { id: 'varietas', label: 'Varietas', icon: <Trees size={16} />, group: 'Utama' },
  { id: 'pembibitan', label: 'Pembibitan', icon: <Sprout size={16} />, group: 'Budidaya' },
  { id: 'penanaman', label: 'Penanaman', icon: <Trees size={16} />, group: 'Budidaya' },
  { id: 'pemeliharaan', label: 'Pemeliharaan', icon: <Users size={16} />, group: 'Budidaya' },
  { id: 'pemupukan', label: 'Pemupukan', icon: <Droplets size={16} />, group: 'Budidaya' },
  { id: 'hama', label: 'Hama dan Penyakit', icon: <ShieldAlert size={16} />, group: 'Budidaya' },
  { id: 'cuaca', label: 'Cuaca', icon: <CloudSun size={16} />, group: 'Lingkungan' },
  { id: 'panen', label: 'Panen', icon: <Scissors size={16} />, group: 'Usaha' },
  { id: 'penjualan', label: 'Penjualan', icon: <Store size={16} />, group: 'Usaha' },
  { id: 'keuangan', label: 'Keuangan', icon: <Wallet size={16} />, group: 'Usaha' },
  { id: 'pinjaman', label: 'Pinjaman & Modal', icon: <HandCoins size={16} />, group: 'Usaha' },
  { id: 'replanting', label: 'Replanting', icon: <Recycle size={16} />, group: 'Usaha' },
  { id: 'analisis', label: 'Analisis', icon: <BarChart3 size={16} />, group: 'Lanjutan' },
  { id: 'eksperimen', label: 'Eksperimen', icon: <FlaskConical size={16} />, group: 'Lanjutan' },
  { id: 'ensiklopedia', label: 'Ensiklopedia', icon: <BookOpen size={16} />, group: 'Lanjutan' },
  { id: 'pengaturan', label: 'Pengaturan', icon: <Settings size={16} />, group: 'Lanjutan' },
  { id: 'simpan', label: 'Simpan / Backup', icon: <Save size={16} />, group: 'Lanjutan' },
];

export function Sidebar({ active, onChange, collapsed, onToggle }: {
  active: string; onChange: (id: string) => void; collapsed: boolean; onToggle: () => void;
}) {
  const groups = [...new Set(NAV_ITEMS.map((i) => i.group))];
  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        <div className="brand-mark">🌴</div>
        <div className="brand-text"><div className="brand-title">PALM ESTATE</div><div className="brand-sub">Simulator Indonesia</div></div>
      </div>
      <nav style={{ flex: 1, overflowY: 'auto' }}>
        {groups.map((g) => (
          <div className="nav-group" key={g}>
            <div className="nav-label">{g}</div>
            {NAV_ITEMS.filter((i) => i.group === g).map((item) => (
              <button key={item.id} className={`nav-item ${active === item.id ? 'active' : ''}`} onClick={() => onChange(item.id)} title={item.label}>
                <span className="icon">{item.icon}</span><span className="label">{item.label}</span>
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div className="sidebar-footer">
        <button className="nav-item" onClick={onToggle}>{collapsed ? <Menu size={16} /> : <X size={16} />}<span className="label">Perkecil menu</span></button>
      </div>
    </aside>
  );
}

export function Topbar({ pageTitle, onSave, onMilestones }: { pageTitle: string; onSave: () => void; onMilestones: () => void }) {
  const { game, playing, togglePlay, speed, setSpeed, stepDays, skipHarvest, lastSummary } = useGame();
  const [showSkip, setShowSkip] = useState(false);
  const speeds: Speed[] = [1, 2, 5, 10, 30, 100];
  if (!game) return null;
  const pending = game.events.filter((e) => !e.resolved).length;
  return (
    <header className="topbar">
      <button className="btn icon ghost" title="Navigasi" onClick={() => window.dispatchEvent(new CustomEvent('toggle-sidebar'))}><Menu size={18} /></button>
      <div className="title">{pageTitle}</div>
      <div className="spacer" />
      {pending > 0 && <span className="badge red pulse">{pending} keputusan</span>}
      <button className="btn sm" title="Lihat penanda tahap yang selesai" onClick={onMilestones}>
        <Bell size={13} /> Tahap <span className="badge green">{game.milestones?.length ?? 0}</span>
      </button>
      {lastSummary.length > 0 && <span className="tiny muted" style={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={lastSummary.join(' · ')}>{lastSummary[lastSummary.length - 1]}</span>}
      <div className="date-chip"><CalendarDays size={12} style={{ verticalAlign: -2, marginRight: 5 }} />{fullDate(game.date)}</div>
      <div className="cash-chip"><Coins size={12} style={{ verticalAlign: -2, marginRight: 5 }} />{compactRupiah(game.cash)}</div>
      <button className={`btn ${playing ? 'danger' : 'primary'}`} onClick={togglePlay}>{playing ? <Pause size={14} /> : <Play size={14} />}{playing ? 'Pause' : 'Play'}</button>
      <div className="speed-group">
        {speeds.map((s) => <button key={s} className={speed === s ? 'active' : ''} onClick={() => setSpeed(s)}>{s}x</button>)}
      </div>
      <div style={{ position: 'relative' }}>
        <button className="btn" onClick={() => setShowSkip((v) => !v)}>Lewati ▾</button>
        {showSkip && (
          <div className="card tight" style={{ position: 'absolute', right: 0, top: 40, zIndex: 40, width: 170 }}>
            {[['1 hari', 1], ['7 hari', 7], ['1 bulan', 30], ['3 bulan', 90], ['6 bulan', 180], ['1 tahun', 365]].map(([label, days]) => (
              <button key={label as string} className="nav-item" style={{ color: '#334155' }} onClick={() => { stepDays(days as number); setShowSkip(false); }}>{label}</button>
            ))}
            <button className="nav-item" style={{ color: '#15803d' }} onClick={() => { skipHarvest(); setShowSkip(false); }}>Sampai panen berikutnya</button>
          </div>
        )}
      </div>
      <button className="btn icon" title="Simpan sekarang" onClick={onSave}><Save size={16} /></button>
    </header>
  );
}
