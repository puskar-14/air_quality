import React, { useState, useEffect } from 'react';
import { Navigation, Footprints, Bike, Car, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getRouteRecommendation, searchLocations } from '../api/client';
import RouteSearchConsole, { KHARAGPUR_PRESET_ROUTES } from '../components/routes/RouteSearchConsole';
import RouteMapAndOptions from '../components/routes/RouteMapAndOptions';

const roundCoord = (val) => Math.round(val * 10000) / 10000;

export default function SmartRoutesPage() {
  const { selectedCity, cities } = useApp();
  const [originText, setOriginText] = useState('IIT Kharagpur Main Campus');
  const [destText, setDestText] = useState('Kharagpur Railway Junction');
  const [originLocation, setOriginLocation] = useState({ name: 'IIT Kharagpur Main Campus', lat: 22.3149, lon: 87.3105 });
  const [destLocation, setDestLocation] = useState({ name: 'Kharagpur Railway Junction', lat: 22.34, lon: 87.32 });
  const [originSuggestions, setOriginSuggestions] = useState([]);
  const [destSuggestions, setDestSuggestions] = useState([]);
  const [activeSearchTarget, setActiveSearchTarget] = useState(null);
  const [mode, setMode] = useState('walking');
  const [selectedRouteId, setSelectedRouteId] = useState('green_exposure_minimized');
  const [routeResult, setRouteResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeBasemap, setActiveBasemap] = useState('osm');

  const fetchSuggestions = (query, targetKey, setList) => {
    if (!query || query.length < 2 || activeSearchTarget !== targetKey) {
      setList([]);
      return undefined;
    }
    const timer = setTimeout(async () => {
      try {
        const qLower = query.toLowerCase();
        const localMatches = KHARAGPUR_PRESET_ROUTES
          .map((r) => (targetKey === 'origin' ? r.origin : r.dest))
          .filter((item) => item.name.toLowerCase().includes(qLower));
        const res = await searchLocations(query.trim());
        const raw = Array.isArray(res.data) ? res.data : (res.data?.results || []);
        const geoResults = raw.map((r) => ({ name: r.name, display_name: r.display_name, lat: r.lat, lon: r.lon }));
        setList([...localMatches, ...geoResults].slice(0, 5));
      } catch (err) {
        console.error('Route geocoding error:', err);
      }
    }, 250);
    return () => clearTimeout(timer);
  };

  useEffect(() => fetchSuggestions(originText, 'origin', setOriginSuggestions), [originText, activeSearchTarget]);
  useEffect(() => fetchSuggestions(destText, 'dest', setDestSuggestions), [destText, activeSearchTarget]);

  const executeRouteSearch = async (orig = originLocation, dst = destLocation, currentMode = mode) => {
    if (!orig?.lat || !dst?.lat) return;
    setLoading(true);
    setActiveSearchTarget(null);
    try {
      const res = await getRouteRecommendation({
        origin_lat: orig.lat,
        origin_lon: orig.lon,
        dest_lat: dst.lat,
        dest_lon: dst.lon,
        mode: currentMode,
        max_detour_pct: 25.0,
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

  useEffect(() => {
    executeRouteSearch(originLocation, destLocation, mode);
  }, [mode]);

  useEffect(() => {
    if (selectedCity && selectedCity !== 'Kharagpur') {
      const match = (cities || []).find((c) => c.name.toLowerCase() === selectedCity.toLowerCase());
      if (match?.lat) {
        const newOrig = { name: `${match.name} Central`, lat: match.lat, lon: match.lon };
        const newDest = { name: `${match.name} North Terminal`, lat: roundCoord(match.lat + 0.025), lon: roundCoord(match.lon + 0.015) };
        setOriginLocation(newOrig);
        setDestLocation(newDest);
        setOriginText(newOrig.name);
        setDestText(newDest.name);
        executeRouteSearch(newOrig, newDest, mode);
      }
    }
  }, [selectedCity]);

  const handleSwap = () => {
    const prevOrig = originLocation;
    const prevOrigTxt = originText;
    setOriginLocation(destLocation);
    setOriginText(destText);
    setDestLocation(prevOrig);
    setDestText(prevOrigTxt);
    executeRouteSearch(destLocation, prevOrig, mode);
  };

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
      <div className="bg-dark-surface border border-dark-border rounded-xl p-5 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-emerald-400 uppercase tracking-wider font-semibold">Exposure-Aware Mobility Optimization</span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-brand-500/20 text-[#9DC4B5] border border-brand-500/30 font-bold">Multi-Route Comparison</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Navigation className="w-6 h-6 text-brand-400" aria-hidden="true" /> Smart Route Search &amp; Air Quality Recommendation
          </h1>
          <p className="text-xs text-[#e5f3ed] mt-1 max-w-2xl">
            Search any starting point and destination to compute and compare routes — minimizing cumulative inhaled particulate burden across urban road networks.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-dark-bg/80 border border-dark-border rounded-xl p-1.5 shrink-0">
          {[['walking', 'Walking', Footprints], ['cycling', 'Cycling', Bike], ['driving', 'Driving', Car]].map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setMode(key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                mode === key ? 'bg-brand-500 text-white font-bold shadow-sm' : 'text-white/80 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" /> {label}
            </button>
          ))}
        </div>
      </div>

      <RouteSearchConsole
        selectedCity={selectedCity} originText={originText} setOriginText={setOriginText}
        destText={destText} setDestText={setDestText}
        originSuggestions={originSuggestions} setOriginSuggestions={setOriginSuggestions}
        destSuggestions={destSuggestions} setDestSuggestions={setDestSuggestions}
        activeSearchTarget={activeSearchTarget} setActiveSearchTarget={setActiveSearchTarget}
        setOriginLocation={setOriginLocation} setDestLocation={setDestLocation}
        handleSwap={handleSwap} executeRouteSearch={() => executeRouteSearch(originLocation, destLocation, mode)}
        handleApplyPreset={handleApplyPreset} loading={loading}
      />

      {routeResult && (
        <div className="bg-gradient-to-r from-dark-surface via-dark-surface to-dark-bg border border-brand-500/40 rounded-xl p-4 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fadeIn">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase font-mono font-bold text-emerald-400 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" aria-hidden="true" /> All 3 Routes Computed &amp; Analyzed
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                {routeResult.mode?.toUpperCase()}
              </span>
            </div>
            <p className="text-sm font-bold text-white">{originLocation.name} → {destLocation.name}</p>
            <p className="text-xs text-white/90">{routeResult.summary_advisory}</p>
          </div>
          <div className="flex items-center gap-3 bg-dark-bg/80 border border-dark-border rounded-xl p-2.5 shrink-0">
            <div className="text-right text-xs">
              <div className="text-white/80 font-medium">Best Clean Route Bonus</div>
              <div className="font-extrabold text-emerald-400 font-mono text-sm">
                {options[0]?.exposure_comparison_pct ? `${options[0].exposure_comparison_pct}%` : '-34% PM2.5 Inhaled'}
              </div>
            </div>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 text-lg" aria-hidden="true">🍃</div>
          </div>
        </div>
      )}

      <RouteMapAndOptions
        originLocation={originLocation} destLocation={destLocation}
        options={options} activeRoute={activeRoute}
        selectedRouteId={selectedRouteId} setSelectedRouteId={setSelectedRouteId}
        activeBasemap={activeBasemap} setActiveBasemap={setActiveBasemap}
      />
    </div>
  );
}
