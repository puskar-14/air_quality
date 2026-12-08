import React from 'react';
import { Footprints, Activity, Bike, Car, Building2, MapPin, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { formatIndianDateTime } from '../../utils/formatters';

function getActivityIcon(type) {
  const t = (type || '').toLowerCase();
  if (t.includes('walk')) return <Footprints className="w-4 h-4 text-emerald-400" aria-hidden="true" />;
  if (t.includes('jog') || t.includes('run')) return <Activity className="w-4 h-4 text-amber-400" aria-hidden="true" />;
  if (t.includes('cyc') || t.includes('bike')) return <Bike className="w-4 h-4 text-cyan-400" aria-hidden="true" />;
  if (t.includes('comm')) return <Car className="w-4 h-4 text-purple-400" aria-hidden="true" />;
  return <Building2 className="w-4 h-4 text-blue-400" aria-hidden="true" />;
}

function getRiskBadge(risk) {
  const r = (risk || '').toUpperCase();
  const styles = {
    HIGH: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    ELEVATED: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    MODERATE: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40',
    LOW: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  };
  return <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${styles[r] || styles.LOW}`}>{r || 'LOW'}</span>;
}

export default function ExposureHistoryTable({
  records,
  filteredRecords,
  searchFilter,
  setSearchFilter,
  filterType,
  setFilterType,
  selectedCity,
  applyPreset,
  deletingId,
  handleDeleteRecord,
}) {
  return (
    <div className="bg-dark-surface border border-dark-border rounded-2xl p-5 shadow-xl space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-dark-border/60 pb-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Footprints className="w-5 h-5 text-brand-400" aria-hidden="true" /> Saved Activity Logs &amp; Exposure History
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand-500/20 text-[#9DC4B5] border border-brand-500/30">
              {filteredRecords.length} of {records.length} Logs
            </span>
          </div>
          <p className="text-xs text-[#e5f3ed] mt-0.5">All logged outdoor workouts, commutes, and exposures stored in your local environmental twin</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <input
              type="text"
              aria-label="Filter exposure logs by location"
              placeholder="Filter logs by location..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className="bg-dark-bg border border-dark-border rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-brand-500 w-44 sm:w-56"
            />
            {searchFilter && (
              <button type="button" aria-label="Clear location filter" onClick={() => setSearchFilter('')} className="absolute right-2.5 top-2 text-[#9DC4B5] hover:text-white text-xs cursor-pointer">
                ✕
              </button>
            )}
          </div>

          <select
            aria-label="Filter logs by activity type"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="bg-dark-bg border border-dark-border rounded-xl px-3 py-1.5 text-xs font-semibold text-white focus:outline-none focus:border-brand-500 cursor-pointer"
          >
            <option value="ALL">All Activities</option>
            <option value="Walking">Walking</option>
            <option value="Jogging">Jogging</option>
            <option value="Cycling">Cycling</option>
            <option value="Commuting">Commuting</option>
            <option value="Indoor Work">Indoor Work</option>
          </select>
        </div>
      </div>

      {filteredRecords.length === 0 ? (
        <div className="py-12 text-center space-y-3 bg-dark-bg/50 rounded-xl border border-dashed border-dark-border">
          <Footprints className="w-10 h-10 text-brand-400 mx-auto opacity-60" aria-hidden="true" />
          <h3 className="text-sm font-bold text-white">No Exposure Logs Found</h3>
          <p className="text-xs text-[#e5f3ed] max-w-md mx-auto">
            {searchFilter || filterType !== 'ALL'
              ? 'No activities match your current filter. Try clearing your search.'
              : 'You have not recorded any activities yet. Use the "Log Outdoor Activity" form above to track your first outdoor session.'}
          </p>
          {records.length === 0 && (
            <button
              type="button"
              onClick={() => applyPreset('Walking', 30, `${selectedCity} Main Boulevard`)}
              className="px-4 py-2 rounded-xl bg-brand-500/20 hover:bg-brand-500/30 text-[#9DC4B5] border border-brand-500/40 text-xs font-bold transition-colors inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Populate Sample Walk
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-dark-border/80">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-dark-bg/90 border-b border-dark-border text-[#9DC4B5] font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Date &amp; Time</th>
                <th className="py-3 px-4">Activity</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4">Duration</th>
                <th className="py-3 px-4">Ambient PM2.5</th>
                <th className="py-3 px-4">Inhaled Dose</th>
                <th className="py-3 px-4">Risk Level</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-border/50 bg-dark-surface/80">
              {filteredRecords.map((rec) => (
                <tr key={rec.id} className="hover:bg-brand-500/10 transition-colors">
                  <td className="py-3 px-4 whitespace-nowrap font-mono text-white">{formatIndianDateTime(rec.date, false)}</td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 rounded-lg bg-dark-bg border border-dark-border">{getActivityIcon(rec.activity_type)}</div>
                      <div>
                        <span className="font-bold text-white block">{rec.activity_type}</span>
                        <span className="text-[10px] text-[#9DC4B5]">{rec.breathing_rate_factor || 1.5}x breathing</span>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-white font-medium">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-brand-400 shrink-0" aria-hidden="true" />
                      <span>{rec.location_name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap font-mono font-semibold text-white">{rec.duration_minutes} min</td>
                  <td className="py-3 px-4 whitespace-nowrap font-mono text-white">{rec.avg_pm25} <span className="text-[10px] text-[#9DC4B5]">µg/m³</span></td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className="font-mono font-extrabold text-brand-300 text-sm">{rec.estimated_dose_ug}</span>
                    <span className="text-[10px] text-[#9DC4B5] ml-1">µg</span>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">{getRiskBadge(rec.risk_level)}</td>
                  <td className="py-3 px-4 whitespace-nowrap text-right">
                    <button
                      type="button"
                      onClick={() => handleDeleteRecord(rec.id)}
                      disabled={deletingId === rec.id}
                      aria-label={`Delete exposure log ${rec.id}`}
                      className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 transition-colors disabled:opacity-50 cursor-pointer"
                      title="Delete this exposure log"
                    >
                      {deletingId === rec.id ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
