import { useState, useEffect } from 'react';
import { searchLocations } from '../api/client';

/**
 * Shared debounced location search hook combining local seeded Indian cities
 * with global Open-Meteo geocoding results.
 */
export function useLocationSearch(cities, delayMs = 260) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const queryLower = searchQuery.toLowerCase().trim();
        const localMatches = (cities || [])
          .filter(
            (c) =>
              c.name.toLowerCase().includes(queryLower) ||
              (c.state && c.state.toLowerCase().includes(queryLower))
          )
          .slice(0, 5)
          .map((c) => ({
            name: c.name,
            state: c.state,
            lat: c.lat,
            lon: c.lon,
            type: 'city',
            display_name: `${c.name}, ${c.state || 'India'}`,
          }));

        let remoteMatches = [];
        try {
          const geoRes = await searchLocations(searchQuery.trim());
          const geoList = Array.isArray(geoRes.data)
            ? geoRes.data
            : geoRes.data?.results || [];
          remoteMatches = geoList
            .filter(
              (r) =>
                !localMatches.some(
                  (l) => l.name.toLowerCase() === (r.name || '').toLowerCase()
                )
            )
            .slice(0, 4)
            .map((r) => ({ ...r, type: 'geo' }));
        } catch {
          // Gracefully rely on local matches when offline
        }

        const combined = [...localMatches, ...remoteMatches];
        setSearchResults(combined);
        setDropdownOpen(combined.length > 0);
      } catch (err) {
        console.error('Location search error:', err);
      } finally {
        setIsSearching(false);
      }
    }, delayMs);

    return () => clearTimeout(timer);
  }, [searchQuery, cities, delayMs]);

  const clearSearch = () => {
    setSearchQuery('');
    setSearchResults([]);
    setDropdownOpen(false);
  };

  return {
    searchQuery,
    setSearchQuery,
    searchResults,
    isSearching,
    dropdownOpen,
    setDropdownOpen,
    clearSearch,
  };
}
