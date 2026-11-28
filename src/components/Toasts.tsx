import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import type { Milestone, MilestoneKind } from '../types';

export interface ToastItem extends Milestone {
  toastId: string;
}

const TONE: Record<MilestoneKind, string> = {
  fase: 'good',
  pembibitan: 'good',
  tanaman: 'good',
  panen: '',
  pencapaian: 'event',
  generasi: 'warn',
  keuangan: '',
};

function Toast({ item, onDismiss }: { item: ToastItem; onDismiss: (id: string) => void }) {
  useEffect(() => {
    const t = window.setTimeout(() => onDismiss(item.toastId), item.kind === 'pencapaian' ? 7000 : 5500);
    return () => window.clearTimeout(t);
  }, [item.toastId, item.kind, onDismiss]);

  return (
    <div className={`toast ${TONE[item.kind]}`} role="status" aria-live="polite">
      <div className="row" style={{ justifyContent: 'space-between', gap: 12 }}>
        <strong className="toast-title"><span style={{ marginRight: 6 }}>{item.icon}</span>{item.title}</strong>
        <button className="btn icon ghost toast-close" aria-label="Tutup notifikasi" onClick={() => onDismiss(item.toastId)}><X size={12} /></button>
      </div>
      <div className="toast-detail">{item.detail}</div>
      <div className="toast-date">{item.date}</div>
    </div>
  );
}

/** Popup penyelesaian tahap. Toast baru otomatis menggantikan yang terlama. */
export function ToastHost({ items, onDismiss }: { items: ToastItem[]; onDismiss: (id: string) => void }) {
  if (!items.length) return null;
  return (
    <div className="toast-stack">
      {items.map((item) => <Toast key={item.toastId} item={item} onDismiss={onDismiss} />)}
    </div>
  );
}
