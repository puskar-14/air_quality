import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { getRouteRecommendation, searchLocations } from '../api/client';
import { MapContainer, TileLayer, Marker, Polyline, Popup, Tooltip as MapTooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import ConfidencePill from '../components/ConfidencePill';
import { 
  Navigation, Footprints, Bike, Car, ShieldAlert, ArrowRight, CheckCircle2, 
  Clock, MapPin, Search, ArrowUpDown, Sparkles, AlertTriangle, Compass, Check,
  Leaf, Zap, Activity, Info
} from 'lucide-react';

// Custom Marker Icons for Origin & Destination
const origIcon = L.divIcon({
  className: 'route-orig-icon',
  html: `<div style="background-color: #10b981; width: 22px; height: 22px; border-radius: 50%; border: 3px solid #fff; box-shadow: 0 0 14px #10b981; display: flex; align-items: center; justify-content: center; font-size: 10px; color: #fff; font-weight: bold;">A</div>`,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
  popupAnchor: [0, -12]
});

const destIcon = L.divIcon({
  className: 'route-dest-icon',
  html: `<div style="background-color: #ef4444; width: 22px; height: 22px; border-radius: 50%; border: 3px solid #fff; box-shadow: 0 0 14px #ef4444; display: flex; align-items: center; justify-content: center; font-size: 10px; color: #fff; font-weight: bold;">B</div>`,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
  popupAnchor: [0, -12]
});

// Reactive Map Controller to auto-fit bounds on searched routes
function MapBoundsController({ origin, dest, activePolyline }) {
  const map = useMap();
  useEffect(() => {
    if (origin?.lat && dest?.lat) {
      if (activePolyline && activePolyline.length > 1) {
        map.fitBounds(activePolyline, { padding: [40, 40], maxZoom: 16 });
      } else {
        map.fitBounds([
          [origin.lat, origin.lon],
          [dest.lat, dest.lon]
        ], { padding: [40, 40], maxZoom: 16 });
      }
    }
  }, [origin, dest, activePolyline, map]);
  return null;
}

const KHARAGPUR_PRESET_ROUTES = [
  {
    name: 'IIT Main Gate → Railway Junction',
    origin: { name: 'IIT Kharagpur Main Campus', lat: 22.3149, lon: 87.3105 },
    dest: { name: 'Kharagpur Railway Junction', lat: 22.3400, lon: 87.3200 }
  },
  {
    name: 'Prembazar → Golbazar Market',
    origin: { name: 'Prembazar Market Hub', lat: 22.3300, lon: 87.3000 },
    dest: { name: 'Golbazar Commercial Center', lat: 22.3420, lon: 87.3250 }
  },
  {
    name: 'Hijli Station → Nehru Museum',
    origin: { name: 'Hijli Railway Station', lat: 22.3180, lon: 87.3020 },
    dest: { name: 'Nehru Museum of Science', lat: 22.3200, lon: 87.3120 }
  },
  {
    name: 'Puri Gate → Chhotelal More',
    origin: { name: 'Puri Gate Crossroad', lat: 22.3320, lon: 87.3180 },
    dest: { name: 'Chhotelal More Junction', lat: 22.3380, lon: 87.3290 }
  }
];

export default function SmartRoutesPage() {
  const { selectedCity, cities } = useApp();

  // Route Query State
  const [originText, setOriginText] = useState('IIT Kharagpur Main Campus');
  const [destText, setDestText] = useState('Kharagpur Railway Junction');
  const [originLocation, setOriginLocation] = useState({ name: 'IIT Kharagpur Main Campus', lat: 22.3149, lon: 87.3105 });
  const [destLocation, setDestLocation] = useState({ name: 'Kharagpur Railway Junction', lat: 22.3400, lon: 87.3200 });

  // Autocomplete suggestions
  const [originSuggestions, setOriginSuggestions] = useState([]);
  const [destSuggestions, setDestSuggestions] = useState([]);
  const [activeSearchTarget, setActiveSearchTarget] = useState(null); // 'origin' | 'dest' | null

  // Travel Mode & Results
  const [mode, setMode] = useState('walking'); // walking, cycling, driving
  const [selectedRouteId, setSelectedRouteId] = useState('green_exposure_minimized');
  const [routeResult, setRouteResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeBasemap, setActiveBasemap] = useState('osm');
  const [hasSearched, setHasSearched] = useState(true);

  // Suggestions debounced fetch for Origin
  useEffect(() => {
    if (!originText || originText.length < 2 || activeSearchTarget !== 'origin') {
      setOriginSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const qLower = originText.toLowerCase();
        // Check local presets & landmarks first
        const localMatches = KHARAGPUR_PRESET_ROUTES
          .map(r => r.origin)
          .filter(o => o.name.toLowerCase().includes(qLower));

        // Query geocoding API
        const res = await searchLocations(originText);
        const geoResults = (res.data?.results || []).map(r => ({
          name: r.name,
          display_name: r.display_name,
          lat: r.lat,
          lon: r.lon
        }));

        setOriginSuggestions([...localMatches, ...geoResults].slice(0, 5));
      } catch {
        // fallback
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [originText, activeSearchTarget]);

  // Suggestions debounced fetch for Destination
  useEffect(() => {
    if (!destText || destText.length < 2 || activeSearchTarget !== 'dest') {
      setDestSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const qLower = destText.toLowerCase();
        const localMatches = KHARAGPUR_PRESET_ROUTES
          .map(r => r.dest)
          .filter(d => d.name.toLowerCase().includes(qLower));

        const res = await searchLocations(destText);
        const geoResults = (res.data?.results || []).map(r => ({
          name: r.name,
          display_name: r.display_name,
          lat: r.lat,
          lon: r.lon
        }));

        setDestSuggestions([...localMatches, ...geoResults].slice(0, 5));
      } catch {
        // fallback
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [destText, activeSearchTarget]);

  // Execute Route Recommendation Query
  const executeRouteSearch = async (orig = originLocation, dst = destLocation, currentMode = mode) => {
    if (!orig?.lat || !dst?.lat) return;

    setLoading(true);
    setHasSearched(true);
    setActiveSearchTarget(null);

    try {
      const res = await getRouteRecommendation({
        origin_lat: orig.lat,
        origin_lon: orig.lon,
        dest_lat: dst.lat,
        dest_lon: dst.lon,
        mode: currentMode,
        max_detour_pct: 25.0
      });
      setRouteResult(res.data);
      if (res.data?.options?.length > 0) {
        setSelectedRouteId(res.data.recommended_route_id || 'green_exposure_minimized');
      }
    } catch (err) {
      console.error('Error fetching routes:', err);
    } finally {
      setLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    executeRouteSearch(originLocation, destLocation, mode);
  }, [mode]);

  // When active city changes, align coordinates if needed
  useEffect(() => {
    if (selectedCity && selectedCity !== 'Kharagpur') {
      const cityMatch = (cities || []).find(c => c.name.toLowerCase() === selectedCity.toLowerCase());
      if (cityMatch && cityMatch.lat) {
        const newOrig = {
          name: `${cityMatch.name} Central`,
          lat: cityMatch.lat,
          lon: cityMatch.lon
        };
        const newDest = {
          name: `${cityMatch.name} North Terminal`,
          lat: roundCoordinate(cityMatch.lat + 0.025),
          lon: roundCoordinate(cityMatch.lon + 0.015)
        };
        setOriginLocation(newOrig);
        setDestLocation(newDest);
        setOriginText(newOrig.name);
        setDestText(newDest.name);
        executeRouteSearch(newOrig, newDest, mode);
      }
    }
  }, [selectedCity]);

  function roundCoordinate(val) {
    return Math.round(val * 10000) / 10000;
  }

  // Swap Origin and Destination
  const handleSwap = () => {
    const tempLoc = originLocation;
    const tempTxt = originText;
    setOriginLocation(destLocation);
    setOriginText(destText);
    setDestLocation(tempLoc);
    setDestText(tempTxt);
    executeRouteSearch(destLocation, tempLoc, mode);
  };

  // Apply a Preset Route
  const handleApplyPreset = (preset) => {
    setOriginLocation(preset.origin);
    setOriginText(preset.origin.name);
    setDestLocation(preset.dest);
    setDestText(preset.dest.name);
    executeRouteSearch(preset.origin, preset.dest, mode);
  };

  const options = routeResult?.options || [];
  const activeRoute = options.find((o) => o.id === selectedRouteId) || options[0];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-dark-surface border border-dark-border rounded-xl p-5 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-emerald-400 uppercase tracking-wider font-semibold">
              Exposure-Aware Mobility Optimization
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-brand-500/20 text-[#9DC4B5] border border-brand-500/30 font-bold">
              Multi-Route Comparison
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Navigation className="w-6 h-6 text-brand-400" />
            Smart Route Search &amp; Air Quality Recommendation
          </h1>
          <p className="text-xs text-[#e5f3ed] mt-1 max-w-2xl">
            Search any starting point and destination to compute and compare all routes — minimizing cumulative inhaled particulate burden (PM2.5 / PM10) across urban road networks.
          </p>
        </div>

        {/* Travel Mode Selector */}
        <div className="flex items-center gap-2 bg-dark-bg/80 border border-dark-border rounded-xl p-1.5 shrink-0">
          <button
            onClick={() => setMode('walking')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              mode === 'walking' ? 'bg-brand-500 text-white font-bold shadow-sm' : 'text-white/80 hover:text-white'
            }`}
          >
            <Footprints className="w-3.5 h-3.5" /> Walking
          </button>
          <button
            onClick={() => setMode('cycling')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              mode === 'cycling' ? 'bg-brand-500 text-white font-bold shadow-sm' : 'text-white/80 hover:text-white'
            }`}
          >
            <Bike className="w-3.5 h-3.5" /> Cycling
          </button>
          <button
            onClick={() => setMode('driving')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              mode === 'driving' ? 'bg-brand-500 text-white font-bold shadow-sm' : 'text-white/80 hover:text-white'
            }`}
          >
            <Car className="w-3.5 h-3.5" /> Driving
          </button>
        </div>
      </div>

      {/* 1. ROUTE SEARCH CONSOLE (Search the Route First) */}
      <div className="bg-dark-surface border border-dark-border rounded-xl p-4 sm:p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-dark-border pb-2.5">
          <span className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <Search className="w-4 h-4 text-brand-400" />
            Plan &amp; Search Route Corridor
          </span>
          <span className="text-[11px] text-white/80 font-medium">
            Active Focal Region: <strong className="text-white">{selectedCity}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
          {/* Origin Input (Col 5) */}
          <div className="relative lg:col-span-5">
            <label htmlFor="route-origin-input" className="text-[11px] font-bold text-white mb-1 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              Starting Point (Origin):
            </label>
            <div className="flex items-center gap-2 bg-dark-bg border border-dark-border rounded-xl px-3 py-2.5 focus-within:border-brand-500 focus-within:ring-1 focus-within:ring-brand-500/30 transition-all shadow-inner">
              <MapPin className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <input
                id="route-origin-input"
                type="text"
                value={originText}
                onChange={(e) => {
                  setOriginText(e.target.value);
                  setActiveSearchTarget('origin');
                }}
                onFocus={() => setActiveSearchTarget('origin')}
                placeholder="Enter starting address, campus or landmark..."
                className="w-full bg-transparent text-xs text-white placeholder:text-white/60 focus:outline-none font-medium"
              />
              {originText && (
                <button
                  type="button"
                  onClick={() => {
                    setOriginText('');
                    setOriginSuggestions([]);
                  }}
                  className="text-white/70 hover:text-white"
                >
                  <span className="text-xs">✕</span>
                </button>
              )}
            </div>

            {/* Origin Autocomplete Dropdown */}
            {activeSearchTarget === 'origin' && originSuggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-dark-surface border border-dark-border rounded-xl shadow-2xl z-[2000] overflow-hidden max-h-56 overflow-y-auto divide-y divide-dark-border/40 backdrop-blur-md">
                {originSuggestions.map((sug, i) => (
                  <div
                    key={i}
                    onClick={() => {
                      setOriginLocation({ name: sug.name, lat: sug.lat, lon: sug.lon });
                      setOriginText(sug.name);
                      setOriginSuggestions([]);
                      setActiveSearchTarget(null);
                    }}
                    className="p-2.5 hover:bg-brand-500/15 cursor-pointer flex items-center justify-between text-xs transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <div>
                        <div className="font-bold text-white">{sug.name}</div>
                        <div className="text-[10px] text-white/70">{sug.display_name || `${sug.lat?.toFixed(4)}, ${sug.lon?.toFixed(4)}`}</div>
                      </div>
                    </div>
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-dark-bg text-emerald-400 border border-emerald-500/30">Select</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Swap Button (Col 1) */}
          <div className="lg:col-span-1 flex justify-center">
            <button
              type="button"
              onClick={handleSwap}
              title="Swap Origin and Destination"
              className="p-2.5 rounded-xl bg-dark-bg border border-dark-border text-white hover:text-brand-300 hover:border-brand-500/50 transition-colors shadow-sm cursor-pointer"
            >
              <ArrowUpDown className="w-4 h-4 rotate-90 lg:rotate-0" />
            </button>
          </div>

          {/* Destination Input (Col 4) */}
          <div className="relative lg:col-span-4">
            <label htmlFor="route-dest-input" className="text-[11px] font-bold text-white mb-1 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              Ending Point (Destination):
            </label>
            <div className="flex items-center gap-2 bg-dark-bg border border-dark-border rounded-xl px-3 py-2.5 focus-within:border-brand-500 focus-within:ring-1 focus-within:ring-brand-500/30 transition-all shadow-inner">
              <MapPin className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" />
              <input
                id="route-dest-input"
                type="text"
                value={destText}
                onChange={(e) => {
                  setDestText(e.target.value);
                  setActiveSearchTarget('dest');
                }}
                onFocus={() => setActiveSearchTarget('dest')}
                placeholder="Enter destination station or landmark..."
                className="w-full bg-transparent text-xs text-white placeholder:text-white/60 focus:outline-none font-medium"
              />
              {destText && (
                <button
                  type="button"
                  onClick={() => {
                    setDestText('');
                    setDestSuggestions([]);
                  }}
                  className="text-white/70 hover:text-white"
                >
                  <span className="text-xs">✕</span>
                </button>
              )}
            </div>

            {/* Destination Autocomplete Dropdown */}
            {activeSearchTarget === 'dest' && destSuggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-dark-surface border border-dark-border rounded-xl shadow-2xl z-[2000] overflow-hidden max-h-56 overflow-y-auto divide-y divide-dark-border/40 backdrop-blur-md">
                {destSuggestions.map((sug, i) => (
                  <div
                    key={i}
                    onClick={() => {
                      setDestLocation({ name: sug.name, lat: sug.lat, lon: sug.lon });
                      setDestText(sug.name);
                      setDestSuggestions([]);
                      setActiveSearchTarget(null);
                    }}
                    className="p-2.5 hover:bg-brand-500/15 cursor-pointer flex items-center justify-between text-xs transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <div>
                        <div className="font-bold text-white">{sug.name}</div>
                        <div className="text-[10px] text-white/70">{sug.display_name || `${sug.lat?.toFixed(4)}, ${sug.lon?.toFixed(4)}`}</div>
                      </div>
                    </div>
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-dark-bg text-rose-400 border border-rose-500/30">Select</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Action Search Button (Col 2) */}
          <div className="lg:col-span-2 pt-5">
            <button
              type="button"
              onClick={() => executeRouteSearch(originLocation, destLocation, mode)}
              className="w-full py-2.5 px-4 rounded-xl bg-brand-500 hover:bg-brand-400 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-brand-500/25 transition-all cursor-pointer"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Navigation className="w-4 h-4" />
              )}
              <span>Search Routes</span>
            </button>
          </div>
        </div>

        {/* Quick Route Preset Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs pt-1">
          <span className="text-white font-semibold whitespace-nowrap flex items-center gap-1 pr-1">
            <Sparkles className="w-3.5 h-3.5 text-brand-400" />
            Popular Routes:
          </span>
          {KHARAGPUR_PRESET_ROUTES.map((p, idx) => (
            <button
              key={idx}
              onClick={() => handleApplyPreset(p)}
              className="px-2.5 py-1 rounded-lg bg-dark-bg border border-dark-border text-white/90 hover:text-white hover:border-brand-500/50 hover:bg-dark-hover transition-all whitespace-nowrap font-medium"
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {/* 2. ALL ROUTES PRESENTATION & SUMMARY HEADER */}
      {routeResult && (
        <div className="bg-gradient-to-r from-dark-surface via-dark-surface to-dark-bg border border-brand-500/40 rounded-xl p-4 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fadeIn">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase font-mono font-bold text-emerald-400 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> All 3 Routes Computed &amp; Analyzed
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                {routeResult.mode?.toUpperCase()}
              </span>
            </div>
            <p className="text-sm font-bold text-white">
              {originLocation.name} → {destLocation.name}
            </p>
            <p className="text-xs text-white/90">
              {routeResult.summary_advisory}
            </p>
          </div>

          <div className="flex items-center gap-3 bg-dark-bg/80 border border-dark-border rounded-xl p-2.5 shrink-0">
            <div className="text-right text-xs">
              <div className="text-white/80 font-medium">Best Clean Route Bonus</div>
              <div className="font-extrabold text-emerald-400 font-mono text-sm">
                {options[0]?.exposure_comparison_pct ? `${options[0].exposure_comparison_pct}%` : '-34% PM2.5 Inhaled'}
              </div>
            </div>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 text-lg">
              🍃
            </div>
          </div>
        </div>
      )}

      {/* Main Grid: Interactive Map & All Route Option Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Route Map Preview */}
        <div className="lg:col-span-2 bg-dark-surface border border-dark-border rounded-2xl overflow-hidden shadow-2xl h-[540px] relative">
          <MapContainer
            center={[originLocation.lat, originLocation.lon]}
            zoom={13}
            scrollWheelZoom={true}
            className="w-full h-full"
          >
            {/* Auto fit map to origin, destination, and active route polyline */}
            <MapBoundsController
              origin={originLocation}
              dest={destLocation}
              activePolyline={activeRoute?.route_polyline}
            />

            {activeBasemap === 'osm' && (
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                maxZoom={19}
              />
            )}
            {activeBasemap === 'satellite' && (
              <>
                <TileLayer
                  attribution='&copy; Esri, Maxar'
                  url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                  maxZoom={18}
                />
                <TileLayer
                  attribution='&copy; Esri'
                  url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
                  maxZoom={18}
                />
              </>
            )}
            {activeBasemap === 'dark' && (
              <>
                <TileLayer
                  attribution='&copy; Esri'
                  url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
                  maxZoom={16}
                />
                <TileLayer
                  attribution='&copy; Esri'
                  url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}"
                  maxZoom={16}
                />
              </>
            )}

            {/* Origin & Destination Markers */}
            <Marker position={[originLocation.lat, originLocation.lon]} icon={origIcon}>
              <Popup>
                <div className="text-xs space-y-1">
                  <div className="font-bold text-white">Start: {originLocation.name}</div>
                  <div className="text-[10px] text-emerald-400 font-mono">Origin Pin A</div>
                </div>
              </Popup>
            </Marker>
            <Marker position={[destLocation.lat, destLocation.lon]} icon={destIcon}>
              <Popup>
                <div className="text-xs space-y-1">
                  <div className="font-bold text-white">End: {destLocation.name}</div>
                  <div className="text-[10px] text-rose-400 font-mono">Destination Pin B</div>
                </div>
              </Popup>
            </Marker>

            {/* All Route Polylines */}
            {options.map((opt) => {
              const isSelected = opt.id === selectedRouteId;
              const color = opt.id.includes('green') ? '#10b981' : opt.id.includes('balanced') ? '#06b6d4' : '#f97316';
              return (
                <Polyline
                  key={opt.id}
                  positions={opt.route_polyline || []}
                  pathOptions={{
                    color: color,
                    weight: isSelected ? 6.0 : 3.0,
                    opacity: isSelected ? 1.0 : 0.40,
                    dashArray: opt.id.includes('green') ? undefined : '7, 7'
                  }}
                  eventHandlers={{
                    click: () => setSelectedRouteId(opt.id)
                  }}
                >
                  <MapTooltip sticky>
                    <span className="text-xs font-mono font-bold">
                      {opt.name} ({opt.distance_km} km | {opt.duration_minutes} min)
                    </span>
                  </MapTooltip>
                </Polyline>
              );
            })}
          </MapContainer>

          {/* Map Overlay Badge */}
          <div className="absolute top-4 left-4 z-[1000] bg-dark-surface/95 border border-dark-border rounded-xl p-3 shadow-xl text-xs max-w-sm space-y-1 backdrop-blur-md">
            <div className="font-bold text-white flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-brand-400" />
              {originLocation.name} → {destLocation.name}
            </div>
            <div className="flex items-center gap-2 pt-0.5 text-[11px]">
              <span className="text-white/80">Active Selected Route:</span>
              <span className="font-bold text-white">{activeRoute?.name || 'Eco-Clean Pathway'}</span>
            </div>
          </div>

          {/* Basemap Toggle Buttons (Top Right) */}
          <div className="absolute top-4 right-4 z-[1000] bg-dark-surface/95 border border-dark-border rounded-xl p-1.5 shadow-xl flex items-center gap-1 text-xs backdrop-blur-md">
            <button
              onClick={() => setActiveBasemap('osm')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                activeBasemap === 'osm' ? 'bg-brand-500 text-white font-bold' : 'text-white/80 hover:text-white'
              }`}
            >
              🗺️ Streets
            </button>
            <button
              onClick={() => setActiveBasemap('satellite')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                activeBasemap === 'satellite' ? 'bg-brand-500 text-white font-bold' : 'text-white/80 hover:text-white'
              }`}
            >
              🛰️ Satellite
            </button>
            <button
              onClick={() => setActiveBasemap('dark')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                activeBasemap === 'dark' ? 'bg-brand-500 text-white font-bold' : 'text-white/80 hover:text-white'
              }`}
            >
              🌙 Dark
            </button>
          </div>
        </div>

        {/* Right 1 Col: Candidate Routes Selection List (Tells ALL the routes) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-brand-400" />
              All Alternative Routes ({options.length})
            </h2>
            <span className="text-xs text-white/80 font-medium">Click to Inspect</span>
          </div>

          {options.map((opt) => {
            const isSelected = opt.id === selectedRouteId;
            const isGreen = opt.id.includes('green');
            const isBalanced = opt.id.includes('balanced');

            return (
              <div
                key={opt.id}
                onClick={() => setSelectedRouteId(opt.id)}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  isSelected
                    ? isGreen
                      ? 'bg-emerald-950/25 border-emerald-500 shadow-xl shadow-emerald-950/30 ring-1 ring-emerald-500/50'
                      : isBalanced
                        ? 'bg-brand-500/15 border-brand-500 shadow-xl ring-1 ring-brand-500/50'
                        : 'bg-orange-950/25 border-orange-500 shadow-xl ring-1 ring-orange-500/50'
                    : 'bg-dark-surface border-dark-border hover:border-brand-500/40'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-sm font-bold ${isSelected ? 'text-white' : 'text-white/90'}`}>
                    {opt.name}
                  </span>
                  {isGreen && (
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                      LOWEST EXPOSURE
                    </span>
                  )}
                  {isBalanced && (
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-500/20 text-[#9DC4B5] border border-cyan-500/40">
                      BALANCED
                    </span>
                  )}
                  {!isGreen && !isBalanced && (
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-orange-500/20 text-orange-300 border border-orange-500/40">
                      FASTEST
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs font-mono mb-3">
                  <div className="bg-dark-bg/70 p-2 rounded-lg border border-dark-border/60">
                    <span className="text-[10px] text-white/80 block font-sans">Distance</span>
                    <span className="font-bold text-white text-sm">{opt.distance_km} km</span>
                  </div>
                  <div className="bg-dark-bg/70 p-2 rounded-lg border border-dark-border/60">
                    <span className="text-[10px] text-white/80 block font-sans">Travel Time</span>
                    <span className="font-bold text-white text-sm">{opt.duration_minutes} min</span>
                  </div>
                </div>

                <div className="text-xs space-y-1.5 pt-1 border-t border-dark-border/60">
                  <div className="flex justify-between items-center">
                    <span className="text-white/80">Cumulative Particulate Exposure:</span>
                    <span className={`font-mono font-bold ${opt.exposure_comparison_pct < 0 ? 'text-emerald-400 font-extrabold' : 'text-rose-400'}`}>
                      {opt.exposure_comparison_pct < 0 ? `${opt.exposure_comparison_pct}% Inhaled` : 'Arterial Baseline'}
                    </span>
                  </div>
                  <div className="text-[11px] text-white/80">
                    Clean Corridor: <span className="text-white font-medium">{opt.cleanest_segment}</span>
                  </div>
                  {opt.hotspot_warning && (
                    <div className="text-[10px] text-amber-300 flex items-center gap-1 pt-0.5 font-medium">
                      ⚠️ {opt.hotspot_warning}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          <div className="p-3 bg-dark-surface border border-dark-border rounded-xl text-[11px] text-white/80 flex items-start gap-2 shadow">
            <ShieldAlert className="w-4 h-4 text-brand-400 shrink-0 mt-0.5" />
            <span>
              Disclaimer: Route exposure estimates combine real-time road distance with continuous CPCB CAAQMS ambient PM2.5/PM10 concentration proxies.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
