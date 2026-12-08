import React, { useState, useEffect, useRef } from 'react';
import { Radio, MapPin, Search, X, Filter, Building2, ChevronRight, Activity } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getLiveAqi, searchLocations, inspectLocation } from '../api/client';
import { useLocationSearch } from '../hooks/useLocationSearch';
import AQIBadge from '../components/AQIBadge';
import CpcbReferenceTable from '../components/liveAqi/CpcbReferenceTable';
import { InspectedStationCard, StationGrid } from '../components/liveAqi/StationGridCard';

const POPULAR_CITIES = [
  'Kharagpur', 'Kolkata', 'Delhi', 'Mumbai', 'Bengaluru',
  'Hyderabad', 'Chennai', 'Ahmedabad', 'Pune', 'Lucknow', 'Patna',
];

export default function LiveAqiPage() {
  const { selectedCity, setSelectedCity, setSelectedState, cities, selectOrAddCity, lastRefreshed } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submittingSearch, setSubmittingSearch] = useState(false);
  const [inspectedStation, setInspectedStation] = useState(null);
  const [stationFilterQuery, setStationFilterQuery] = useState('');
  const searchInputRef = useRef(null);

  const {
    searchQuery, setSearchQuery, searchResults, isSearching,
    dropdownOpen: searchDropdownOpen, setDropdownOpen: setSearchDropdownOpen, clearSearch,
  } = useLocationSearch(cities, 280);

  useEffect(() => {
    setLoading(true);
    getLiveAqi(selectedCity)
      .then((res) => setData(res.data))
      .catch((err) => console.error('Error fetching live AQI:', err))
      .finally(() => setLoading(false));
  }, [selectedCity, lastRefreshed]);

  const handleSelectLocation = async (item) => {
    setSearchDropdownOpen(false);
    setSearchQuery(item.name);
    setLoading(true);
    try {
      setSelectedCity(item.name);
      if (item.state) setSelectedState(item.state);
      if (item.lat && item.lon) {
        const inspectRes = await inspectLocation(item.lat, item.lon, item.name);
        if (inspectRes.data) setInspectedStation(inspectRes.data);
      }
    } catch (err) {
      console.error('Error selecting searched location:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) return;
    const exactLocal = (cities || []).find((c) => c.name.toLowerCase() === searchQuery.trim().toLowerCase());
    if (exactLocal) return handleSelectLocation(exactLocal);
    if (searchResults.length > 0) return handleSelectLocation(searchResults[0]);

    setSubmittingSearch(true);
    try {
      const geoRes = await searchLocations(searchQuery.trim());
      const hits = Array.isArray(geoRes.data) ? geoRes.data : (geoRes.data?.results || []);
      if (hits.length > 0) handleSelectLocation(hits[0]);
      else setStationFilterQuery(searchQuery.trim());
    } catch (err) {
      console.error('Error executing search:', err);
    } finally {
      setSubmittingSearch(false);
      setSearchDropdownOpen(false);
    }
  };

  const allStations = data?.readings || [];
  const filteredStations = allStations.filter((st) => {
    if (!stationFilterQuery.trim()) return true;
    const q = stationFilterQuery.toLowerCase();
    return (
      st.station_name?.toLowerCase().includes(q)
      || st.station_code?.toLowerCase().includes(q)
      || st.dominant_pollutant?.toLowerCase().includes(q)
      || st.source?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="bg-dark-surface border border-dark-border rounded-xl p-5 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-emerald-400 uppercase tracking-wider font-semibold">National Air Quality Index (NAQI) Pipeline</span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-brand-500/20 text-[#9DC4B5] border border-brand-500/30">CPCB CAAQMS Certified</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Radio className="w-6 h-6 text-emerald-400" aria-hidden="true" />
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

      <div className="bg-dark-surface border border-dark-border rounded-xl p-4 shadow-lg space-y-3.5">
        <div className="flex flex-col sm:flex-row items-center gap-2.5">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 w-full">
            <div className="flex items-center gap-2 bg-dark-bg border border-dark-border rounded-xl px-3.5 py-2.5 focus-within:border-brand-500 focus-within:ring-1 focus-within:ring-brand-500/40 transition-all shadow-inner">
              <Search className="w-4 h-4 text-brand-400 shrink-0" aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="text"
                aria-label="Search station name, city, state, or area"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => { if (searchResults.length > 0) setSearchDropdownOpen(true); }}
                placeholder="Search station name, city, state, or area (e.g., Anand Vihar, Kharagpur, Kolkata, Delhi)..."
                className="w-full bg-transparent text-sm text-white placeholder:text-white/60 focus:outline-none"
              />
              {(isSearching || submittingSearch) && <div aria-hidden="true" className="w-4 h-4 border-2 border-brand-500 border-t-transparent rounded-full animate-spin shrink-0" />}
              {searchQuery && (
                <button type="button" aria-label="Clear search query" onClick={() => { clearSearch(); setStationFilterQuery(''); }} className="text-white/80 hover:text-white p-0.5 rounded transition-colors cursor-pointer">
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>

            {searchDropdownOpen && searchResults.length > 0 && (
              <div role="listbox" aria-label="Matching stations and cities" className="absolute top-full left-0 right-0 mt-1.5 bg-dark-surface border border-dark-border rounded-xl shadow-2xl z-[2000] overflow-hidden max-h-72 overflow-y-auto divide-y divide-dark-border/40 backdrop-blur-md">
                {searchResults.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    role="option"
                    onClick={() => handleSelectLocation(item)}
                    className="w-full text-left px-4 py-3 hover:bg-brand-500/15 flex items-center justify-between transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-7 h-7 rounded-lg bg-brand-500/20 text-brand-400 flex items-center justify-center shrink-0">
                        {item.type === 'city' ? <Building2 className="w-4 h-4" aria-hidden="true" /> : <MapPin className="w-4 h-4" aria-hidden="true" />}
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-white group-hover:text-[#9DC4B5]">{item.name}</div>
                        <div className="text-xs text-[#e5f3ed]">{item.display_name}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-dark-bg border border-dark-border text-white">{item.type === 'city' ? 'Indian City' : 'GPS Locality'}</span>
                      <ChevronRight className="w-4 h-4 text-white/70 group-hover:text-white" aria-hidden="true" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </form>

          <button type="button" onClick={handleSearchSubmit} className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-400 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer shrink-0">
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>Search Station</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
          <span className="text-white font-semibold whitespace-nowrap flex items-center gap-1 pr-1.5">
            <Activity className="w-3.5 h-3.5 text-brand-400" aria-hidden="true" /> Quick Switch:
          </span>
          {POPULAR_CITIES.map((cName) => (
            <button
              key={cName}
              type="button"
              onClick={() => { setSelectedCity(cName); setSearchQuery(''); setStationFilterQuery(''); }}
              className={`px-2.5 py-1 rounded-lg whitespace-nowrap transition-all border font-medium ${
                selectedCity.toLowerCase() === cName.toLowerCase()
                  ? 'bg-brand-500/30 text-white border-brand-500 shadow-sm font-bold'
                  : 'bg-dark-bg border-dark-border text-white/90 hover:text-white hover:border-brand-500/50 hover:bg-dark-hover'
              }`}
            >
              {cName}
            </button>
          ))}
        </div>
      </div>

      <InspectedStationCard
        inspectedStation={inspectedStation}
        searchQuery={searchQuery}
        onFocusCity={() => {
          selectOrAddCity({
            name: inspectedStation.location?.name || searchQuery,
            lat: inspectedStation.location?.lat,
            lon: inspectedStation.location?.lon,
            aqi: inspectedStation.aqi,
          });
          setInspectedStation(null);
        }}
        onDismiss={() => setInspectedStation(null)}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold text-white text-sm">{selectedCity} Active CAAQMS Stations</span>
          <span className="px-2 py-0.5 rounded-full bg-brand-500/20 text-[#9DC4B5] border border-brand-500/30 font-mono font-semibold">
            {filteredStations.length} {filteredStations.length === 1 ? 'Station' : 'Stations'} Active
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-brand-400" aria-hidden="true" />
          <input
            type="text"
            aria-label="Filter active stations by name or code"
            value={stationFilterQuery}
            onChange={(e) => setStationFilterQuery(e.target.value)}
            placeholder="Filter by station name or code..."
            className="bg-dark-surface border border-dark-border rounded-lg px-2.5 py-1 text-xs text-white placeholder:text-white/60 focus:outline-none focus:border-brand-500 w-48"
          />
          {stationFilterQuery && (
            <button type="button" aria-label="Clear station filter" onClick={() => setStationFilterQuery('')} className="text-white/80 hover:text-white cursor-pointer">
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64 bg-dark-surface/50 border border-dark-border rounded-xl">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-sm text-white">Querying Station Telemetry for {selectedCity}...</span>
          </div>
        </div>
      ) : filteredStations.length === 0 ? (
        <div className="bg-dark-surface/60 border border-dark-border rounded-xl p-8 text-center space-y-3">
          <div className="text-3xl" aria-hidden="true">🔍</div>
          <h2 className="text-base font-bold text-white">No monitoring stations matching &ldquo;{stationFilterQuery || searchQuery}&rdquo;</h2>
          <p className="text-xs text-[#e5f3ed] max-w-md mx-auto">Try searching for a different station name or click Search Station above.</p>
          <button type="button" onClick={() => { setStationFilterQuery(''); setSearchQuery(''); setSelectedCity('Kharagpur'); }} className="px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-400 text-white font-bold text-xs transition-colors">
            Reset to Kharagpur Stations
          </button>
        </div>
      ) : (
        <StationGrid stations={filteredStations} />
      )}

      <CpcbReferenceTable />
    </div>
  );
}
