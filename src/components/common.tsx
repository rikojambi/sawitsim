import React from 'react';
import { X } from 'lucide-react';
import { compactRupiah, rupiah } from '../engine/utils';

export function Card({ title, subtitle, actions, children, className = '' }: {
  title?: React.ReactNode; subtitle?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode; className?: string;
}) {
  return (
    <div className={`card ${className}`}>
      {(title || actions) && (
        <div className="card-header">
          <div><div className="card-title">{title}</div>{subtitle && <div className="card-sub">{subtitle}</div>}</div>
          {actions}
        </div>
      )}
      {children}
    </div>
  );
}

export function Stat({ label, value, foot, tone = '' }: { label: string; value: React.ReactNode; foot?: React.ReactNode; tone?: '' | 'green' | 'gold' | 'red' }) {
  return (
    <div className={`stat-card ${tone}`}>
      <div className="label">{label}</div>
      <div className="value">{value}</div>
      {foot && <div className="foot">{foot}</div>}
    </div>
  );
}

export function Badge({ children, tone = 'gray' }: { children: React.ReactNode; tone?: 'gray' | 'green' | 'gold' | 'red' | 'blue' }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return <div className="field"><label>{label}</label>{children}{hint && <div className="hint">{hint}</div>}</div>;
}

export function Modal({ title, onClose, children, small = false }: { title: string; onClose: () => void; children: React.ReactNode; small?: boolean }) {
  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`modal ${small ? 'small' : ''}`}>
        <div className="modal-header"><strong>{title}</strong><button className="btn icon ghost" onClick={onClose} aria-label="Tutup"><X size={16} /></button></div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function Progress({ value }: { value: number }) {
  return <div className="progress"><div style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>;
}

export function Empty({ text }: { text: string }) {
  return <div className="center muted" style={{ padding: 24, fontSize: 12 }}>{text}</div>;
}

export function Note({ children, tone = '', className = '' }: { children: React.ReactNode; tone?: '' | 'warn' | 'danger' | 'info' | 'good'; className?: string }) {
  return <div className={`note ${tone} ${className}`}>{children}</div>;
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string }[]; value: T; onChange: (v: any) => void }) {
  return (
    <div className="tabs">
      {tabs.map((t) => <button key={t.id} className={value === t.id ? 'active' : ''} onClick={() => onChange(t.id)}>{t.label}</button>)}
    </div>
  );
}

export function money(v: number) { return rupiah(Math.round(v)); }
export function moneyShort(v: number) { return compactRupiah(v); }
export function pct(v: number, d = 1) { return `${(v * 100).toFixed(d)}%`; }

export function DataTable({ columns, rows, empty = 'Belum ada data.' }: {
  columns: { key: string; label: string; render?: (row: any) => React.ReactNode }[];
  rows: any[]; empty?: string;
}) {
  if (!rows.length) return <Empty text={empty} />;
  return (
    <div className="table-wrap">
      <table className="table-striped">
        <thead><tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={row.id ?? i}>
              {columns.map((c) => <td key={c.key}>{c.render ? c.render(row) : row[c.key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="row mb-4" style={{ justifyContent: 'space-between' }}>
      <div><h2 className="section-title">{title}</h2>{description && <div className="section-desc" style={{ margin: 0 }}>{description}</div>}</div>
      {actions && <div className="row">{actions}</div>}
    </div>
  );
}
