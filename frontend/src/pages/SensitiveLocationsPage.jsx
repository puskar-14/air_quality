import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { getSensitiveLocations } from '../api/client';
import AQIBadge from '../components/AQIBadge';
import { Building2, AlertTriangle, ShieldCheck, HeartPulse, GraduationCap, Trees, MapPin } from 'lucide-react';

export default function SensitiveLocationsPage() {
  const { selectedCity, lastRefreshed } = useApp();
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getSensitiveLocations(selectedCity)
      .then((res) => setLocations(res.data || []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [selectedCity, lastRefreshed]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-slate-400">Loading Sensitive Facilities Surveillance...</span>
        </div>
      </div>
    );
  }

  const getCategoryIcon = (cat) => {
    switch (cat?.toLowerCase()) {
      case 'hospital':
        return <HeartPulse className="w-5 h-5 text-rose-400" />;
      case 'school':
      case 'college':
        return <GraduationCap className="w-5 h-5 text-blue-400" />;
      case 'public park':
        return <Trees className="w-5 h-5 text-emerald-400" />;
      default:
        return <Building2 className="w-5 h-5 text-brand-400" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-dark-surface border border-dark-border rounded-xl p-5 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-rose-400 uppercase tracking-wider font-semibold">
              Vulnerable Population Surveillance
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Building2 className="w-6 h-6 text-brand-400" />
            {selectedCity} Sensitive Location Protection
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Real-time air quality monitoring and proactive health alerts for schools, colleges, hospitals, and public parks.
          </p>
        </div>

        <div className="bg-dark-bg/80 border border-dark-border rounded-xl p-3 flex items-center gap-3 text-xs font-mono">
          <div>
            <span className="text-slate-400 block text-[10px]">Monitored Facilities</span>
            <span className="font-bold text-cyan-400 text-sm">{locations.length} Sites</span>
          </div>
        </div>
      </div>

      {/* Facilities Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {locations.map((loc) => (
          <div
            key={loc.id}
            className={`p-5 rounded-xl border shadow-lg space-y-3 transition-colors ${
              loc.alert_active
                ? 'bg-rose-950/20 border-rose-500/50'
                : 'bg-dark-surface border-dark-border'
            }`}
          >
            <div className="flex items-start justify-between gap-3 border-b border-dark-border pb-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-dark-bg border border-dark-border/80">
                  {getCategoryIcon(loc.category)}
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white">{loc.name}</h2>
                  <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                    <span className="font-semibold text-slate-300">{loc.category}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1 font-mono text-[10px]">
                      <MapPin className="w-3 h-3 text-brand-400" /> {loc.lat}, {loc.lon}
                    </span>
                  </div>
                </div>
              </div>

              <AQIBadge aqi={loc.current_aqi} category={loc.current_category} size="sm" />
            </div>

            <div className="p-3 bg-dark-bg/60 border border-dark-border/60 rounded-lg text-xs space-y-1">
              <div className="flex items-center gap-1.5 text-slate-300 font-semibold">
                {loc.alert_active ? (
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
                <span>Facility Health Advisory:</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed pl-5">
                {loc.advisory}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
