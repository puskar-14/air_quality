import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Wind, MapPin, RefreshCw, UserCheck, Sparkles, Activity, 
  Search, X, Building2, ChevronRight 
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { searchLocations } from '../api/client';

export default function Navbar() {
  const { 
    selectedCity, 
    setSelectedCity, 
    selectedState, 
    setSelectedState, 
    states, 
    cities, 
    filteredCities, 
    selectOrAddCity,
    userRole, 
    setUserRole, 
    lastRefreshed, 
    triggerRefresh 
  } = useApp();

  // Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const searchContainerRef = useRef(null);
  const searchInputRef = useRef(null);

  // Debounced search for cities and localities
  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const queryLower = searchQuery.toLowerCase().trim();

        // 1. Local 108 seeded Indian cities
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

        // 2. Global / nationwide geocoding search API
        let remoteMatches = [];
        try {
          const geoRes = await searchLocations(searchQuery);
          const geoList = Array.isArray(geoRes.data) ? geoRes.data : (geoRes.data?.results || []);
          remoteMatches = geoList
            .filter(r => !localMatches.some(l => l.name.toLowerCase() === (r.name || '').toLowerCase()))
            .slice(0, 4)
            .map(r => ({ ...r, type: 'geo' }));
        } catch {
          // fallback to local matches
        }

        const combined = [...localMatches, ...remoteMatches];
        setSearchResults(combined);
        setDropdownOpen(combined.length > 0);
      } catch (err) {
        console.error('Navbar search error:', err);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery, cities]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Global keyboard shortcut Ctrl+K to focus search
  useEffect(() => {
    function handleKeyDown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSelectLocation = (item) => {
    setDropdownOpen(false);
    setSearchQuery('');

    if (item.type === 'geo' && selectOrAddCity) {
      selectOrAddCity({
        name: item.name,
        state: item.state || '',
        lat: item.lat,
        lon: item.lon,
        aqi: 100
      });
    } else {
      if (item.state) {
        setSelectedState(item.state);
      }
      setSelectedCity(item.name);
      triggerRefresh();
    }
  };

  const handleSearchSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) return;

    // 1. Check exact local match
    const exactLocal = (cities || []).find(
      c => c.name.toLowerCase() === searchQuery.trim().toLowerCase()
    );
    if (exactLocal) {
      handleSelectLocation(exactLocal);
      return;
    }

    // 2. If dropdown has results, select first
    if (searchResults.length > 0) {
      handleSelectLocation(searchResults[0]);
      return;
    }

    // 3. Query geocoding API directly
    setIsSearching(true);
    try {
      const geoRes = await searchLocations(searchQuery.trim());
      const geoList = Array.isArray(geoRes.data) ? geoRes.data : (geoRes.data?.results || []);
      if (geoList.length > 0) {
        handleSelectLocation({ ...geoList[0], type: 'geo' });
      }
    } catch (err) {
      console.error('Search submit error:', err);
    } finally {
      setIsSearching(false);
      setDropdownOpen(false);
    }
  };

  const handleStateChange = (newState) => {
    setSelectedState(newState);
    const matchingCities = newState === 'All States' 
      ? cities 
      : cities.filter((c) => c.state?.toLowerCase() === newState.toLowerCase());
    if (matchingCities.length > 0) {
      setSelectedCity(matchingCities[0].name);
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-dark-bg/90 backdrop-blur-md border-b border-dark-border px-4 lg:px-6 py-2.5">
      <div className="max-w-[1600px] mx-auto flex items-center justify-between gap-3">
        {/* Left: Logo & Tagline */}
        <div className="flex items-center gap-3 shrink-0">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-500 to-mint-300 p-0.5 shadow-md shadow-brand-500/20 group-hover:scale-105 transition-transform">
              <div className="w-full h-full bg-dark-surface rounded-[10px] flex items-center justify-center">
                <Wind className="w-5 h-5 text-brand-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base lg:text-lg tracking-tight bg-gradient-to-r from-white via-mint-200 to-mint-300 bg-clip-text text-transparent">
                  UrbanAir AI
                </span>
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-brand-500/20 text-[#9DC4B5] border border-brand-500/30">
                  DIGITAL TWIN
                </span>
              </div>
              <p className="text-[10px] text-white/90 hidden xl:block leading-none mt-0.5">
                Monitor. Predict. Investigate. Explain. Protect.
              </p>
            </div>
          </Link>
        </div>

        {/* Center: State/City Dropdowns + FAST SEARCH BUTTON & INPUT */}
        <div className="flex items-center gap-2.5 flex-1 max-w-2xl justify-center">
          {/* State & City Dual Selector (Compact Dropdown) */}
          <div className="hidden sm:flex items-center gap-1.5 bg-dark-surface border border-dark-border rounded-xl px-2.5 py-1 shadow-sm shrink-0">
            <MapPin className="w-3.5 h-3.5 text-brand-400 shrink-0" />
            
            {/* State Filter */}
            <div className="flex items-center gap-1 border-r border-dark-border pr-2">
              <label htmlFor="navbar-state-select" className="text-[11px] text-white font-medium hidden md:inline">State:</label>
              <select
                id="navbar-state-select"
                aria-label="Filter by state"
                value={selectedState}
                onChange={(e) => handleStateChange(e.target.value)}
                className="bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer max-w-[110px]"
              >
                {(states || []).map((st) => (
                  <option key={st} value={st} className="bg-dark-surface text-white">
                    {st}
                  </option>
                ))}
              </select>
            </div>

            {/* City Selector */}
            <div className="flex items-center gap-1 pl-1">
              <label htmlFor="navbar-city-select" className="text-[11px] text-white font-medium hidden md:inline">City:</label>
              <select
                id="navbar-city-select"
                aria-label="Select active city"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="bg-transparent text-xs font-bold text-white focus:outline-none cursor-pointer pr-1 max-w-[130px] lg:max-w-[160px]"
              >
                {(filteredCities || []).map((c) => (
                  <option key={c.name} value={c.name} className="bg-dark-surface text-white">
                    {c.name} {selectedState === 'All States' ? `(${c.state})` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* FAST SEARCH BAR & SEARCH BUTTON */}
          <div ref={searchContainerRef} className="relative flex-1 max-w-md w-full">
            <form onSubmit={handleSearchSubmit} role="search" aria-label="Search city or location" className="flex items-center bg-dark-surface border border-dark-border rounded-xl px-2.5 py-1 focus-within:border-brand-500 focus-within:ring-1 focus-within:ring-brand-500/30 transition-all shadow-sm">
              <Search className="w-3.5 h-3.5 text-brand-400 shrink-0 mr-1.5" aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="text"
                role="combobox"
                aria-label="Search any city or area"
                aria-expanded={dropdownOpen && searchResults.length > 0}
                aria-controls="navbar-search-listbox"
                aria-autocomplete="list"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => { if (searchResults.length > 0) setDropdownOpen(true); }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setDropdownOpen(false);
                  }
                }}
                placeholder="Search any city or area (e.g. Delhi, Kolkata)..."
                className="w-full bg-transparent text-xs text-white placeholder:text-white/60 focus:outline-none"
              />
              {isSearching && (
                <div aria-hidden="true" className="w-3.5 h-3.5 border-2 border-brand-500 border-t-transparent rounded-full animate-spin shrink-0 mx-1" />
              )}
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search query"
                  onClick={() => {
                    setSearchQuery('');
                    setSearchResults([]);
                    setDropdownOpen(false);
                  }}
                  className="text-white/70 hover:text-white p-0.5 rounded transition-colors mr-1"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              )}
              <button
                type="submit"
                aria-label="Execute city search"
                className="px-2.5 py-1 rounded-lg bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs flex items-center gap-1 shadow-sm transition-all cursor-pointer shrink-0"
                title="Search city, district or station"
              >
                <Search className="w-3 h-3" aria-hidden="true" />
                <span className="hidden sm:inline">Search</span>
              </button>
            </form>

            {/* Fast Autocomplete Dropdown */}
            {dropdownOpen && searchResults.length > 0 && (
              <div
                id="navbar-search-listbox"
                role="listbox"
                aria-label="Location suggestions"
                className="absolute top-full left-0 right-0 mt-1.5 bg-dark-surface border border-dark-border rounded-xl shadow-2xl z-[2000] overflow-hidden max-h-72 overflow-y-auto divide-y divide-dark-border/40 backdrop-blur-md"
              >
                {searchResults.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    role="option"
                    aria-selected={false}
                    onClick={() => handleSelectLocation(item)}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-brand-500/20 cursor-pointer flex items-center justify-between transition-colors group"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-6 h-6 rounded-lg bg-brand-500/20 text-brand-400 flex items-center justify-center shrink-0 text-xs" aria-hidden="true">
                        {item.type === 'city' ? <Building2 className="w-3.5 h-3.5" /> : <MapPin className="w-3.5 h-3.5" />}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white group-hover:text-[#9DC4B5]">
                          {item.name}
                        </div>
                        <div className="text-[11px] text-[#e5f3ed]">
                          {item.display_name}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-dark-bg border border-dark-border text-white">
                        {item.type === 'city' ? 'Indian City' : 'GPS Locality'}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-white/60 group-hover:text-white" aria-hidden="true" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Controls & Role Switcher */}
        <div className="flex items-center gap-2 lg:gap-3 shrink-0">
          {/* Quick Chat Shortcut */}
          <Link
            to="/chat"
            className="hidden md:flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-brand-600/40 to-mint-800/40 border border-brand-400/50 text-white hover:text-white hover:border-brand-300 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#9DC4B5] animate-pulse" aria-hidden="true" />
            <span>AirSense AI</span>
          </Link>

          {/* Role Switcher */}
          <div className="flex items-center gap-1.5 bg-dark-surface border border-dark-border rounded-xl px-2 py-1 shadow-sm">
            <UserCheck className="w-3.5 h-3.5 text-white" aria-hidden="true" />
            <select
              aria-label="Select dashboard role view"
              value={userRole}
              onChange={(e) => setUserRole(e.target.value)}
              className="bg-transparent text-xs text-white font-medium focus:outline-none cursor-pointer"
            >
              <option value="citizen" className="bg-dark-surface text-white">Citizen View</option>
              <option value="researcher" className="bg-dark-surface text-white">Researcher View</option>
              <option value="admin" className="bg-dark-surface text-white">Government / Admin</option>
            </select>
          </div>

          {/* Sync status & Refresh button */}
          <button
            type="button"
            aria-label="Refresh real-time telemetry"
            onClick={triggerRefresh}
            title="Refresh real-time telemetry"
            className="p-1.5 lg:p-2 rounded-xl bg-dark-surface border border-dark-border text-white hover:text-brand-300 hover:border-brand-500/40 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4 hover:rotate-180 transition-transform duration-500" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}
