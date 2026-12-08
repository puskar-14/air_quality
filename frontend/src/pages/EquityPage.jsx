import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { getEquityIndex } from '../api/client';
import { Scale, AlertTriangle, ShieldCheck, TreePine, MapPin, ArrowRight } from 'lucide-react';

export default function EquityPage() {
  const { selectedCity, lastRefreshed } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getEquityIndex(selectedCity)
      .then((res) => setData(res.data))
      .catch((err) => console.error('Error fetching equity index:', err))
      .finally(() => setLoading(false));
  }, [selectedCity, lastRefreshed]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-slate-400">Computing Multidimensional Environmental Justice Index...</span>
        </div>
      </div>
    );
  }

  const rankings = data?.rankings || [];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-dark-surface border border-dark-border rounded-xl p-5 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-amber-400 uppercase tracking-wider font-semibold">
              Environmental Justice &amp; Vulnerability Matrix
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Scale className="w-6 h-6 text-brand-400" />
            {selectedCity} Air Quality Equity Index (AQEI)
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Identifies underserved neighbourhoods with elevated particulate burdens, sparse monitoring coverage, and low canopy density to guide equitable municipal interventions.
          </p>
        </div>

        <div className="bg-dark-bg/80 border border-dark-border rounded-xl p-3 text-xs font-mono">
          <span className="text-slate-400 block text-[10px]">Top Remediation Priority</span>
          <span className="font-bold text-rose-400 text-sm">{data?.priority_neighbourhood}</span>
        </div>
      </div>

      {/* Methodology Formula Card */}
      <div className="bg-dark-surface/90 border border-dark-border rounded-xl p-4 shadow-lg text-xs space-y-1">
        <span className="font-bold text-white block">Configurable Equity Formula:</span>
        <code className="text-cyan-300 font-mono block bg-dark-bg p-2 rounded border border-dark-border/40 text-[11px]">
          AQEI = 0.35 × PollutionBurden + 0.25 × MonitoringDeficit + 0.20 × SocioVulnerability + 0.20 × GreenDeficit
        </code>
        <p className="text-[11px] text-slate-400 pt-1">
          Higher score indicates higher composite vulnerability and urgent need for policy support.
        </p>
      </div>

      {/* Equity Rankings Table */}
      <div className="bg-dark-surface border border-dark-border rounded-xl p-5 shadow-lg space-y-4">
        <h2 className="text-base font-bold text-white">Neighbourhood Vulnerability Rankings</h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-dark-bg text-slate-400 font-mono uppercase border-b border-dark-border">
              <tr>
                <th className="py-2.5 px-3">Rank</th>
                <th className="py-2.5 px-3">Neighbourhood</th>
                <th className="py-2.5 px-3">Equity Index</th>
                <th className="py-2.5 px-3">Pollution Burden</th>
                <th className="py-2.5 px-3">Monitoring Deficit</th>
                <th className="py-2.5 px-3">Green Deficit</th>
                <th className="py-2.5 px-3">Priority Level</th>
                <th className="py-2.5 px-3">Targeted Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-border/60">
              {rankings.map((n) => {
                const priorityClass =
                  n.action_priority === 'URGENT ACTION'
                    ? 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                    : n.action_priority === 'HIGH PRIORITY'
                    ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                    : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';

                return (
                  <tr key={n.neighbourhood_name} className="hover:bg-dark-hover/40 transition-colors">
                    <td className="py-3 px-3 font-mono font-bold text-white">#{n.rank}</td>
                    <td className="py-3 px-3 font-semibold text-slate-100">{n.neighbourhood_name}</td>
                    <td className="py-3 px-3 font-mono font-extrabold text-cyan-300 text-sm">{n.equity_index}</td>
                    <td className="py-3 px-3 font-mono text-slate-300">{n.pollution_burden_score}</td>
                    <td className="py-3 px-3 font-mono text-slate-300">{n.monitoring_deficit_score}</td>
                    <td className="py-3 px-3 font-mono text-slate-300">{n.green_deficit_score}</td>
                    <td className="py-3 px-3">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${priorityClass}`}>
                        {n.action_priority}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-400 text-[11px] max-w-xs">{n.recommendation}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
