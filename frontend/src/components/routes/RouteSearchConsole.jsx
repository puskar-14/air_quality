import React from 'react';
import { Search, MapPin, ArrowUpDown, Navigation, Sparkles } from 'lucide-react';

export const KHARAGPUR_PRESET_ROUTES = [
  { name: 'IIT Main Gate → Railway Junction', origin: { name: 'IIT Kharagpur Main Campus', lat: 22.3149, lon: 87.3105 }, dest: { name: 'Kharagpur Railway Junction', lat: 22.34, lon: 87.32 } },
  { name: 'Prembazar → Golbazar Market', origin: { name: 'Prembazar Market Hub', lat: 22.33, lon: 87.3 }, dest: { name: 'Golbazar Commercial Center', lat: 22.342, lon: 87.325 } },
  { name: 'Hijli Station → Nehru Museum', origin: { name: 'Hijli Railway Station', lat: 22.318, lon: 87.302 }, dest: { name: 'Nehru Museum of Science', lat: 22.32, lon: 87.312 } },
  { name: 'Puri Gate → Chhotelal More', origin: { name: 'Puri Gate Crossroad', lat: 22.332, lon: 87.318 }, dest: { name: 'Chhotelal More Junction', lat: 22.338, lon: 87.329 } },
];

function LocationInputField({
  id,
  label,
  dotClass,
  pinClass,
  value,
  placeholder,
  suggestions,
  showDropdown,
  badgeClass,
  onFocus,
  onChangeText,
  onClear,
  onSelectSuggestion,
}) {
  return (
    <div className="relative">
      <label htmlFor={id} className="text-[11px] font-bold text-white mb-1 flex items-center gap-1">
        <span className={`w-2 h-2 rounded-full ${dotClass}`} />
        {label}
      </label>
      <div className="flex items-center gap-2 bg-dark-bg border border-dark-border rounded-xl px-3 py-2.5 focus-within:border-brand-500 focus-within:ring-1 focus-within:ring-brand-500/30 transition-all shadow-inner">
        <MapPin className={`w-4 h-4 ${pinClass} shrink-0`} aria-hidden="true" />
        <input
          id={id}
          type="text"
          value={value}
          onChange={(e) => onChangeText(e.target.value)}
          onFocus={onFocus}
          placeholder={placeholder}
          className="w-full bg-transparent text-xs text-white placeholder:text-white/60 focus:outline-none font-medium"
        />
        {value && (
          <button type="button" onClick={onClear} aria-label={`Clear ${label}`} className="text-white/70 hover:text-white">
            <span className="text-xs" aria-hidden="true">✕</span>
          </button>
        )}
      </div>

      {showDropdown && suggestions.length > 0 && (
        <div role="listbox" aria-label={`${label} suggestions`} className="absolute top-full left-0 right-0 mt-1 bg-dark-surface border border-dark-border rounded-xl shadow-2xl z-[2000] overflow-hidden max-h-56 overflow-y-auto divide-y divide-dark-border/40 backdrop-blur-md">
          {suggestions.map((sug, i) => (
            <button
              key={i}
              type="button"
              role="option"
              onClick={() => onSelectSuggestion(sug)}
              className="w-full text-left p-2.5 hover:bg-brand-500/15 flex items-center justify-between text-xs transition-colors"
            >
              <div className="flex items-center gap-2">
                <MapPin className={`w-3.5 h-3.5 ${pinClass} shrink-0`} aria-hidden="true" />
                <div>
                  <div className="font-bold text-white">{sug.name}</div>
                  <div className="text-[10px] text-white/80">{sug.display_name || `${sug.lat?.toFixed(4)}, ${sug.lon?.toFixed(4)}`}</div>
                </div>
              </div>
              <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded bg-dark-bg border ${badgeClass}`}>Select</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function RouteSearchConsole({
  selectedCity,
  originText,
  setOriginText,
  destText,
  setDestText,
  originSuggestions,
  setOriginSuggestions,
  destSuggestions,
  setDestSuggestions,
  activeSearchTarget,
  setActiveSearchTarget,
  setOriginLocation,
  setDestLocation,
  handleSwap,
  executeRouteSearch,
  handleApplyPreset,
  loading,
}) {
  return (
    <div className="bg-dark-surface border border-dark-border rounded-xl p-4 sm:p-5 shadow-xl space-y-4">
      <div className="flex items-center justify-between border-b border-dark-border pb-2.5">
        <span className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
          <Search className="w-4 h-4 text-brand-400" aria-hidden="true" />
          Plan &amp; Search Route Corridor
        </span>
        <span className="text-[11px] text-white/80 font-medium">
          Active Focal Region: <strong className="text-white">{selectedCity}</strong>
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
        <div className="lg:col-span-5">
          <LocationInputField
            id="route-origin-input"
            label="Starting Point (Origin):"
            dotClass="bg-emerald-400"
            pinClass="text-emerald-400"
            badgeClass="text-emerald-400 border-emerald-500/30"
            value={originText}
            placeholder="Enter starting address, campus or landmark..."
            suggestions={originSuggestions}
            showDropdown={activeSearchTarget === 'origin'}
            onFocus={() => setActiveSearchTarget('origin')}
            onChangeText={(val) => { setOriginText(val); setActiveSearchTarget('origin'); }}
            onClear={() => { setOriginText(''); setOriginSuggestions([]); }}
            onSelectSuggestion={(sug) => {
              setOriginLocation({ name: sug.name, lat: sug.lat, lon: sug.lon });
              setOriginText(sug.name);
              setOriginSuggestions([]);
              setActiveSearchTarget(null);
            }}
          />
        </div>

        <div className="lg:col-span-1 flex justify-center">
          <button
            type="button"
            onClick={handleSwap}
            aria-label="Swap Origin and Destination"
            title="Swap Origin and Destination"
            className="p-2.5 rounded-xl bg-dark-bg border border-dark-border text-white hover:text-brand-300 hover:border-brand-500/50 transition-colors shadow-sm cursor-pointer"
          >
            <ArrowUpDown className="w-4 h-4 rotate-90 lg:rotate-0" aria-hidden="true" />
          </button>
        </div>

        <div className="lg:col-span-4">
          <LocationInputField
            id="route-dest-input"
            label="Ending Point (Destination):"
            dotClass="bg-rose-500"
            pinClass="text-rose-400"
            badgeClass="text-rose-400 border-rose-500/30"
            value={destText}
            placeholder="Enter destination station or landmark..."
            suggestions={destSuggestions}
            showDropdown={activeSearchTarget === 'dest'}
            onFocus={() => setActiveSearchTarget('dest')}
            onChangeText={(val) => { setDestText(val); setActiveSearchTarget('dest'); }}
            onClear={() => { setDestText(''); setDestSuggestions([]); }}
            onSelectSuggestion={(sug) => {
              setDestLocation({ name: sug.name, lat: sug.lat, lon: sug.lon });
              setDestText(sug.name);
              setDestSuggestions([]);
              setActiveSearchTarget(null);
            }}
          />
        </div>

        <div className="lg:col-span-2 pt-5">
          <button
            type="button"
            onClick={executeRouteSearch}
            className="w-full py-2.5 px-4 rounded-xl bg-brand-500 hover:bg-brand-400 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-brand-500/25 transition-all cursor-pointer"
          >
            {loading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Navigation className="w-4 h-4" aria-hidden="true" />}
            <span>Search Routes</span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs pt-1">
        <span className="text-white font-semibold whitespace-nowrap flex items-center gap-1 pr-1">
          <Sparkles className="w-3.5 h-3.5 text-brand-400" aria-hidden="true" /> Popular Routes:
        </span>
        {KHARAGPUR_PRESET_ROUTES.map((p, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleApplyPreset(p)}
            className="px-2.5 py-1 rounded-lg bg-dark-bg border border-dark-border text-white/90 hover:text-white hover:border-brand-500/50 hover:bg-dark-hover transition-all whitespace-nowrap font-medium"
          >
            {p.name}
          </button>
        ))}
      </div>
    </div>
  );
}
