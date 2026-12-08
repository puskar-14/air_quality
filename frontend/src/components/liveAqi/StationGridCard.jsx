import React from 'react';
import { MapPin, X } from 'lucide-react';
import AQIBadge from '../AQIBadge';
import ConfidencePill from '../ConfidencePill';

export function InspectedStationCard({ inspectedStation, searchQuery, onFocusCity, onDismiss }) {
  if (!inspectedStation) return null;
  const metrics = [
    ['PM2.5', inspectedStation.pollutants?.pm25?.value, 'µg/m³', 'text-white'],
    ['PM10', inspectedStation.pollutants?.pm10?.value, 'µg/m³', 'text-white'],
    ['NO2', inspectedStation.pollutants?.no2?.value, 'µg/m³', 'text-white'],
    ['SO2', inspectedStation.pollutants?.so2?.value, 'µg/m³', 'text-white'],
    ['Temperature', `${inspectedStation.weather?.temperature}°C`, 'Ambient', 'text-amber-300'],
    ['Wind Speed', inspectedStation.weather?.wind_speed, 'km/h', 'text-emerald-300'],
  ];

  return (
    <div className="bg-dark-surface border border-brand-500/50 rounded-xl p-5 shadow-2xl animate-fadeIn space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-dark-border pb-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-500/20 text-brand-400 border border-brand-500/30 flex items-center justify-center text-xl shrink-0" aria-hidden="true">📍</div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white">{inspectedStation.location?.name || searchQuery}</h2>
              <AQIBadge aqi={inspectedStation.aqi} category={inspectedStation.category} size="sm" />
            </div>
            <p className="text-xs text-white/90 mt-0.5">
              Reporting CAAQMS: <span className="font-semibold text-white">{inspectedStation.station_info?.station_name}</span> ({inspectedStation.station_info?.source})
            </p>
            <div className="text-[11px] font-mono text-white/80 mt-0.5">
              Coordinates: {inspectedStation.location?.lat?.toFixed(4)}° N, {inspectedStation.location?.lon?.toFixed(4)}° E
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={onFocusCity} className="px-3.5 py-1.5 rounded-lg bg-brand-500 hover:bg-brand-400 text-white font-semibold text-xs transition-colors shadow">
            Focus As Active City
          </button>
          <button type="button" aria-label="Dismiss inspected station" onClick={onDismiss} className="p-1.5 rounded-lg hover:bg-dark-bg text-white/80 hover:text-white transition-colors" title="Dismiss">
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
        {metrics.map(([label, val, unit, cls]) => (
          <div key={label} className="bg-dark-bg/80 border border-dark-border/80 rounded-lg p-2.5 text-center">
            <span className="text-[10px] font-mono text-white/80 uppercase font-bold block">{label}</span>
            <span className={`text-base font-bold font-mono block mt-0.5 ${cls}`}>{val}</span>
            <span className="text-[9px] text-white/80 block">{unit}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function StationGrid({ stations }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {stations.map((station) => (
        <div key={station.station_code} className="bg-dark-surface/90 border border-dark-border rounded-xl p-5 shadow-lg space-y-4 hover:border-brand-500/40 transition-colors">
          <div className="flex items-start justify-between gap-3 border-b border-dark-border pb-3">
            <div>
              <h3 className="text-base font-bold text-white">{station.station_name}</h3>
              <div className="flex items-center gap-3 text-xs text-[#e5f3ed] mt-1">
                <span className="flex items-center gap-1 font-mono text-[11px] text-white">
                  <MapPin className="w-3 h-3 text-brand-400" aria-hidden="true" /> {station.lat}, {station.lon}
                </span>
                <span>•</span>
                <span className="text-white/80">{station.source}</span>
              </div>
            </div>
            <AQIBadge aqi={station.aqi} category={station.category} size="md" />
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
            {Object.entries(station.pollutants || {}).map(([pName, pObj]) => (
              <div key={pName} className="bg-dark-bg/70 border border-dark-border/70 rounded-lg p-2.5 text-center">
                <span className="text-[10px] font-mono text-white/80 uppercase font-bold block">{pName}</span>
                <span className="text-sm font-bold font-mono text-white block mt-0.5">{pObj.value !== null ? pObj.value : '--'}</span>
                <span className="text-[9px] text-white/80 block">{pObj.unit}</span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-dark-border/60 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-white font-medium">Dominant:</span>
              <span className="font-mono font-bold text-brand-400">{station.dominant_pollutant}</span>
            </div>
            <ConfidencePill level={station.confidence} />
          </div>
        </div>
      ))}
    </div>
  );
}
