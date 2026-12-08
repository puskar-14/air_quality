import React from 'react';

export default function MetricCard({ title, value, unit, subtitle, icon: Icon, trend, trendLabel, color = 'brand' }) {
  const colorMap = {
    brand: 'text-brand-400 bg-brand-500/10 border-brand-500/20',
    emerald: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    amber: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    rose: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
    purple: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
  };

  const currentStyle = colorMap[color] || colorMap.brand;

  return (
    <div className="bg-dark-surface/90 border border-dark-border rounded-xl p-5 hover:border-dark-border/80 transition-all shadow-lg backdrop-blur-sm">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</span>
        {Icon && (
          <div className={`p-2 rounded-lg border ${currentStyle}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-bold font-mono tracking-tight text-white">{value}</span>
        {unit && <span className="text-xs text-slate-400 font-medium">{unit}</span>}
      </div>

      {(subtitle || trendLabel) && (
        <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
          <span>{subtitle}</span>
          {trendLabel && (
            <span className={`font-medium ${trend === 'up' ? 'text-rose-400' : trend === 'down' ? 'text-emerald-400' : 'text-slate-400'}`}>
              {trend === 'up' ? '↑ ' : trend === 'down' ? '↓ ' : ''}{trendLabel}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
