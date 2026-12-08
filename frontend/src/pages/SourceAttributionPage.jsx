import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { getSourceAttribution } from '../api/client';
import ConfidencePill from '../components/ConfidencePill';
import { Cpu, Wind, Info, CheckCircle2, ShieldAlert } from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend
} from 'recharts';

const COLORS = ['#06b6d4', '#f59e0b', '#ef4444', '#8b5cf6', '#10b981'];

export default function SourceAttributionPage() {
  const { selectedCity, lastRefreshed } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getSourceAttribution(selectedCity)
      .then((res) => setData(res.data))
      .catch((err) => console.error('Error fetching source attribution:', err))
      .finally(() => setLoading(false));
  }, [selectedCity, lastRefreshed]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-slate-400">Computing Multi-Criteria Source Apportionment Likelihoods...</span>
        </div>
      </div>
    );
  }

  const pieData = [
    { name: 'Vehicular Exhaust & Transport', value: data?.traffic_pct || 38 },
    { name: 'Road Dust & Construction', value: data?.road_dust_pct || 24 },
    { name: 'Industrial Emissions & Kilns', value: data?.industrial_pct || 18 },
    { name: 'Open Waste & Biomass Burning', value: data?.waste_biomass_pct || 12 },
    { name: 'Domestic & Other Sources', value: data?.domestic_other_pct || 8 },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-dark-surface border border-dark-border rounded-xl p-5 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-brand-400 uppercase tracking-wider font-semibold">
              Chemical Tracer &amp; Spatial Multi-Criteria Model
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Cpu className="w-6 h-6 text-brand-400" />
            {selectedCity} AI Pollution Source Attribution
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Infers potential pollution contributors through fine/coarse particle ratios, tracer gas signatures (NO2, SO2), and meteorological dispersion corridors.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-dark-bg/80 border border-dark-border rounded-xl p-3">
          <div className="text-right text-xs">
            <div className="text-slate-400">Dominant Contributor</div>
            <div className="font-semibold text-white">{data?.dominant_source}</div>
          </div>
          <ConfidencePill level={data?.confidence} />
        </div>
      </div>

      {/* Main Grid: Pie/Donut Chart & Contributing Factor Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Donut Chart */}
        <div className="bg-dark-surface border border-dark-border rounded-xl p-5 shadow-lg space-y-4">
          <div>
            <h2 className="text-base font-bold text-white">Estimated Source Apportionment Likelihood</h2>
            <p className="text-xs text-slate-400">
              Fractional particulate contribution likelihoods modeled for ambient {selectedCity}
            </p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={95}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val) => [`${val}%`, 'Likelihood']}
                  contentStyle={{ backgroundColor: '#111827', borderColor: '#1f2d42', borderRadius: '8px', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="p-3 bg-dark-bg/60 border border-dark-border/60 rounded-lg text-xs space-y-1">
            <div className="font-semibold text-slate-200">Scientific Rationale:</div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {data?.explanation}
            </p>
          </div>
        </div>

        {/* Right: Environmental Evidence Indicators & Meteorological Influence */}
        <div className="space-y-4">
          <div className="bg-dark-surface border border-dark-border rounded-xl p-5 shadow-lg space-y-3">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Wind className="w-4 h-4 text-cyan-400" />
              Meteorological Ventilation Regime
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed bg-dark-bg/60 p-3 rounded-lg border border-dark-border/60">
              {data?.meteorological_influence}
            </p>
          </div>

          <div className="bg-dark-surface border border-dark-border rounded-xl p-5 shadow-lg space-y-3">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Chemical Tracer Indicators
            </h3>
            <div className="space-y-2">
              {(data?.evidence_indicators || []).map((ind, i) => (
                <div key={i} className="flex items-center justify-between p-2.5 rounded-lg bg-dark-bg/60 border border-dark-border/60 text-xs">
                  <div>
                    <span className="font-semibold text-white block">{ind.indicator}</span>
                    <span className="text-[10px] text-slate-400">{ind.significance}</span>
                  </div>
                  <span className="font-mono font-bold text-cyan-300 text-sm">{ind.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Scientific Disclaimer Card */}
          <div className="p-3 bg-amber-950/20 border border-amber-800/40 rounded-xl text-xs text-amber-300 flex items-start gap-2.5">
            <ShieldAlert className="w-5 h-5 shrink-0 text-amber-400 mt-0.5" />
            <p className="text-[11px] leading-relaxed">
              <strong>Methodological Transparency:</strong> Indicators represent model-based attribution likelihoods derived from chemical ratios and land-use corridors. They do not constitute direct tailpipe or smokestack continuous emission measurements.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
