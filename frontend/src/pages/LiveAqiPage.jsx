import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { getLiveAqi, searchLocations, inspectLocation } from '../api/client';
import AQIBadge from '../components/AQIBadge';
import ConfidencePill from '../components/ConfidencePill';
import { 
  Radio, ShieldCheck, MapPin, Clock, Info, CheckCircle2, 
  Search, X, Sparkles, Filter, Building2, ChevronRight, Activity, ExternalLink
} from 'lucide-react';

export default function LiveAqiPage() {
  const { 
    selectedCity, 
    setSelectedCity, 
    selectedState, 
    setSelectedState, 
    cities, 
    selectOrAddCity, 
    lastRefreshed 
  } = useApp();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
  const [inspectedStation, setInspectedStation] = useState(null);
  const [stationFilterQuery, setStationFilterQuery] = useState('');

  const searchInputRef = useRef(null);

  // Fetch live AQI for the active city
  useEffect(() => {
    setLoading(true);
    getLiveAqi(selectedCity)
      .then((res) => {
        setData(res.data);
      })
      .catch((err) => console.error('Error fetching live AQI:', err))
      .finally(() => setLoading(false));
  }, [selectedCity, lastRefreshed]);

  // Debounced Search Suggestions (Combines local cities + global geocoding)
  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const queryLower = searchQuery.toLowerCase().trim();

        // 1. Match local seeded cities
        const localMatches = (cities || [])
          .filter(c => c.name.toLowerCase().includes(queryLower) || (c.state && c.state.toLowerCase().includes(queryLower)))
          .slice(0, 5)
          .map(c => ({
            name: c.name,
            state: c.state,
            lat: c.lat,
            lon: c.lon,
            type: 'city',
            display_name: `${c.name}, ${c.state || 'India'}`
          }));

        // 2. Query geo search API for towns, districts, stations
        let remoteMatches = [];
        try {
          const geoRes = await searchLocations(searchQuery);
          if (geoRes.data?.results) {
            remoteMatches = geoRes.data.results
              .filter(r => !localMatches.some(l => l.name.toLowerCase() === r.name.toLowerCase()))
              .slice(0, 4)
              .map(r => ({ ...r, type: 'geo' }));
          }
        } catch {
          // fallback gracefully to local
        }

        const combined = [...localMatches, ...remoteMatches];
        setSearchResults(combined);
        setSearchDropdownOpen(combined.length > 0);
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setIsSearching(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [searchQuery, cities]);

  // Handle Location Selection from Autocomplete or Search Button
  const handleSelectLocation = async (item) => {
    setSearchDropdownOpen(false);
    setSearchQuery(item.name);
    setLoading(true);

    try {
      // If item is already a known city or selected
      setSelectedCity(item.name);
      if (item.state) {
        setSelectedState(item.state);
      }

      // Also inspect real-time station telemetry for GPS coords
      if (item.lat && item.lon) {
        const inspectRes = await inspectLocation(item.lat, item.lon, item.name);
        if (inspectRes.data) {
          setInspectedStation(inspectRes.data);
        }
      }
    } catch (err) {
      console.error('Error selecting searched location:', err);
    } finally {
      setLoading(false);
    }
  };

  // Explicit Search Button Handler
  const handleSearchSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) return;

    // Check if query matches an existing city
    const exactLocal = (cities || []).find(
      c => c.name.toLowerCase() === searchQuery.trim().toLowerCase()
    );

    if (exactLocal) {
      handleSelectLocation(exactLocal);
      return;
    }

    // Check first result from search results
    if (searchResults.length > 0) {
      handleSelectLocation(searchResults[0]);
      return;
    }

    // Otherwise trigger a direct search query
    setIsSearching(true);
    try {
      const geoRes = await searchLocations(searchQuery.trim());
      if (geoRes.data?.results?.length > 0) {
        handleSelectLocation(geoRes.data.results[0]);
      } else {
        // Fallback: search within current city's stations
        setStationFilterQuery(searchQuery.trim());
      }
    } catch (err) {
      console.error('Error executing search:', err);
    } finally {
      setIsSearching(false);
      setSearchDropdownOpen(false);
    }
  };

  // Filter stations in current city by station filter query
  const allStations = data?.readings || [];
  const filteredStations = allStations.filter(st => {
    if (!stationFilterQuery.trim()) return true;
    const q = stationFilterQuery.toLowerCase();
    return (
      st.station_name?.toLowerCase().includes(q) ||
      st.station_code?.toLowerCase().includes(q) ||
      st.dominant_pollutant?.toLowerCase().includes(q) ||
      st.source?.toLowerCase().includes(q)
    );
  });

  const popularCities = [
    'Kharagpur', 'Kolkata', 'Delhi', 'Mumbai', 'Bengaluru', 
    'Hyderabad', 'Chennai', 'Ahmedabad', 'Pune', 'Lucknow', 'Patna'
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-dark-surface border border-dark-border rounded-xl p-5 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-emerald-400 uppercase tracking-wider font-semibold">
              National Air Quality Index (NAQI) Pipeline
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-brand-500/20 text-[#9DC4B5] border border-brand-500/30">
              CPCB CAAQMS Certified
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Radio className="w-6 h-6 text-emerald-400" />
            {selectedCity} Live Monitoring Stations &amp; Pollutants
          </h1>
          <p className="text-xs text-[#e5f3ed] mt-1">
            Official multi-pollutant telemetry (PM2.5, PM10, NO2, SO2, CO, O3, NH3) based on Central Pollution Control Board standard breakpoints.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-dark-bg/80 border border-dark-border rounded-xl p-3 shrink-0">
          <div className="text-right text-xs">
            <div className="text-white/80 font-medium">Citywide Average</div>
            <div className="font-bold text-white">{data?.average_category}</div>
          </div>
          <AQIBadge aqi={data?.average_aqi} category={data?.average_category} size="lg" />
        </div>
      </div>

      {/* SEARCH STATION & CITY INTELLIGENCE BAR */}
      <div className="bg-dark-surface border border-dark-border rounded-xl p-4 shadow-lg space-y-3.5">
        <div className="flex flex-col sm:flex-row items-center gap-2.5">
          {/* Main Search Input Form */}
          <form onSubmit={handleSearchSubmit} className="relative flex-1 w-full">
            <div className="flex items-center gap-2 bg-dark-bg border border-dark-border rounded-xl px-3.5 py-2.5 focus-within:border-brand-500 focus-within:ring-1 focus-within:ring-brand-500/40 transition-all shadow-inner">
              <Search className="w-4 h-4 text-brand-400 shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => { if (searchResults.length > 0) setSearchDropdownOpen(true); }}
                placeholder="Search station name, city, state, or area (e.g., Anand Vihar, Kharagpur, Kolkata, Delhi, Bangalore)..."
                className="w-full bg-transparent text-sm text-white placeholder:text-white/60 focus:outline-none"
              />
              {isSearching && (
                <div className="w-4 h-4 border-2 border-brand-500 border-t-transparent rounded-full animate-spin shrink-0" />
              )}
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSearchResults([]);
                    setStationFilterQuery('');
                    setSearchDropdownOpen(false);
                  }}
                  className="text-white/70 hover:text-white p-0.5 rounded transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Autocomplete Suggestions Dropdown */}
            {searchDropdownOpen && searchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1.5 bg-dark-surface border border-dark-border rounded-xl shadow-2xl z-[2000] overflow-hidden max-h-72 overflow-y-auto divide-y divide-dark-border/40 backdrop-blur-md">
                {searchResults.map((item, idx) => (
                  <div
                    key={idx}
                    onClick={() => handleSelectLocation(item)}
                    className="px-4 py-3 hover:bg-brand-500/15 cursor-pointer flex items-center justify-between transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-7 h-7 rounded-lg bg-brand-500/20 text-brand-400 flex items-center justify-center shrink-0">
                        {item.type === 'city' ? <Building2 className="w-4 h-4" /> : <MapPin className="w-4 h-4" />}
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-white group-hover:text-[#9DC4B5]">
                          {item.name}
                        </div>
                        <div className="text-xs text-[#e5f3ed]">
                          {item.display_name}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-dark-bg border border-dark-border text-white">
                        {item.type === 'city' ? 'Indian City' : 'GPS Locality'}
                      </span>
                      <ChevronRight className="w-4 h-4 text-white/60 group-hover:text-white" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </form>

          {/* Explicit Search Button */}
          <button
            type="button"
            onClick={handleSearchSubmit}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-400 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-brand-500/25 transition-all cursor-pointer shrink-0"
          >
            <Search className="w-4 h-4" />
            <span>Search Station</span>
          </button>
        </div>

        {/* Quick Pick Popular Cities Row */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
          <span className="text-white font-semibold whitespace-nowrap flex items-center gap-1 pr-1.5">
            <Activity className="w-3.5 h-3.5 text-brand-400" />
            Quick Switch:
          </span>
          {popularCities.map((cName) => {
            const isCurrent = selectedCity.toLowerCase() === cName.toLowerCase();
            return (
              <button
                key={cName}
                onClick={() => {
                  setSelectedCity(cName);
                  setSearchQuery('');
                  setStationFilterQuery('');
                }}
                className={`px-2.5 py-1 rounded-lg whitespace-nowrap transition-all border font-medium ${
                  isCurrent
                    ? 'bg-brand-500/30 text-white border-brand-500 shadow-sm font-bold'
                    : 'bg-dark-bg border-dark-border text-white/90 hover:text-white hover:border-brand-500/50 hover:bg-dark-hover'
                }`}
              >
                {cName}
              </button>
            );
          })}
        </div>
      </div>

      {/* INSPECTED LIVE STATION CARD (When searching a specific station or custom location) */}
      {inspectedStation && (
        <div className="bg-dark-surface border border-brand-500/50 rounded-xl p-5 shadow-2xl animate-fadeIn space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-dark-border pb-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-500/20 text-brand-400 border border-brand-500/30 flex items-center justify-center text-xl shrink-0">
                📍
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-white">
                    {inspectedStation.location?.name || searchQuery}
                  </h3>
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
              <button
                onClick={() => {
                  selectOrAddCity({
                    name: inspectedStation.location?.name || searchQuery,
                    lat: inspectedStation.location?.lat,
                    lon: inspectedStation.location?.lon,
                    aqi: inspectedStation.aqi
                  });
                  setInspectedStation(null);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-brand-500 hover:bg-brand-400 text-white font-semibold text-xs transition-colors shadow"
              >
                Focus As Active City
              </button>
              <button
                onClick={() => setInspectedStation(null)}
                className="p-1.5 rounded-lg hover:bg-dark-bg text-white/80 hover:text-white transition-colors"
                title="Dismiss"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Inspected Pollutants Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
            <div className="bg-dark-bg/80 border border-dark-border/80 rounded-lg p-2.5 text-center">
              <span className="text-[10px] font-mono text-white/80 uppercase font-bold block">PM2.5</span>
              <span className="text-base font-bold font-mono text-white block mt-0.5">{inspectedStation.pollutants?.pm25?.value}</span>
              <span className="text-[9px] text-white/70 block">µg/m³</span>
            </div>
            <div className="bg-dark-bg/80 border border-dark-border/80 rounded-lg p-2.5 text-center">
              <span className="text-[10px] font-mono text-white/80 uppercase font-bold block">PM10</span>
              <span className="text-base font-bold font-mono text-white block mt-0.5">{inspectedStation.pollutants?.pm10?.value}</span>
              <span className="text-[9px] text-white/70 block">µg/m³</span>
            </div>
            <div className="bg-dark-bg/80 border border-dark-border/80 rounded-lg p-2.5 text-center">
              <span className="text-[10px] font-mono text-white/80 uppercase font-bold block">NO2</span>
              <span className="text-base font-bold font-mono text-white block mt-0.5">{inspectedStation.pollutants?.no2?.value}</span>
              <span className="text-[9px] text-white/70 block">µg/m³</span>
            </div>
            <div className="bg-dark-bg/80 border border-dark-border/80 rounded-lg p-2.5 text-center">
              <span className="text-[10px] font-mono text-white/80 uppercase font-bold block">SO2</span>
              <span className="text-base font-bold font-mono text-white block mt-0.5">{inspectedStation.pollutants?.so2?.value}</span>
              <span className="text-[9px] text-white/70 block">µg/m³</span>
            </div>
            <div className="bg-dark-bg/80 border border-dark-border/80 rounded-lg p-2.5 text-center">
              <span className="text-[10px] font-mono text-white/80 uppercase font-bold block">Temperature</span>
              <span className="text-base font-bold font-mono text-amber-300 block mt-0.5">{inspectedStation.weather?.temperature}°C</span>
              <span className="text-[9px] text-white/70 block">Ambient</span>
            </div>
            <div className="bg-dark-bg/80 border border-dark-border/80 rounded-lg p-2.5 text-center">
              <span className="text-[10px] font-mono text-white/80 uppercase font-bold block">Wind Speed</span>
              <span className="text-base font-bold font-mono text-emerald-300 block mt-0.5">{inspectedStation.weather?.wind_speed}</span>
              <span className="text-[9px] text-white/70 block">km/h</span>
            </div>
          </div>
        </div>
      )}

      {/* In-Page Station Count & Search Status Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold text-white text-sm">
            {selectedCity} Active CAAQMS Stations
          </span>
          <span className="px-2 py-0.5 rounded-full bg-brand-500/20 text-[#9DC4B5] border border-brand-500/30 font-mono font-semibold">
            {filteredStations.length} {filteredStations.length === 1 ? 'Station' : 'Stations'} Active
          </span>
        </div>

        {/* Filter within active city stations */}
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-brand-400" />
          <input
            type="text"
            value={stationFilterQuery}
            onChange={(e) => setStationFilterQuery(e.target.value)}
            placeholder="Filter by station name or code..."
            className="bg-dark-surface border border-dark-border rounded-lg px-2.5 py-1 text-xs text-white placeholder:text-white/60 focus:outline-none focus:border-brand-500 w-48"
          />
          {stationFilterQuery && (
            <button
              onClick={() => setStationFilterQuery('')}
              className="text-white/70 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Station Cards Grid */}
      {loading ? (
        <div className="flex items-center justify-center h-64 bg-dark-surface/50 border border-dark-border rounded-xl">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-sm text-white">Querying Station Telemetry for {selectedCity}...</span>
          </div>
        </div>
      ) : filteredStations.length === 0 ? (
        <div className="bg-dark-surface/60 border border-dark-border rounded-xl p-8 text-center space-y-3">
          <div className="text-3xl">🔍</div>
          <h3 className="text-base font-bold text-white">No monitoring stations matching "{stationFilterQuery || searchQuery}"</h3>
          <p className="text-xs text-[#e5f3ed] max-w-md mx-auto">
            Try searching for a different station name or click the "Search Station" button above to query all-India CAAQMS networks.
          </p>
          <button
            onClick={() => {
              setStationFilterQuery('');
              setSearchQuery('');
              setSelectedCity('Kharagpur');
            }}
            className="px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-400 text-white font-bold text-xs transition-colors"
          >
            Reset to Kharagpur Stations
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredStations.map((station) => (
            <div key={station.station_code} className="bg-dark-surface/90 border border-dark-border rounded-xl p-5 shadow-lg space-y-4 hover:border-brand-500/40 transition-colors">
              <div className="flex items-start justify-between gap-3 border-b border-dark-border pb-3">
                <div>
                  <h3 className="text-base font-bold text-white">{station.station_name}</h3>
                  <div className="flex items-center gap-3 text-xs text-[#e5f3ed] mt-1">
                    <span className="flex items-center gap-1 font-mono text-[11px] text-white">
                      <MapPin className="w-3 h-3 text-brand-400" /> {station.lat}, {station.lon}
                    </span>
                    <span>•</span>
                    <span className="text-white/80">{station.source}</span>
                  </div>
                </div>
                <AQIBadge aqi={station.aqi} category={station.category} size="md" />
              </div>

              {/* Pollutants Breakdown Grid */}
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                {Object.entries(station.pollutants || {}).map(([pName, pObj]) => (
                  <div key={pName} className="bg-dark-bg/70 border border-dark-border/70 rounded-lg p-2.5 text-center">
                    <span className="text-[10px] font-mono text-white/80 uppercase font-bold block">{pName}</span>
                    <span className="text-sm font-bold font-mono text-white block mt-0.5">
                      {pObj.value !== null ? pObj.value : '--'}
                    </span>
                    <span className="text-[9px] text-white/70 block">{pObj.unit}</span>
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
      )}

      {/* Official CPCB Breakpoints Reference Guide */}
      <div className="bg-dark-surface/90 border border-dark-border rounded-xl p-5 shadow-lg">
        <h2 className="text-base font-bold text-white mb-3 flex items-center gap-2">
          <Info className="w-4 h-4 text-brand-400" />
          CPCB National Air Quality Index (NAQI) Breakpoint Standards
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-dark-bg text-white font-mono uppercase border-b border-dark-border">
              <tr>
                <th className="py-2.5 px-3">AQI Range</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">PM2.5 (24-hr)</th>
                <th className="py-2.5 px-3">PM10 (24-hr)</th>
                <th className="py-2.5 px-3">NO2 (24-hr)</th>
                <th className="py-2.5 px-3">Health Impact Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-border/60 font-mono text-white">
              <tr className="hover:bg-dark-hover/30">
                <td className="py-2 px-3 text-emerald-400 font-bold">0 - 50</td>
                <td className="py-2 px-3 text-emerald-300">Good</td>
                <td className="py-2 px-3">0 - 30 µg/m³</td>
                <td className="py-2 px-3">0 - 50 µg/m³</td>
                <td className="py-2 px-3">0 - 40 µg/m³</td>
                <td className="py-2 px-3 font-sans text-white/90">Minimal health impact.</td>
              </tr>
              <tr className="hover:bg-dark-hover/30">
                <td className="py-2 px-3 text-lime-400 font-bold">51 - 100</td>
                <td className="py-2 px-3 text-lime-300">Satisfactory</td>
                <td className="py-2 px-3">31 - 60 µg/m³</td>
                <td className="py-2 px-3">51 - 100 µg/m³</td>
                <td className="py-2 px-3">41 - 80 µg/m³</td>
                <td className="py-2 px-3 font-sans text-white/90">Minor breathing discomfort to sensitive people.</td>
              </tr>
              <tr className="hover:bg-dark-hover/30">
                <td className="py-2 px-3 text-amber-400 font-bold">101 - 200</td>
                <td className="py-2 px-3 text-amber-300">Moderate</td>
                <td className="py-2 px-3">61 - 90 µg/m³</td>
                <td className="py-2 px-3">101 - 250 µg/m³</td>
                <td className="py-2 px-3">81 - 180 µg/m³</td>
                <td className="py-2 px-3 font-sans text-white/90">Discomfort to people with lungs, asthma and heart diseases.</td>
              </tr>
              <tr className="hover:bg-dark-hover/30">
                <td className="py-2 px-3 text-orange-400 font-bold">201 - 300</td>
                <td className="py-2 px-3 text-orange-300">Poor</td>
                <td className="py-2 px-3">91 - 120 µg/m³</td>
                <td className="py-2 px-3">251 - 350 µg/m³</td>
                <td className="py-2 px-3">181 - 280 µg/m³</td>
                <td className="py-2 px-3 font-sans text-white/90">Breathing discomfort to most people on prolonged exposure.</td>
              </tr>
              <tr className="hover:bg-dark-hover/30">
                <td className="py-2 px-3 text-rose-400 font-bold">301 - 400</td>
                <td className="py-2 px-3 text-rose-300">Very Poor</td>
                <td className="py-2 px-3">121 - 250 µg/m³</td>
                <td className="py-2 px-3">351 - 430 µg/m³</td>
                <td className="py-2 px-3">281 - 400 µg/m³</td>
                <td className="py-2 px-3 font-sans text-white/90">Respiratory illness on prolonged exposure.</td>
              </tr>
              <tr className="hover:bg-dark-hover/30">
                <td className="py-2 px-3 text-purple-400 font-bold">401 - 500</td>
                <td className="py-2 px-3 text-purple-300">Severe</td>
                <td className="py-2 px-3">250+ µg/m³</td>
                <td className="py-2 px-3">430+ µg/m³</td>
                <td className="py-2 px-3">400+ µg/m³</td>
                <td className="py-2 px-3 font-sans text-white/90">Affects healthy people and seriously impacts those with existing diseases.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
