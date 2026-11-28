import React from 'react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { Card } from './common';

const COLORS = ['#15803d', '#eab308', '#2563eb', '#dc2626', '#7c3aed', '#0891b2', '#f97316', '#64748b'];
const axis = { fontSize: 10, fill: '#64748b' };

export type ChartKind = 'line' | 'area' | 'bar' | 'pie';

export interface ChartProps {
  title: string;
  data: any[];
  keys: { key: string; name: string; color?: string }[];
  kind?: ChartKind;
  xKey?: string;
  height?: number;
  yFormat?: 'rupiah' | 'ton' | 'plain';
}

const fmt = (v: number, f?: string) => {
  if (f === 'rupiah') return `Rp ${(v / 1e6).toFixed(1)} jt`;
  if (f === 'ton') return `${(v / 1000).toFixed(1)} t`;
  return Number(v).toLocaleString('id-ID', { maximumFractionDigits: 1 });
};

export function Chart({ title, data, keys, kind = 'line', xKey = 'label', height = 260, yFormat }: ChartProps) {
  const color = (i: number) => keys[i]?.color ?? COLORS[i % COLORS.length];
  return (
    <Card title={title}>
      <div className="chart-box" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          {kind === 'pie' ? (
            <PieChart>
              <Pie data={data} dataKey={keys[0].key} nameKey={xKey} outerRadius="78%" label={(e: any) => `${e.name ?? ''}`}>
                {data.map((_, i) => <Cell key={i} fill={color(i)} />)}
              </Pie>
              <Tooltip formatter={(v: any, n: any) => [fmt(Number(v), yFormat), n]} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          ) : kind === 'bar' ? (
            <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey={xKey} tick={axis} interval="preserveStartEnd" />
              <YAxis tick={axis} tickFormatter={(v) => fmt(v, yFormat)} width={58} />
              <Tooltip formatter={(v: any, n: any) => [fmt(Number(v), yFormat), n]} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              {keys.map((k, i) => <Bar key={k.key} dataKey={k.key} name={k.name} fill={color(i)} radius={[3, 3, 0, 0]} />)}
            </BarChart>
          ) : kind === 'area' ? (
            <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>{keys.map((k, i) => <linearGradient id={`g-${title.replace(/\W/g, '')}-${i}`} key={k.key} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color(i)} stopOpacity={0.45} /><stop offset="100%" stopColor={color(i)} stopOpacity={0.02} /></linearGradient>)}</defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey={xKey} tick={axis} interval="preserveStartEnd" />
              <YAxis tick={axis} tickFormatter={(v) => fmt(v, yFormat)} width={58} />
              <Tooltip formatter={(v: any, n: any) => [fmt(Number(v), yFormat), n]} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              {keys.map((k, i) => <Area key={k.key} type="monotone" dataKey={k.key} name={k.name} stroke={color(i)} fill={`url(#g-${title.replace(/\W/g, '')}-${i})`} strokeWidth={2} />)}
            </AreaChart>
          ) : (
            <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey={xKey} tick={axis} interval="preserveStartEnd" />
              <YAxis tick={axis} tickFormatter={(v) => fmt(v, yFormat)} width={58} />
              <Tooltip formatter={(v: any, n: any) => [fmt(Number(v), yFormat), n]} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              {keys.map((k, i) => <Line key={k.key} type="monotone" dataKey={k.key} name={k.name} stroke={color(i)} strokeWidth={2} dot={false} />)}
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
