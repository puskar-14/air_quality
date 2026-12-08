import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { simulateScenario } from '../api/client';
import AQIBadge from '../components/AQIBadge';
import { Sliders, Sparkles, TrendingDown, Users, CheckCircle2, ShieldAlert, ArrowRight } from 'lucide-react';

export default function ScenarioSimulatorPage() {
  const { selectedCity } = useApp();
  const [trafficDelta, setTrafficDelta] = useState(-30);
  const [industrialDelta, setIndustrialDelta] = useState(-15);
  const [constructionDelta, setConstructionDelta] = useState(-25);
  const [greenDelta, setGreenDelta] = useState(20);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSimulate = (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    simulateScenario({
      name: 'Custom Municipal Policy Intervention',
      traffic_delta_pct: Number(trafficDelta),
      industrial_delta_pct: Number(industrialDelta),
      construction_delta_pct: Number(constructionDelta),
      green_cover_delta_pct: Number(greenDelta),
    })
      .then((res) => setResult(res.data))
      .catch((err) => console.error('Error running scenario simulation:', err))
      .finally(() => setLoading(false));
  };

  React.useEffect(() => {
    handleSimulate();
  }, [trafficDelta, industrialDelta, constructionDelta, greenDelta]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-dark-surface border border-dark-border rounded-xl p-5 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider font-semibold">
              Urban Digital Twin Policy Sandbox
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Sliders className="w-6 h-6 text-brand-400" />
            What-If Urban Intervention Simulator
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Simulate the environmental impact of municipal policy interventions. Calculates pollutant shifts first, then derives non-linear CPCB sub-index breakpoints.
          </p>
        </div>

        <div className="bg-dark-bg/80 border border-dark-border rounded-xl p-3 flex items-center gap-3 text-xs font-mono">
          <div>
            <span className="text-slate-400 block text-[10px]">Benefiting Population</span>
            <span className="font-bold text-emerald-400 text-sm">{result?.affected_population?.toLocaleString() || '210,000'}</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Policy Controls & Live Simulation Impact */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 1 Col: Intervention Policy Sliders */}
        <div className="bg-dark-surface border border-dark-border rounded-xl p-5 shadow-lg space-y-5">
          <div className="flex items-center justify-between border-b border-dark-border pb-3">
            <h2 className="text-base font-bold text-white">Policy Parameters</h2>
            <button
              type="button"
              onClick={() => {
                setTrafficDelta(-30);
                setIndustrialDelta(-15);
                setConstructionDelta(-25);
                setGreenDelta(20);
              }}
              className="text-xs text-brand-400 hover:text-brand-300 font-semibold"
            >
              Reset Presets
            </button>
          </div>

          {/* Traffic Slider */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-slate-200">Arterial Vehicular Traffic</span>
              <span className={`font-mono font-bold ${trafficDelta < 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {trafficDelta > 0 ? `+${trafficDelta}%` : `${trafficDelta}%`}
              </span>
            </div>
            <input
              type="range"
              aria-label="Arterial vehicular traffic delta percentage"
              min="-60"
              max="50"
              step="5"
              value={trafficDelta}
              onChange={(e) => setTrafficDelta(Number(e.target.value))}
              className="w-full h-2 bg-dark-bg rounded-lg appearance-none cursor-pointer accent-brand-500"
            />
            <span className="text-[10px] text-slate-400 block">Simulates EV transit incentives or low-emission zones</span>
          </div>

          {/* Industrial Emissions Slider */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-slate-200">Industrial &amp; Kiln Emissions</span>
              <span className={`font-mono font-bold ${industrialDelta < 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {industrialDelta > 0 ? `+${industrialDelta}%` : `${industrialDelta}%`}
              </span>
            </div>
            <input
              type="range"
              aria-label="Industrial and kiln emissions delta percentage"
              min="-60"
              max="50"
              step="5"
              value={industrialDelta}
              onChange={(e) => setIndustrialDelta(Number(e.target.value))}
              className="w-full h-2 bg-dark-bg rounded-lg appearance-none cursor-pointer accent-brand-500"
            />
            <span className="text-[10px] text-slate-400 block">Nimpura freight corridor emission caps &amp; scrubbing</span>
          </div>

          {/* Construction Dust Slider */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-slate-200">Construction &amp; Road Dust</span>
              <span className={`font-mono font-bold ${constructionDelta < 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {constructionDelta > 0 ? `+${constructionDelta}%` : `${constructionDelta}%`}
              </span>
            </div>
            <input
              type="range"
              aria-label="Construction and road dust delta percentage"
              min="-60"
              max="50"
              step="5"
              value={constructionDelta}
              onChange={(e) => setConstructionDelta(Number(e.target.value))}
              className="w-full h-2 bg-dark-bg rounded-lg appearance-none cursor-pointer accent-brand-500"
            />
            <span className="text-[10px] text-slate-400 block">Mandatory water misting &amp; barrier tarp enforcement</span>
          </div>

          {/* Urban Green Canopy Slider */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-slate-200">Urban Green Canopy Expansion</span>
              <span className="font-mono font-bold text-emerald-400">+{greenDelta}%</span>
            </div>
            <input
              type="range"
              aria-label="Urban green canopy expansion percentage"
              min="0"
              max="50"
              step="5"
              value={greenDelta}
              onChange={(e) => setGreenDelta(Number(e.target.value))}
              className="w-full h-2 bg-dark-bg rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />
            <span className="text-[10px] text-slate-400 block">Tree plantation biological dry-deposition uptake</span>
          </div>
        </div>

        {/* Right 2 Cols: Simulation Results & Neighbourhood Breakdown */}
        <div className="lg:col-span-2 space-y-5">
          {/* Comparison Cards */}
          <div className="bg-dark-surface border border-dark-border rounded-xl p-5 shadow-lg space-y-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              Baseline vs. Simulated Air Quality Projection
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Baseline */}
              <div className="bg-dark-bg/80 border border-dark-border rounded-xl p-4 space-y-2">
                <span className="text-xs text-slate-400 uppercase font-mono font-semibold block">Current Baseline</span>
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-extrabold font-mono text-white">{result?.baseline_aqi} AQI</span>
                  <AQIBadge aqi={result?.baseline_aqi} category={result?.baseline_category} size="sm" />
                </div>
                <div className="text-xs font-mono text-slate-400">
                  PM2.5: <span className="text-slate-200 font-bold">{result?.baseline_pm25} µg/m³</span>
                </div>
              </div>

              {/* Simulated */}
              <div className="bg-gradient-to-br from-emerald-950/30 to-dark-bg border border-emerald-500/40 rounded-xl p-4 space-y-2">
                <span className="text-xs text-emerald-400 uppercase font-mono font-semibold block">Simulated Outcome</span>
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-extrabold font-mono text-emerald-300">{result?.simulated_aqi} AQI</span>
                  <AQIBadge aqi={result?.simulated_aqi} category={result?.simulated_category} size="sm" />
                </div>
                <div className="text-xs font-mono text-slate-400 flex items-center justify-between">
                  <span>PM2.5: <span className="text-emerald-300 font-bold">{result?.simulated_pm25} µg/m³</span></span>
                  <span className="text-emerald-400 font-bold font-mono">{result?.pm25_pct_change}%</span>
                </div>
              </div>
            </div>

            <div className="p-3 bg-dark-bg/60 border border-dark-border/60 rounded-lg text-xs text-slate-300 leading-relaxed">
              <span className="font-semibold text-slate-200 block mb-1">Impact Analysis:</span>
              {result?.scientific_rationale}
            </div>
          </div>

          {/* Micro-Neighbourhood Impact Table */}
          <div className="bg-dark-surface border border-dark-border rounded-xl p-5 shadow-lg space-y-3">
            <h3 className="text-base font-bold text-white">Neighbourhood Level Projections</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-dark-bg text-slate-400 font-mono uppercase border-b border-dark-border">
                  <tr>
                    <th className="py-2.5 px-3">Neighbourhood</th>
                    <th className="py-2.5 px-3">Baseline AQI</th>
                    <th className="py-2.5 px-3">Simulated AQI</th>
                    <th className="py-2.5 px-3">Net Delta</th>
                    <th className="py-2.5 px-3">Projected Benefit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-dark-border/60 font-mono">
                  {(result?.neighbourhood_impacts || []).map((n) => (
                    <tr key={n.name} className="hover:bg-dark-hover/40 transition-colors">
                      <td className="py-2.5 px-3 font-semibold text-slate-100 font-sans">{n.name}</td>
                      <td className="py-2.5 px-3 text-slate-400">{n.baseline_aqi}</td>
                      <td className="py-2.5 px-3 text-emerald-400 font-bold">{n.simulated_aqi}</td>
                      <td className="py-2.5 px-3 text-cyan-300 font-bold">{Math.round(n.simulated_aqi - n.baseline_aqi)}</td>
                      <td className="py-2.5 px-3 font-sans text-xs font-medium text-slate-300">{n.benefit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
