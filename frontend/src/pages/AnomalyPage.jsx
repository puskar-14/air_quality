import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { getAnomalies } from '../api/client';
import { AlertOctagon, ShieldAlert, Cpu, CheckCircle2, Clock, Wrench, Flame } from 'lucide-react';

export default function AnomalyPage() {
  const { selectedCity, lastRefreshed } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getAnomalies(selectedCity)
      .then((res) => setData(res.data))
      .catch((err) => console.error('Error fetching anomalies:', err))
      .finally(() => setLoading(false));
  }, [selectedCity, lastRefreshed]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-slate-400">Scanning telemetry for statistical anomalies &amp; sensor faults...</span>
        </div>
      </div>
    );
  }

  const anomalies = data?.anomalies || [];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-dark-surface border border-dark-border rounded-xl p-5 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-rose-400 uppercase tracking-wider font-semibold">
              Real-Time Outlier &amp; Sensor Health Surveillance
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <AlertOctagon className="w-6 h-6 text-rose-400" />
            {selectedCity} Pollution Anomaly Detection
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Dual-stage inspection combining Isolation Forest statistical outlier detection with physical sensor sanity rules (e.g. PM2.5/PM10 ratio violations).
          </p>
        </div>

        <div className="bg-dark-bg/80 border border-dark-border rounded-xl p-3 flex items-center gap-3 text-xs font-mono">
          <div>
            <span className="text-slate-400 block text-[10px]">Detected Events</span>
            <span className="font-bold text-rose-400 text-base">{anomalies.length} Active</span>
          </div>
        </div>
      </div>

      {/* Detection Methodologies Pill */}
      <div className="bg-dark-surface/90 border border-dark-border rounded-xl p-3 text-xs flex flex-wrap items-center gap-3">
        <span className="font-bold text-slate-300">Active Vigilance Protocols:</span>
        {(data?.detection_methods || []).map((m, i) => (
          <span key={i} className="px-2.5 py-1 rounded-md bg-dark-bg text-cyan-300 border border-dark-border text-[11px] font-mono">
            {m}
          </span>
        ))}
      </div>

      {/* Anomalies List */}
      <div className="space-y-4">
        {anomalies.length === 0 ? (
          <div className="bg-dark-surface border border-dark-border rounded-xl p-8 text-center text-slate-400">
            <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
            <div className="font-bold text-white text-base">All Telemetry Systems Nominal</div>
            <p className="text-xs mt-1">No statistical surges or sensor ratio faults detected across active stations.</p>
          </div>
        ) : (
          anomalies.map((a, idx) => {
            const isFault = (a.anomaly_type || '').toLowerCase().includes('fault') || (a.anomaly_type || '').toLowerCase().includes('ratio');
            const severityColor =
              a.severity === 'CRITICAL'
                ? 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                : a.severity === 'HIGH'
                ? 'bg-orange-500/20 text-orange-400 border-orange-500/40'
                : 'bg-amber-500/20 text-amber-400 border-amber-500/40';

            return (
              <div
                key={idx}
                className="bg-dark-surface border border-dark-border rounded-xl p-5 shadow-lg space-y-3 hover:border-dark-border/80 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-dark-border pb-3">
                  <div className="flex items-center gap-2">
                    {isFault ? (
                      <Wrench className="w-5 h-5 text-amber-400" />
                    ) : (
                      <Flame className="w-5 h-5 text-rose-400" />
                    )}
                    <div>
                      <h3 className="text-sm font-bold text-white">{a.station_name}</h3>
                      <span className="text-[11px] text-slate-400">{a.anomaly_type}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-0.5 rounded text-xs font-mono font-bold border ${severityColor}`}>
                      {a.severity}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-dark-bg text-slate-400 border border-dark-border">
                      Score: {a.anomaly_score}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                  <div className="bg-dark-bg/60 p-2.5 rounded border border-dark-border/60">
                    <span className="text-[10px] text-slate-400 block font-sans">Pollutant / Parameter</span>
                    <span className="font-bold text-white">{a.pollutant}</span>
                  </div>
                  <div className="bg-dark-bg/60 p-2.5 rounded border border-dark-border/60">
                    <span className="text-[10px] text-slate-400 block font-sans">Observed Value</span>
                    <span className="font-bold text-rose-400 text-sm">{a.observed_value}</span>
                  </div>
                  <div className="bg-dark-bg/60 p-2.5 rounded border border-dark-border/60">
                    <span className="text-[10px] text-slate-400 block font-sans">Historical Baseline</span>
                    <span className="font-bold text-slate-300 text-sm">{a.baseline_value}</span>
                  </div>
                  <div className="bg-dark-bg/60 p-2.5 rounded border border-dark-border/60">
                    <span className="text-[10px] text-slate-400 block font-sans">Status</span>
                    <span className="font-bold text-cyan-400">{a.status}</span>
                  </div>
                </div>

                <div className="p-3 bg-dark-bg/80 border border-dark-border/60 rounded-lg text-xs text-slate-300 leading-relaxed">
                  {a.notes}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
