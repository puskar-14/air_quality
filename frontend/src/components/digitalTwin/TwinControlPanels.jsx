import React from 'react';
import {
  Search, X, MapPin, ChevronRight, Flag, Navigation, Play, Pause, RotateCcw, Sparkles, Info,
} from 'lucide-react';
import { KHARAGPUR_LANDMARKS, getAQIColor } from './twinConstants';

export function TwinSearchAndNav({
  searchQuery,
  setSearchQuery,
  searchResults,
  isSearching,
  searchDropdownOpen,
  setSearchDropdownOpen,
  clearSearch,
  handleSelectLocation,
  states,
  selectedState,
  handleStateFilterClick,
  filteredCities,
  selectedCity,
  setSelectedCity,
  selectedLandmark,
  handleFlyToLandmark,
}) {
  return (
    <div className="bg-dark-surface/95 border border-dark-border rounded-xl p-3.5 shadow-lg space-y-3">
      <div className="relative">
        <div className="flex items-center gap-2 bg-dark-bg border border-dark-border rounded-xl px-3.5 py-2 focus-within:border-brand-500 focus-within:ring-1 focus-within:ring-brand-500/30 transition-all shadow-inner">
          <Search className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
          <input
            type="text"
            aria-label="Search any city, district, town or area globally"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => { if (searchResults.length > 0) setSearchDropdownOpen(true); }}
            placeholder="Search any city, district, town or area globally (e.g., Kolkata, Delhi, Haldia, Mumbai, Paris)..."
            className="w-full bg-transparent text-sm text-white placeholder:text-white/60 focus:outline-none"
          />
          {isSearching && <div className="w-4 h-4 border-2 border-brand-500 border-t-transparent rounded-full animate-spin shrink-0" />}
          {searchQuery && (
            <button type="button" onClick={clearSearch} aria-label="Clear location search" className="text-slate-300 hover:text-white p-0.5 rounded">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {searchDropdownOpen && searchResults.length > 0 && (
          <div role="listbox" aria-label="Matching locations" className="absolute top-full left-0 right-0 mt-1.5 bg-dark-surface border border-dark-border rounded-xl shadow-2xl z-[2000] overflow-hidden max-h-72 overflow-y-auto divide-y divide-dark-border/40 backdrop-blur-md">
            {searchResults.map((item, idx) => (
              <button
                key={idx}
                type="button"
                role="option"
                onClick={() => handleSelectLocation(item)}
                className="w-full text-left px-4 py-3 hover:bg-brand-500/10 flex items-center justify-between transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <MapPin className="w-4 h-4 text-brand-400 group-hover:scale-110 transition-transform" aria-hidden="true" />
                  <div>
                    <div className="text-sm font-semibold text-white group-hover:text-[#9DC4B5]">{item.name}</div>
                    <div className="text-xs text-slate-300">{item.display_name}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono text-slate-300">{item.lat.toFixed(2)}°, {item.lon.toFixed(2)}°</span>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#9DC4B5]" aria-hidden="true" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
        <span className="text-white font-semibold whitespace-nowrap flex items-center gap-1 pr-1">
          <Flag className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" /> States &amp; UTs:
        </span>
        {(states || []).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => handleStateFilterClick(st)}
            className={`px-2.5 py-1 rounded-lg whitespace-nowrap transition-all border ${
              selectedState === st
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-sm font-semibold'
                : 'bg-dark-bg border-dark-border text-white/90 hover:text-white hover:border-slate-500'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
        <span className="text-white font-semibold whitespace-nowrap flex items-center gap-1 pr-1">
          <MapPin className="w-3.5 h-3.5 text-brand-400" aria-hidden="true" /> Cities ({filteredCities.length}):
        </span>
        {filteredCities.slice(0, 16).map((c) => (
          <button
            key={c.name}
            type="button"
            onClick={() => setSelectedCity(c.name)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg whitespace-nowrap transition-all border ${
              selectedCity === c.name
                ? 'bg-brand-500/25 text-white border-brand-500/50 shadow-sm font-semibold'
                : 'bg-dark-bg border-dark-border text-white/90 hover:text-white hover:border-slate-500 hover:bg-dark-surface'
            }`}
          >
            <span>{c.name}</span>
            <span className="px-1 py-0.2 rounded text-[9px] font-mono text-white font-bold" style={{ backgroundColor: getAQIColor(c.current_aqi || 100) }}>
              {Math.round(c.current_aqi || 100)}
            </span>
          </button>
        ))}
      </div>

      {selectedCity === 'Kharagpur' && (
        <div className="pt-2 border-t border-dark-border/40 flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
          <span className="text-slate-300 font-semibold whitespace-nowrap flex items-center gap-1 pr-1">
            <Navigation className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" /> Kharagpur Nodes:
          </span>
          {KHARAGPUR_LANDMARKS.map((lm) => (
            <button
              key={lm.id}
              type="button"
              onClick={() => handleFlyToLandmark(lm)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg whitespace-nowrap transition-all border ${
                selectedLandmark?.id === lm.id
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-sm font-semibold'
                  : 'bg-dark-bg border-dark-border text-slate-300 hover:text-white hover:border-slate-500'
              }`}
            >
              <span aria-hidden="true">{lm.icon}</span>
              <span>{lm.shortName}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function TwinInspectedPanel({ inspectedArea, setInspectedArea, handleSetAsActiveCity, selectedLandmark, setSelectedLandmark, timeScale }) {
  if (inspectedArea) {
    return (
      <div className="bg-gradient-to-r from-dark-surface via-dark-surface to-dark-bg border border-brand-500/40 rounded-xl p-4 shadow-2xl animate-fadeIn space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-dark-border pb-3">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-xl bg-brand-500/15 border border-brand-500/30 flex items-center justify-center text-2xl shrink-0" aria-hidden="true">📍</div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white">{inspectedArea.location.name}</h2>
                <span className="text-xs px-2.5 py-0.5 rounded-full font-bold text-white shadow-sm" style={{ backgroundColor: getAQIColor(inspectedArea.aqi) }}>
                  AQI {inspectedArea.aqi} • {inspectedArea.category}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">{inspectedArea.location.display_name}</p>
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-300 mt-1">
                <span>GPS: {inspectedArea.location.lat.toFixed(4)}° N, {inspectedArea.location.lon.toFixed(4)}° E</span>
                <span>•</span>
                <span>Reporting Station: {inspectedArea.station_info?.station_name}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSetAsActiveCity}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 hover:from-brand-500 hover:to-brand-400 text-white text-xs font-semibold shadow-lg transition-all"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Set as Active Focal City</span>
            </button>
            <button
              type="button"
              onClick={() => setInspectedArea(null)}
              aria-label="Close location inspector"
              className="p-2 rounded-xl hover:bg-dark-bg text-slate-300 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-1">
          {[
            ['PM2.5', `${inspectedArea.pollutants?.pm25?.value}`, 'µg/m³', 'text-white'],
            ['PM10', `${inspectedArea.pollutants?.pm10?.value}`, 'µg/m³', 'text-white'],
            ['NO2', `${inspectedArea.pollutants?.no2?.value}`, 'µg/m³', 'text-white'],
            ['SO2', `${inspectedArea.pollutants?.so2?.value}`, 'µg/m³', 'text-white'],
            ['Temperature', `${inspectedArea.weather?.temperature}°C`, '', 'text-amber-300'],
            ['Wind Vector', `${inspectedArea.weather?.wind_speed}`, 'km/h', 'text-emerald-300'],
          ].map(([label, val, unit, cls]) => (
            <div key={label} className="bg-dark-bg/60 border border-dark-border/60 rounded-xl p-2.5 text-center">
              <div className="text-[10px] text-white/90 uppercase font-bold">{label}</div>
              <div className={`text-base font-bold font-mono ${cls}`}>
                {val} {unit && <span className="text-[10px] font-normal text-white/80">{unit}</span>}
              </div>
            </div>
          ))}
        </div>

        <div className="bg-brand-500/10 border border-brand-500/20 rounded-xl p-2.5 flex items-start gap-2.5 text-xs">
          <Info className="w-4 h-4 text-brand-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <span className="font-semibold text-white">CPCB Health Guidance for {inspectedArea.location.name}: </span>
            <span className="text-white font-medium">{inspectedArea.health_advisory?.general}</span>
          </div>
        </div>
      </div>
    );
  }

  if (!selectedLandmark) return null;

  const estAqi = Math.round((selectedLandmark.baselineAqi || 100) * timeScale);
  return (
    <div className="bg-dark-surface border border-brand-500/30 rounded-xl p-4 shadow-xl animate-fadeIn">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-500/15 border border-brand-500/30 flex items-center justify-center text-xl shrink-0" aria-hidden="true">
            {selectedLandmark.icon}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white">{selectedLandmark.name}</h2>
              <span className="text-xs px-2 py-0.5 rounded bg-brand-500/20 text-brand-300 border border-brand-500/30 font-semibold">{selectedLandmark.category}</span>
            </div>
            <p className="text-xs text-slate-300 mt-1">{selectedLandmark.desc}</p>
            <div className="text-[11px] font-mono text-slate-300 mt-1">
              GPS: <span className="text-[#9DC4B5]">{selectedLandmark.lat.toFixed(4)}° N, {selectedLandmark.lon.toFixed(4)}° E</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right">
            <div className="text-[10px] text-slate-300 uppercase tracking-wider font-semibold">Estimated AQI</div>
            <div className="text-xl font-bold font-mono" style={{ color: getAQIColor(estAqi) }}>{estAqi}</div>
          </div>
          <button type="button" onClick={() => setSelectedLandmark(null)} aria-label="Close landmark details" className="p-1 rounded-lg hover:bg-dark-bg text-slate-300 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function TwinPlaybackBar({
  isPlaying,
  setIsPlaying,
  historyData,
  selectedPlaybackIndex,
  setSelectedPlaybackIndex,
  isPlaybackLive,
  currentPlayback,
  activeWindDir,
  activeWindSpeed,
}) {
  const ticks = [
    { label: '24h Ago', hours: 24 },
    { label: '18h Ago', hours: 18 },
    { label: '12h Ago', hours: 12 },
    { label: '6h Ago', hours: 6 },
    { label: '3h Ago', hours: 3 },
    { label: 'Now (Live)', hours: 0 },
  ];

  return (
    <div className="bg-dark-surface border border-dark-border rounded-xl p-4 shadow-lg space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsPlaying(!isPlaying)}
            aria-label={isPlaying ? 'Pause temporal playback' : 'Play 24-hour temporal playback'}
            className="p-2.5 rounded-xl bg-brand-500 text-white hover:bg-brand-400 transition-colors shadow-md cursor-pointer"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>
          <button
            type="button"
            onClick={() => setSelectedPlaybackIndex(Math.max(0, historyData.length - 1))}
            aria-label="Reset playback to live telemetry"
            className="p-2.5 rounded-xl bg-dark-bg border border-dark-border text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <div>
            <div className="text-xs font-semibold text-white flex items-center gap-2">
              <span>24-Hour Verified Atmospheric Hindcast Playback</span>
              <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono border ${
                isPlaybackLive ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
              }`}>
                {isPlaybackLive ? 'LIVE' : `${currentPlayback.hours_ago || (historyData.length - 1 - selectedPlaybackIndex)}h AGO`}
              </span>
            </div>
            <div className="text-[11px] text-white/90">
              Timestamp: <span className="font-mono text-[#9DC4B5] font-bold">{currentPlayback.display_time || '--:--'}</span> | Average AQI: <span className="font-mono text-white font-bold">{currentPlayback.aqi || '--'}</span> | Wind: <span className="font-mono text-white">{activeWindDir}° @ {activeWindSpeed} km/h</span>
            </div>
          </div>
        </div>
        <div className="text-right text-xs">
          <span className="text-white font-medium">Slice: </span>
          <span className="font-mono font-bold text-white">{selectedPlaybackIndex + 1} / {historyData.length}</span>
        </div>
      </div>

      <input
        type="range"
        aria-label="Historical playback timeline slider"
        min="0"
        max={Math.max(0, historyData.length - 1)}
        value={selectedPlaybackIndex}
        onChange={(e) => setSelectedPlaybackIndex(Number(e.target.value))}
        className="w-full h-2.5 bg-dark-bg rounded-lg appearance-none cursor-pointer accent-brand-500"
      />

      <div className="flex justify-between items-center text-xs font-mono text-white/90 pt-1">
        {ticks.map((tick) => {
          const matchingIndex = historyData.findIndex((h) => h.hours_ago === tick.hours);
          const resolvedIndex = matchingIndex !== -1 ? matchingIndex : Math.max(0, historyData.length - 1 - tick.hours);
          return (
            <button
              key={tick.label}
              type="button"
              onClick={() => setSelectedPlaybackIndex(resolvedIndex)}
              className={`px-2 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                selectedPlaybackIndex === resolvedIndex ? 'bg-brand-500 text-white font-bold shadow-md scale-105' : 'hover:text-white hover:bg-dark-bg text-white/85'
              }`}
            >
              {tick.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
