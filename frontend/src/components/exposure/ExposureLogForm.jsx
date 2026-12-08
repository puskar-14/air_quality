import React from 'react';
import { Plus, RefreshCw, Footprints, Activity, Bike, Car } from 'lucide-react';
import { BREATHING_RATES } from '../../utils/aqiUtils';

export default function ExposureLogForm({
  selectedCity,
  activityType,
  setActivityType,
  duration,
  setDuration,
  avgPm25,
  setAvgPm25,
  locationName,
  setLocationName,
  livePreview,
  submitting,
  summaryDisclaimer,
  applyPreset,
  handleLogActivity,
}) {
  const presets = [
    ['Walking', 30, `${selectedCity} Park Walk`, '30m Walk', Footprints, 'text-emerald-400'],
    ['Jogging', 45, `${selectedCity} Stadium Track`, '45m Jog', Activity, 'text-amber-400'],
    ['Cycling', 25, `${selectedCity} Green Corridor`, '25m Bike', Bike, 'text-cyan-400'],
    ['Commuting', 40, `${selectedCity} Transit`, '40m Transit', Car, 'text-purple-400'],
  ];

  return (
    <div className="bg-dark-surface border border-dark-border rounded-2xl p-5 shadow-xl space-y-4 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between border-b border-dark-border/60 pb-3">
          <div className="flex items-center gap-2">
            <Plus className="w-5 h-5 text-brand-400" aria-hidden="true" />
            <h2 className="text-base font-bold text-white">Log Outdoor Activity</h2>
          </div>
          <span className="text-[10px] font-mono text-[#9DC4B5] bg-brand-500/10 px-2 py-0.5 rounded border border-brand-500/20">Auto-Persisting</span>
        </div>

        <div className="mt-3">
          <span className="text-[11px] font-bold text-[#9DC4B5] uppercase tracking-wider block mb-1.5">Quick Activity Presets</span>
          <div className="flex flex-wrap gap-1.5">
            {presets.map(([type, mins, loc, label, Icon, iconCls]) => (
              <button
                key={label}
                type="button"
                onClick={() => applyPreset(type, mins, loc)}
                className="px-2.5 py-1 rounded-lg bg-dark-bg hover:bg-brand-500/20 border border-dark-border text-xs text-white font-medium transition-colors flex items-center gap-1"
              >
                <Icon className={`w-3 h-3 ${iconCls}`} aria-hidden="true" /> {label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleLogActivity} className="space-y-3.5 text-xs mt-3.5">
          <div>
            <label htmlFor="exposure-activity-select" className="text-white block mb-1 font-semibold flex items-center justify-between">
              <span>Activity Type</span>
              <span className="text-[10px] text-[#9DC4B5] font-mono">Rate: {BREATHING_RATES[activityType]}x breathing</span>
            </label>
            <select
              id="exposure-activity-select"
              value={activityType}
              onChange={(e) => setActivityType(e.target.value)}
              className="w-full bg-dark-bg border border-dark-border rounded-xl p-2.5 text-white font-medium focus:outline-none focus:border-brand-500"
            >
              <option value="Walking">Walking (1.6x Respiratory Volume)</option>
              <option value="Jogging">Jogging / Running (3.0x Respiratory Volume)</option>
              <option value="Cycling">Cycling (2.6x Respiratory Volume)</option>
              <option value="Commuting">Commuting (1.2x Transit/Auto)</option>
              <option value="Indoor Work">Indoor Work (0.8x Sedentary Volume)</option>
            </select>
          </div>

          <div>
            <div className="text-white mb-1 font-semibold flex items-center justify-between">
              <label htmlFor="exposure-duration-input">Duration (Minutes)</label>
              <div className="flex gap-1 text-[10px]">
                <button type="button" onClick={() => setDuration(Math.max(5, duration - 15))} className="px-1.5 py-0.5 bg-dark-bg border border-dark-border rounded hover:bg-brand-500/20 text-[#9DC4B5]">-15m</button>
                <button type="button" onClick={() => setDuration(duration + 15)} className="px-1.5 py-0.5 bg-dark-bg border border-dark-border rounded hover:bg-brand-500/20 text-[#9DC4B5]">+15m</button>
              </div>
            </div>
            <input
              id="exposure-duration-input"
              type="number"
              min="5"
              max="480"
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="w-full bg-dark-bg border border-dark-border rounded-xl p-2.5 text-white focus:outline-none focus:border-brand-500 font-mono text-sm"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="exposure-pm25-input" className="text-white block mb-1 font-semibold">Ambient PM2.5 (µg/m³)</label>
              <input
                id="exposure-pm25-input"
                type="number"
                min="5"
                max="999"
                value={avgPm25}
                onChange={(e) => setAvgPm25(Number(e.target.value))}
                className="w-full bg-dark-bg border border-dark-border rounded-xl p-2.5 text-white focus:outline-none focus:border-brand-500 font-mono text-sm"
              />
            </div>
            <div>
              <label htmlFor="exposure-location-input" className="text-white block mb-1 font-semibold">Location</label>
              <input
                id="exposure-location-input"
                type="text"
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder="e.g. MG Road, City Park"
                className="w-full bg-dark-bg border border-dark-border rounded-xl p-2.5 text-white focus:outline-none focus:border-brand-500 text-xs"
                required
              />
            </div>
          </div>

          <div className="bg-dark-bg/90 border border-brand-500/30 rounded-xl p-3 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#9DC4B5] uppercase">Calculated Inhaled Dose:</span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${livePreview.riskColor}`}>{livePreview.risk} RISK</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-white font-mono">{livePreview.dose}</span>
              <span className="text-xs text-[#9DC4B5]">µg PM2.5 particulate proxy</span>
            </div>
            <p className="text-[10px] text-[#e5f3ed] leading-tight">
              Based on {duration}m @ {avgPm25} µg/m³ with {livePreview.rate}x breathing intake multiplier.
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-brand-500 hover:bg-brand-400 font-bold text-white transition-all flex items-center justify-center gap-2 shadow-lg shadow-brand-500/20 cursor-pointer disabled:opacity-50"
          >
            {submitting ? <><RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" /><span>Saving Activity Log...</span></> : <><Plus className="w-4 h-4" aria-hidden="true" /><span>Save Outdoor Activity Log</span></>}
          </button>
        </form>
      </div>

      <div className="p-3 bg-dark-bg/60 border border-dark-border/60 rounded-xl text-[10px] text-[#e5f3ed] leading-relaxed">
        <span className="font-semibold text-white">Environmental Notice: </span>
        {summaryDisclaimer}
      </div>
    </div>
  );
}
