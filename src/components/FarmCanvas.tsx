import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';
import type { GameState, Palm } from '../types';
import { soilById } from '../data/soils';
import { varietyById } from '../data/varieties';
import { diffMonths } from '../engine/utils';

type MapMode = 'normal' | 'health' | 'soil' | 'productivity';
type ViewMode = 'estate' | 'block' | 'nursery' | 'facilities';

interface PositionedPalm { palm: Palm; x: number; y: number }

function layout(game: GameState, view: ViewMode, blockId?: string) {
  const blocks = view === 'block' && blockId ? game.blocks.filter((b) => b.id === blockId) : game.blocks;
  const cols = Math.max(1, Math.ceil(Math.sqrt(blocks.length)));
  const rows = Math.max(1, Math.ceil(blocks.length / cols));
  const result: PositionedPalm[] = [];
  const blockRects: { id: string; x: number; y: number; w: number; h: number; number: number }[] = [];
  const margin = 26;
  const bw = (100 - margin * 2) / cols;
  const bh = (100 - margin * 2) / rows;
  blocks.forEach((b, i) => {
    const bx = margin + (i % cols) * bw;
    const by = margin + Math.floor(i / cols) * bh;
    blockRects.push({ id: b.id, x: bx, y: by, w: bw, h: bh, number: b.number });
    const palms = game.palms.filter((p) => p.blockId === b.id);
    const pc = Math.max(1, Math.ceil(Math.sqrt(palms.length)));
    const pr = Math.max(1, Math.ceil(palms.length / pc));
    palms.forEach((p, j) => {
      const cx = bx + 2 + ((j % pc) + 0.5) * ((bw - 4) / pc);
      const cy = by + 2 + (Math.floor(j / pc) + 0.5) * ((bh - 4) / pr);
      result.push({ palm: p, x: cx, y: cy });
    });
  });
  return { palms: result, blockRects };
}

function palmColor(p: Palm, mode: MapMode, game: GameState): string {
  if (mode === 'health') return p.health === 'sehat' ? '#16a34a' : p.health === 'perlu_perhatian' ? '#eab308' : p.health === 'sakit' ? '#dc2626' : '#64748b';
  if (mode === 'soil') return soilById(p.soilTypeId).color;
  if (mode === 'productivity') {
    const age = p.plantedOn ? diffMonths(p.plantedOn, game.date) : 0;
    return age < 30 ? '#93c5fd' : age < 72 ? '#a3e635' : age < 180 ? '#15803d' : age < 240 ? '#ca8a04' : '#dc2626';
  }
  return p.health === 'mati' ? '#64748b' : p.health === 'sakit' ? '#b45309' : p.health === 'perlu_perhatian' ? '#d97706' : '#166534';
}

export function FarmCanvas({ game, view = 'estate', blockId, mapMode = 'normal', height = 380, onSelect }: {
  game: GameState; view?: ViewMode; blockId?: string; mapMode?: MapMode; height?: number;
  onSelect?: (p: Palm) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [selected, setSelected] = useState<Palm | null>(null);
  const [size, setSize] = useState({ w: 800, h: height });
  const propsRef = useRef({ game, view, blockId, mapMode, zoom, selected });
  propsRef.current = { game, view, blockId, mapMode, zoom, selected };

  const placed = useMemo(() => layout(game, view, blockId), [game.palms, game.blocks, view, blockId]);
  const placedRef = useRef(placed);
  placedRef.current = placed;

  useEffect(() => {
    if (!wrapRef.current) return;
    const ro = new ResizeObserver((entries) => {
      const r = entries[0].contentRect;
      setSize({ w: Math.max(200, r.width), h: height });
    });
    ro.observe(wrapRef.current);
    return () => ro.disconnect();
  }, [height]);

  useEffect(() => {
    let raf = 0;
    const draw = (t: number) => {
      const canvas = canvasRef.current;
      if (!canvas) { raf = requestAnimationFrame(draw); return; }
      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.floor(size.w * dpr) || canvas.height !== Math.floor(size.h * dpr)) {
        canvas.width = Math.floor(size.w * dpr); canvas.height = Math.floor(size.h * dpr);
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const { game: g, view: v, mapMode: mm, zoom: zm } = propsRef.current;
      const W = size.w, H = size.h;
      const dayPhase = (g.dayIndex % 12) / 12;
      const night = dayPhase > 0.72;
      const weather = g.weather[g.weather.length - 1];
      const raining = !!weather && (weather.rainyDays > 12 || weather.flood);

      // langit / tanah
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, night ? '#172554' : raining ? '#94a3b8' : '#bae6fd');
      sky.addColorStop(0.42, night ? '#1e3a5f' : raining ? '#cbd5e1' : '#e0f2fe');
      sky.addColorStop(0.43, night ? '#1f2937' : '#6b8f4e');
      sky.addColorStop(1, night ? '#111827' : '#4d7c3f');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

      // matahari / bulan
      const sunX = 30 + dayPhase * (W - 60);
      ctx.fillStyle = night ? '#fef3c7' : '#fde047';
      ctx.beginPath(); ctx.arc(sunX, 38 + Math.sin(dayPhase * Math.PI) * -12, 16, 0, Math.PI * 2); ctx.fill();
      if (night) { ctx.fillStyle = '#172554'; ctx.beginPath(); ctx.arc(sunX + 7, 32, 14, 0, Math.PI * 2); ctx.fill(); }

      // awan bergerak
      ctx.fillStyle = night ? 'rgba(226,232,240,.16)' : 'rgba(255,255,255,.72)';
      for (let i = 0; i < 4; i++) {
        const cx = ((t / (18 + i * 7) + i * 260) % (W + 200)) - 100;
        const cy = 32 + (i % 2) * 26;
        ctx.beginPath(); ctx.ellipse(cx, cy, 34, 11, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 22, cy - 7, 24, 13, 0, 0, Math.PI * 2); ctx.fill();
      }

      // skala zoom
      const scale = zm;
      const ox = (W - W * scale) / 2;
      const oy = (H - H * scale) / 2;
      const X = (px: number) => ox + px / 100 * W * scale;
      const Y = (py: number) => oy + py / 100 * H * scale;

      // blok
      const { blockRects, palms } = placedRef.current;
      blockRects.forEach((b) => {
        ctx.fillStyle = b.number % 2 ? 'rgba(40,90,40,.32)' : 'rgba(60,110,50,.28)';
        ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1;
        ctx.fillRect(X(b.x), Y(b.y), b.w / 100 * W * scale, b.h / 100 * H * scale);
        ctx.strokeRect(X(b.x), Y(b.y), b.w / 100 * W * scale, b.h / 100 * H * scale);
        ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = 'bold 10px Inter, sans-serif';
        ctx.fillText(`Blok ${b.number}`, X(b.x) + 5, Y(b.y) + 13);
      });

      // jalan utama & kanal
      ctx.strokeStyle = '#a8a29e'; ctx.lineWidth = 8 * scale;
      ctx.beginPath(); ctx.moveTo(X(2), Y(52)); ctx.lineTo(X(98), Y(52)); ctx.stroke();
      ctx.strokeStyle = '#60a5fa'; ctx.lineWidth = 3 * scale;
      ctx.beginPath(); ctx.moveTo(X(50), Y(2)); ctx.lineTo(X(50), Y(98)); ctx.stroke();

      // fasilitas
      ctx.fillStyle = '#fef3c7'; ctx.fillRect(X(4), Y(56), 26, 15);
      ctx.fillStyle = '#78350f'; ctx.font = '9px Inter'; ctx.fillText('Timbangan', X(5), Y(66));
      ctx.fillStyle = '#e2e8f0'; ctx.fillRect(X(70), Y(55), 22, 13);
      ctx.fillStyle = '#334155'; ctx.fillText('Gudang', X(72), Y(64));

      // pohon
      const sample = palms.length > 1400 ? Math.ceil(palms.length / 1400) : 1;
      for (let i = 0; i < palms.length; i += sample) {
        const { palm, x, y } = palms[i];
        const px = X(x), py = Y(y);
        if (px < -20 || px > W + 20 || py < -20 || py > H + 20) continue;
        const age = palm.plantedOn ? diffMonths(palm.plantedOn, g.date) : 0;
        const r = Math.max(1.5, Math.min(9, 1.5 + age / 16)) * scale;
        const sway = Math.sin(t / 600 + i * 0.7) * 0.8;
        if (palm.health === 'mati') {
          ctx.fillStyle = '#78716c'; ctx.fillRect(px - 1, py - r, 2, r + 2);
        } else {
          ctx.strokeStyle = palmColor(palm, mm, g);
          ctx.lineWidth = Math.max(1, r * 0.35);
          ctx.beginPath(); ctx.moveTo(px, py + r * 0.4); ctx.lineTo(px + sway, py - r * 0.5); ctx.stroke();
          ctx.fillStyle = palmColor(palm, mm, g);
          for (let k = 0; k < 4; k++) {
            const a = (k / 4) * Math.PI * 2 + sway * 0.05;
            ctx.beginPath();
            ctx.ellipse(px + Math.cos(a) * r * 0.65, py - r * 0.5 + Math.sin(a) * r * 0.32, r * 0.65, r * 0.2, a, 0, Math.PI * 2);
            ctx.fill();
          }
          if (age >= (varietyById(palm.varietyId).firstHarvestMonths ?? 30) && age < 300 && r > 3.4) {
            ctx.fillStyle = '#eab308';
            ctx.beginPath(); ctx.arc(px + r * 0.4, py - r * 0.1, Math.max(1, r * 0.18), 0, Math.PI * 2); ctx.fill();
          }
        }
      }

      // pekerja bergerak di jalan
      if (g.palms.length && !night) {
        const wx = ((t / 90) % (W + 60)) - 30;
        ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(wx, Y(52) - 10, 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1d4ed8'; ctx.fillRect(wx - 2, Y(52) - 7, 4, 8);
        const tx = ((t / 150) % (W + 140)) - 70;
        ctx.fillStyle = '#16a34a'; ctx.fillRect(tx, Y(52) + 5, 20, 8);
        ctx.fillStyle = '#166534'; ctx.fillRect(tx + 13, Y(52) + 1, 6, 6);
        ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(tx + 3, Y(52) + 14, 2, 0, Math.PI * 2); ctx.arc(tx + 16, Y(52) + 14, 2, 0, Math.PI * 2); ctx.fill();
      }

      // hujan
      if (raining) {
        ctx.strokeStyle = night ? 'rgba(191,219,254,.35)' : 'rgba(255,255,255,.5)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 70; i++) {
          const rx = (i * 97 + t / 6) % W;
          const ry = (i * 53 + t / 3) % H;
          ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 3, ry + 10); ctx.stroke();
        }
      }
      if (night) { ctx.fillStyle = 'rgba(15,23,42,.25)'; ctx.fillRect(0, 0, W, H); }

      // seleksi pohon
      const sel = propsRef.current.selected;
      if (sel) {
        const found = palms.find((p) => p.palm.id === sel.id);
        if (found) {
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(X(found.x), Y(found.y), 12, 0, Math.PI * 2); ctx.stroke();
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [size]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
    const W = size.w, H = size.h, scale = zoom;
    const ox = (W - W * scale) / 2, oy = (H - H * scale) / 2;
    let best: PositionedPalm | null = null;
    let bestD = 18 * 18;
    for (const p of placed.palms) {
      const px = ox + p.x / 100 * W * scale;
      const py = oy + p.y / 100 * H * scale;
      const d = (px - mx) ** 2 + (py - my) ** 2;
      if (d < bestD) { bestD = d; best = p; }
    }
    if (best) { setSelected(best.palm); onSelect?.(best.palm); }
    else setSelected(null);
  };

  return (
    <div className="canvas-card" ref={wrapRef} style={{ height }}>
      <canvas ref={canvasRef} onClick={handleClick} style={{ cursor: 'crosshair' }} />
      <div className="canvas-controls">
        <button className="btn icon sm" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(1)))} title="Perkecil"><ZoomOut size={14} /></button>
        <button className="btn icon sm" onClick={() => setZoom((z) => Math.min(2.4, +(z + 0.2).toFixed(1)))} title="Perbesar"><ZoomIn size={14} /></button>
      </div>
      <div className="canvas-legend">
        <span><i className="legend-dot" style={{ background: '#16a34a' }} />Sehat</span>
        <span><i className="legend-dot" style={{ background: '#eab308' }} />Perlu perhatian</span>
        <span><i className="legend-dot" style={{ background: '#dc2626' }} />Bermasalah</span>
        <span><i className="legend-dot" style={{ background: '#eab308', borderRadius: 2 }} />Tandan</span>
      </div>
      {selected && (
        <div className="palm-tooltip" style={{ top: 10, left: 10 }}>
          <strong>{selected.id}</strong> · Blok {game.blocks.find((b) => b.id === selected.blockId)?.number}<br />
          Varietas: {varietyById(selected.varietyId).name}<br />
          Umur: {selected.plantedOn ? diffMonths(selected.plantedOn, game.date) : 0} bulan · {selected.health}
        </div>
      )}
    </div>
  );
}
