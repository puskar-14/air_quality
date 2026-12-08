import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { 
  getDigitalTwinOverview, 
  getDigitalTwinLayers, 
  getDigitalTwinHistory,
  searchLocations,
  inspectLocation,
  addOrActivateCity,
  getIndiaOverview
} from '../api/client';
import { MapContainer, TileLayer, Marker, Popup, Circle, Polyline, Tooltip as MapTooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import AQIBadge, { getCategoryStyles } from '../components/AQIBadge';
import ConfidencePill from '../components/ConfidencePill';
import { 
  Layers, Wind, Play, Pause, RotateCcw, AlertTriangle, Eye, Compass, 
  Info, Flame, MapPin, Navigation, Building2, Train, ShoppingBag, 
  Factory, Stethoscope, Trees, Sparkles, CheckCircle2, ChevronRight, X,
  Search, Globe, Thermometer, Droplets, ArrowUpRight, Activity, ExternalLink,
  Map as MapIcon, Flag, Clock
} from 'lucide-react';

// Basemap layer configurations (World-wide coverage, OpenStreetMap & Esri)
const BASEMAP_PRESETS = {
  osm: {
    id: 'osm',
    name: 'Street Map',
    subtitle: 'Global street names, roads & landmarks',
    icon: '🗺️',
    layers: [
      {
        url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19
      }
    ]
  },
  satellite: {
    id: 'satellite',
    name: 'Hybrid Satellite',
    subtitle: 'Aerial photography + street overlay',
    icon: '🛰️',
    layers: [
      {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        attribution: '&copy; Esri, Maxar, Earthstar Geographics',
        maxZoom: 18
      },
      {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        attribution: '&copy; Esri',
        maxZoom: 18
      }
    ]
  },
  dark: {
    id: 'dark',
    name: 'Cyber Dark',
    subtitle: 'Dark canvas with reference labels',
    icon: '🌙',
    layers: [
      {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
        attribution: '&copy; Esri &copy; OpenStreetMap',
        maxZoom: 16
      },
      {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
        attribution: '&copy; Esri',
        maxZoom: 16
      }
    ]
  }
};

const getAQIColor = (aqi) => {
  if (aqi <= 50) return '#10b981';
  if (aqi <= 100) return '#84cc16';
  if (aqi <= 200) return '#f59e0b';
  if (aqi <= 300) return '#f97316';
  return '#ef4444';
};

// Custom Marker Icon for stations
const createStationIcon = (aqi, category) => {
  const color = getAQIColor(aqi || 100);

  return L.divIcon({
    className: 'custom-station-icon',
    html: `
      <div style="background-color: ${color}; width: 34px; height: 34px; border-radius: 50%; border: 3px solid #111827; box-shadow: 0 0 15px ${color}; display: flex; align-items: center; justify-content: center; font-family: monospace; font-size: 11px; font-weight: bold; color: #fff;">
        ${Math.round(aqi)}
      </div>
    `,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -18]
  });
};

// Custom Marker for All-India nationwide grid pins
const createIndiaCityPin = (name, aqi, aqiColor) => {
  return L.divIcon({
    className: 'custom-india-pin',
    html: `
      <div style="display: flex; align-items: center; justify-content: center; background-color: ${aqiColor}; color: #fff; width: 26px; height: 26px; border-radius: 50%; border: 2px solid #0f172a; box-shadow: 0 2px 8px rgba(0,0,0,0.7), 0 0 10px ${aqiColor}88; font-family: monospace; font-size: 10px; font-weight: 800; cursor: pointer;">
        ${Math.round(aqi)}
      </div>
    `,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -14]
  });
};

// Custom Landmark Badge Icon
const createLandmarkBadge = (name, icon, aqi, aqiColor) => {
  return L.divIcon({
    className: 'custom-landmark-badge',
    html: `
      <div style="display: inline-flex; align-items: center; gap: 5px; background: rgba(15, 23, 42, 0.94); border: 1.5px solid ${aqiColor}; border-radius: 9999px; padding: 3px 9px; box-shadow: 0 4px 14px rgba(0,0,0,0.65); white-space: nowrap; cursor: pointer; transform: translate(-50%, -100%);">
        <span style="font-size: 13px;">${icon}</span>
        <span style="font-size: 11px; font-weight: 700; color: #f8fafc; text-shadow: 0 1px 2px rgba(0,0,0,0.8);">${name}</span>
        <span style="background: ${aqiColor}; color: #ffffff; font-size: 10px; font-weight: 800; border-radius: 9999px; padding: 1px 6px; font-family: monospace;">${Math.round(aqi)}</span>
      </div>
    `,
    iconSize: [140, 30],
    iconAnchor: [70, 30]
  });
};

// Custom Searched Location Pin with glowing pulse
const createSearchedPin = (name, aqi, aqiColor) => {
  return L.divIcon({
    className: 'custom-searched-badge',
    html: `
      <div style="display: flex; flex-direction: column; align-items: center; transform: translate(-50%, -100%);">
        <div style="display: flex; align-items: center; gap: 6px; background: rgba(15, 23, 42, 0.96); border: 2px solid ${aqiColor}; border-radius: 9999px; padding: 4px 10px; box-shadow: 0 0 20px ${aqiColor}66, 0 6px 16px rgba(0,0,0,0.7); white-space: nowrap;">
          <span style="font-size: 14px;">📍</span>
          <span style="font-size: 12px; font-weight: 800; color: #ffffff;">${name}</span>
          <span style="background: ${aqiColor}; color: #ffffff; font-size: 11px; font-weight: 800; border-radius: 9999px; padding: 1px 7px; font-family: monospace;">${Math.round(aqi)} AQI</span>
        </div>
        <div style="width: 2px; height: 12px; background: ${aqiColor}; box-shadow: 0 0 6px ${aqiColor};"></div>
        <div style="width: 8px; height: 8px; border-radius: 50%; background: ${aqiColor}; box-shadow: 0 0 10px ${aqiColor};"></div>
      </div>
    `,
    iconSize: [180, 52],
    iconAnchor: [90, 52]
  });
};

const createHotspotIcon = () => {
  return L.divIcon({
    className: 'custom-hotspot-icon',
    html: `
      <div style="background-color: #dc2626; width: 28px; height: 28px; border-radius: 50%; border: 2px solid #fff; box-shadow: 0 0 20px #ef4444; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 13px;">
        ⚠️
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
};

// Reactive Map Controller for Fly-To animations
function MapViewController({ target }) {
  const map = useMap();
  useEffect(() => {
    if (target && target.center) {
      map.flyTo(target.center, target.zoom || 13, {
        duration: 1.4,
        easeLinearity: 0.25
      });
    }
  }, [target, map]);
  return null;
}

export default function DigitalTwinPage() {
  const { 
    selectedCity, 
    setSelectedCity, 
    selectedState, 
    setSelectedState, 
    states, 
    cities, 
    filteredCities, 
    selectOrAddCity, 
    lastRefreshed 
  } = useApp();

  const [twinData, setTwinData] = useState(null);
  const [layerData, setLayerData] = useState(null);
  const [activeLayer, setActiveLayer] = useState('aqi'); // aqi, pm25, pm10, no2, so2, co, o3
  const [historyData, setHistoryData] = useState([]);
  const [selectedPlaybackIndex, setSelectedPlaybackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loading, setLoading] = useState(true);

  // Basemap & Layer Toggles
  const [activeBasemap, setActiveBasemap] = useState('osm');
  const [showAllIndiaPins, setShowAllIndiaPins] = useState(true);
  const [indiaOverviewCities, setIndiaOverviewCities] = useState([]);
  const [selectedLandmark, setSelectedLandmark] = useState(null);

  // Global Location Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
  const [inspectedArea, setInspectedArea] = useState(null);
  const [inspectLoading, setInspectLoading] = useState(false);
  const searchInputRef = useRef(null);

  // Default initial map center
  const defaultCenter = [22.3350, 87.3150];
  const [mapTarget, setMapTarget] = useState({
    center: defaultCenter,
    zoom: 13,
    label: 'Kharagpur'
  });

  // Kharagpur Local Micro-Landmarks
  const kharagpurLandmarks = [
    {
      id: 'iit_kgp',
      name: 'IIT Kharagpur Main Campus',
      shortName: 'IIT Campus',
      icon: '🎓',
      lat: 22.3149,
      lon: 87.3105,
      zoom: 15,
      desc: '2,100-acre premier institute campus with dense green tree canopy (42%) buffering industrial emissions.',
      category: 'Academic & Residential Zone',
      baselineAqi: 88,
      pm25: 58.4,
      pm10: 98.2
    },
    {
      id: 'rly_stn',
      name: 'Kharagpur Railway Junction',
      shortName: 'Railway Junction',
      icon: '🚂',
      lat: 22.3400,
      lon: 87.3200,
      zoom: 15,
      desc: 'Major South Eastern Railway passenger hub with world-renowned long platform and high transit congestion.',
      category: 'Transit & Transport Hub',
      baselineAqi: 152,
      pm25: 112.5,
      pm10: 184.0
    },
    {
      id: 'golbazar',
      name: 'Golbazar Commercial Hub',
      shortName: 'Golbazar Market',
      icon: '🛍️',
      lat: 22.3380,
      lon: 87.3280,
      zoom: 15,
      desc: 'Central commercial and retail bazaar with dense pedestrian volume, three-wheelers, and commercial traffic.',
      category: 'Commercial District',
      baselineAqi: 138,
      pm25: 94.0,
      pm10: 156.0
    },
    {
      id: 'nimpura',
      name: 'Nimpura Industrial Corridor',
      shortName: 'Nimpura Industrial',
      icon: '🏭',
      lat: 22.3600,
      lon: 87.2750,
      zoom: 15,
      desc: 'Heavy manufacturing estate, engineering works and railway freight marshalling yard near NH16.',
      category: 'Industrial Zone (High Emissions)',
      baselineAqi: 174,
      pm25: 138.0,
      pm10: 242.0
    },
    {
      id: 'bc_roy',
      name: 'Dr. B. C. Roy Multi-Speciality Hospital',
      shortName: 'B.C. Roy Hospital',
      icon: '🏥',
      lat: 22.3210,
      lon: 87.3080,
      zoom: 16,
      desc: 'Major 400-bed hospital facility requiring stringent air quality buffer protection.',
      category: 'Sensitive Medical Receptor',
      baselineAqi: 84,
      pm25: 52.0,
      pm10: 89.0
    },
    {
      id: 'inda_malancha',
      name: 'Inda & Malancha Suburb',
      shortName: 'Inda / Malancha',
      icon: '🏘️',
      lat: 22.3520,
      lon: 87.3050,
      zoom: 15,
      desc: 'Mixed residential-commercial belt connecting the city to the Kharagpur-Midnapore highway.',
      category: 'Residential Suburb',
      baselineAqi: 114,
      pm25: 78.0,
      pm10: 125.0
    }
  ];

  // Fetch twin data and All-India cities overview on load or refresh
  useEffect(() => {
    setLoading(true);
    Promise.all([
      getDigitalTwinOverview(selectedCity),
      getDigitalTwinLayers(selectedCity, activeLayer),
      getDigitalTwinHistory(selectedCity, 24),
      getIndiaOverview()
    ])
      .then(([overviewRes, layersRes, historyRes, indiaRes]) => {
        setTwinData(overviewRes.data);
        setLayerData(layersRes.data);
        const timeline = historyRes.data?.playback_timeline || [];
        setHistoryData(timeline);
        // Default to the last item (LIVE NOW)
        setSelectedPlaybackIndex(Math.max(0, timeline.length - 1));
        if (indiaRes?.data) {
          setIndiaOverviewCities(indiaRes.data);
        }
        
        // Sync map center to active city
        if (overviewRes.data?.city?.lat && overviewRes.data?.city?.lon) {
          setMapTarget({
            center: [overviewRes.data.city.lat, overviewRes.data.city.lon],
            zoom: overviewRes.data.city.zoom || 13,
            label: overviewRes.data.city.name
          });
        }
      })
      .catch((err) => console.error('Error fetching digital twin data:', err))
      .finally(() => setLoading(false));
  }, [selectedCity, activeLayer, lastRefreshed]);

  // Debounced search query
  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      setSearchResults([]);
      setSearchDropdownOpen(false);
      return;
    }

    const timer = setTimeout(() => {
      setIsSearching(true);
      searchLocations(searchQuery.trim())
        .then((res) => {
          setSearchResults(res.data || []);
          setSearchDropdownOpen(true);
        })
        .catch((err) => console.error('Search locations error:', err))
        .finally(() => setIsSearching(false));
    }, 350);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Temporal Playback Interval
  useEffect(() => {
    let interval = null;
    if (isPlaying && historyData.length > 0) {
      interval = setInterval(() => {
        setSelectedPlaybackIndex((prev) => (prev + 1) % historyData.length);
      }, 1500);
    }
    return () => clearInterval(interval);
  }, [isPlaying, historyData]);

  // Handle location selection from search or quick buttons
  const handleSelectLocation = async (loc) => {
    setSearchDropdownOpen(false);
    setSelectedLandmark(null);
    setSearchQuery(loc.display_name || loc.name);

    // Fly smoothly across the globe to the searched area
    setMapTarget({
      center: [loc.lat, loc.lon],
      zoom: loc.zoom || 13,
      label: loc.name
    });

    // Inspect real-time air quality & weather for this exact location
    setInspectLoading(true);
    try {
      const res = await inspectLocation(loc.lat, loc.lon, loc.name);
      setInspectedArea(res.data);
    } catch (err) {
      console.error('Inspection error:', err);
    } finally {
      setInspectLoading(false);
    }
  };

  // Handle setting the inspected location as the platform-wide Active City
  const handleSetAsActiveCity = async () => {
    if (!inspectedArea) return;
    const loc = inspectedArea.location;
    try {
      await addOrActivateCity({
        name: loc.name,
        state: loc.display_name?.includes(',') ? loc.display_name.split(',')[1].trim() : 'India',
        lat: loc.lat,
        lon: loc.lon,
        zoom: 12
      });
      selectOrAddCity({
        name: loc.name,
        lat: loc.lat,
        lon: loc.lon,
        aqi: inspectedArea.aqi
      });
      setSelectedCity(loc.name);
    } catch (err) {
      console.error('Failed to set active city:', err);
      selectOrAddCity({
        name: loc.name,
        lat: loc.lat,
        lon: loc.lon,
        aqi: inspectedArea.aqi
      });
      setSelectedCity(loc.name);
    }
  };

  const handleFlyToLandmark = (lm) => {
    setMapTarget({
      center: [lm.lat, lm.lon],
      zoom: lm.zoom || 15,
      label: lm.name
    });
    setSelectedLandmark(lm);
  };

  const handleStateFilterClick = (st) => {
    setSelectedState(st);
    const matching = st === 'All States' ? cities : cities.filter(c => c.state?.toLowerCase() === st.toLowerCase());
    if (matching.length > 0) {
      setSelectedCity(matching[0].name);
      setMapTarget({
        center: [matching[0].lat, matching[0].lon],
        zoom: st === 'All States' ? 5 : 9,
        label: matching[0].name
      });
    }
  };

  if (loading && !twinData) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-slate-400">Rendering {selectedCity} Urban Digital Twin Mesh...</span>
        </div>
      </div>
    );
  }

  // Active Playback Slice State & Diurnal Dynamics
  const currentPlayback = historyData[selectedPlaybackIndex] || {};
  const isPlaybackLive = selectedPlaybackIndex === (historyData.length - 1) || currentPlayback.is_live === true;
  const timeScale = currentPlayback.scale_factor || (currentPlayback.aqi && twinData?.city?.avg_aqi ? currentPlayback.aqi / twinData.city.avg_aqi : 1.0);

  const activeWindSpeed = (!isPlaybackLive && currentPlayback.wind_speed_kmh) 
    ? currentPlayback.wind_speed_kmh 
    : (twinData?.dispersion?.wind_speed_kmh || 9.5);

  const activeWindDir = (!isPlaybackLive && currentPlayback.wind_from_direction_deg) 
    ? currentPlayback.wind_from_direction_deg 
    : (twinData?.dispersion?.wind_from_direction_deg || 145.0);

  const activeHeading = (!isPlaybackLive && currentPlayback.advection_heading_deg) 
    ? currentPlayback.advection_heading_deg 
    : (twinData?.dispersion?.advection_heading_deg || 325.0);

  const plumeTrajectory = (!isPlaybackLive && currentPlayback.plume_trajectory?.length) 
    ? currentPlayback.plume_trajectory 
    : (twinData?.dispersion?.plume_trajectory || []);

  const dispersionRegime = twinData?.dispersion?.dispersion_regime || 'Active Downwind Transport';
  const plumeLineCoords = plumeTrajectory.map((pt) => [pt.lat, pt.lon]);

  return (
    <div className="space-y-4">
      {/* Top Header & Layer Switcher Bar */}
      <div className="bg-dark-surface border border-dark-border rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-500/20 text-brand-300 flex items-center justify-center border border-brand-500/30">
            <Globe className="w-5 h-5 text-brand-400" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white flex items-center gap-2">
              All-India &amp; Global Air Quality Digital Twin
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                108 Cities • 27 States
              </span>
            </h1>
            <p className="text-xs text-white/90">
              Active Focus: <span className="text-white font-bold">{selectedCity} ({twinData?.city?.state || selectedState})</span> — Continuous CPCB standard telemetry, Gaussian plume vectors &amp; multi-scale micro-grid
            </p>
          </div>
        </div>

        {/* Pollutant Layer Filter Pills */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-white font-medium hidden sm:inline">Layer:</span>
          <div className="flex flex-wrap items-center gap-1 bg-dark-bg/80 border border-dark-border rounded-xl p-1">
            {['aqi', 'pm25', 'pm10', 'no2', 'so2', 'co', 'o3'].map((p) => (
              <button
                key={p}
                onClick={() => setActiveLayer(p)}
                className={`px-2.5 py-1 text-xs font-mono uppercase font-semibold rounded-lg transition-all ${
                  activeLayer === p
                    ? 'bg-brand-500 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-dark-surface'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* STATE NAVIGATION & GLOBAL AREA SEARCH PANEL */}
      <div className="bg-dark-surface/95 border border-dark-border rounded-xl p-3.5 shadow-lg space-y-3">
        {/* Search Input Row */}
        <div className="relative">
          <div className="flex items-center gap-2 bg-dark-bg border border-dark-border rounded-xl px-3.5 py-2 focus-within:border-brand-500 focus-within:ring-1 focus-within:ring-brand-500/30 transition-all shadow-inner">
            <Search className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
            <input
              ref={searchInputRef}
              type="text"
              aria-label="Search any city, district, town or area globally"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => { if (searchResults.length > 0) setSearchDropdownOpen(true); }}
              placeholder="Search any city, district, town or area globally (e.g., Kolkata, Delhi, Haldia, Mumbai, Bangalore, Paris)..."
              className="w-full bg-transparent text-sm text-white placeholder:text-white/60 focus:outline-none"
            />
            {isSearching && <div className="w-4 h-4 border-2 border-brand-500 border-t-transparent rounded-full animate-spin shrink-0" />}
            {searchQuery && (
              <button
                onClick={() => { setSearchQuery(''); setSearchResults([]); setSearchDropdownOpen(false); }}
                className="text-slate-400 hover:text-white p-0.5 rounded"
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
                  className="px-4 py-3 hover:bg-brand-500/10 cursor-pointer flex items-center justify-between transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <MapPin className="w-4 h-4 text-brand-400 group-hover:scale-110 transition-transform" />
                    <div>
                      <div className="text-sm font-semibold text-white group-hover:text-[#9DC4B5]">
                        {item.name}
                      </div>
                      <div className="text-xs text-slate-400">
                        {item.display_name}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono text-slate-400">
                      {item.lat.toFixed(2)}°, {item.lon.toFixed(2)}°
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-[#9DC4B5]" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 1. Indian States Quick Switcher Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
          <span className="text-white font-semibold whitespace-nowrap flex items-center gap-1 pr-1">
            <Flag className="w-3.5 h-3.5 text-amber-400" /> States &amp; UTs:
          </span>
          {(states || []).map((st) => {
            const isActive = selectedState === st;
            return (
              <button
                key={st}
                onClick={() => handleStateFilterClick(st)}
                className={`px-2.5 py-1 rounded-lg whitespace-nowrap transition-all border ${
                  isActive
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-sm font-semibold'
                    : 'bg-dark-bg border-dark-border text-white/90 hover:text-white hover:border-slate-500'
                }`}
              >
                {st}
              </button>
            );
          })}
        </div>

        {/* 2. Cities in Selected State Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
          <span className="text-white font-semibold whitespace-nowrap flex items-center gap-1 pr-1">
            <MapPin className="w-3.5 h-3.5 text-brand-400" /> Cities ({filteredCities.length}):
          </span>
          {filteredCities.slice(0, 16).map((c) => {
            const isActive = selectedCity === c.name;
            const aqiColor = getAQIColor(c.current_aqi || 100);
            return (
              <button
                key={c.name}
                onClick={() => setSelectedCity(c.name)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg whitespace-nowrap transition-all border ${
                  isActive
                    ? 'bg-brand-500/25 text-white border-brand-500/50 shadow-sm font-semibold'
                    : 'bg-dark-bg border-dark-border text-white/90 hover:text-white hover:border-slate-500 hover:bg-dark-surface'
                }`}
              >
                <span>{c.name}</span>
                <span 
                  className="px-1 py-0.2 rounded text-[9px] font-mono text-white font-bold"
                  style={{ backgroundColor: aqiColor }}
                >
                  {Math.round(c.current_aqi || 100)}
                </span>
              </button>
            );
          })}
        </div>

        {/* 3. Kharagpur Local Micro-Landmarks (Visible when Kharagpur is viewed) */}
        {selectedCity === 'Kharagpur' && (
          <div className="pt-2 border-t border-dark-border/40 flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
            <span className="text-slate-400 font-semibold whitespace-nowrap flex items-center gap-1 pr-1">
              <Navigation className="w-3.5 h-3.5 text-emerald-400" /> Kharagpur Nodes:
            </span>
            {kharagpurLandmarks.map((lm) => {
              const isActive = selectedLandmark?.id === lm.id;
              return (
                <button
                  key={lm.id}
                  onClick={() => handleFlyToLandmark(lm)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg whitespace-nowrap transition-all border ${
                    isActive
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-sm font-semibold'
                      : 'bg-dark-bg border-dark-border text-slate-300 hover:text-white hover:border-slate-500'
                  }`}
                >
                  <span>{lm.icon}</span>
                  <span>{lm.shortName}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* LIVE FEED VS HISTORICAL PLAYBACK STATUS BANNER */}
      <div className={`rounded-xl p-2.5 px-4 flex items-center justify-between text-xs transition-all border shadow-md ${
        isPlaybackLive 
          ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300' 
          : 'bg-amber-950/50 border-amber-500/60 text-amber-200'
      }`}>
        <div className="flex items-center gap-2.5">
          {isPlaybackLive ? (
            <>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
              <span className="font-bold text-white uppercase tracking-wider">● Live Real-Time Feed</span>
              <span className="text-slate-300 hidden sm:inline">
                • CPCB / WBPCB Ground CAAQMS Telemetry Synced ({twinData?.city?.name}: <span className="font-mono font-bold text-emerald-400">{twinData?.city?.avg_aqi} AQI</span>)
              </span>
            </>
          ) : (
            <>
              <Clock className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />
              <span className="font-bold text-amber-300 uppercase tracking-wider">
                ⏱️ Historical Playback: {currentPlayback.hours_ago || (historyData.length - 1 - selectedPlaybackIndex)}h Ago ({currentPlayback.display_time})
              </span>
              <span className="text-slate-200">
                • City Average: <span className="font-mono font-bold text-white">{currentPlayback.aqi} AQI</span> ({currentPlayback.category})
              </span>
              {currentPlayback.diurnal_phase && (
                <span className="hidden md:inline px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono text-[10px]">
                  {currentPlayback.diurnal_phase}
                </span>
              )}
            </>
          )}
        </div>

        {!isPlaybackLive && (
          <button
            onClick={() => setSelectedPlaybackIndex(historyData.length - 1)}
            className="flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition-all shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Return to Live Telemetry
          </button>
        )}
      </div>

      {/* Main Interactive Map & Floating Control Overlay */}
      <div className="relative rounded-2xl overflow-hidden border border-dark-border shadow-2xl h-[580px] bg-dark-bg">
        {/* Leaflet Map with NO spatial boundary restriction */}
        <MapContainer
          center={defaultCenter}
          zoom={13}
          minZoom={2}
          maxZoom={19}
          scrollWheelZoom={true}
          className="w-full h-full"
        >
          {/* Map View Controller for smooth animated FlyTo transitions */}
          <MapViewController target={mapTarget} />

          {/* Active Basemap Layers (OSM, Satellite, Dark) */}
          {BASEMAP_PRESETS[activeBasemap].layers.map((layer, index) => (
            <TileLayer
              key={`${activeBasemap}-${index}`}
              url={layer.url}
              attribution={layer.attribution}
              maxZoom={layer.maxZoom}
            />
          ))}

          {/* 1. All-India Nationwide Air Quality Pins (108 Cities) */}
          {showAllIndiaPins && (indiaOverviewCities || []).map((city) => {
            const isCurrent = city.name === selectedCity;
            if (isCurrent) return null; // Current city has full station rendering
            const cityAqi = Math.round(city.aqi * (isPlaybackLive ? 1.0 : timeScale));
            const aqiColor = getAQIColor(cityAqi);
            return (
              <Marker
                key={city.id}
                position={[city.lat, city.lon]}
                icon={createIndiaCityPin(city.name, cityAqi, aqiColor)}
                eventHandlers={{
                  click: () => {
                    setSelectedCity(city.name);
                    setMapTarget({ center: [city.lat, city.lon], zoom: 12, label: city.name });
                  }
                }}
              >
                <Popup>
                  <div className="p-1 space-y-1.5 text-xs min-w-[200px]">
                    <div className="font-bold text-white text-sm border-b border-dark-border pb-1">
                      {city.name}, <span className="text-slate-400 font-normal">{city.state}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400">AQI:</span>
                      <span 
                        className="px-2 py-0.5 rounded text-white font-mono font-bold"
                        style={{ backgroundColor: aqiColor }}
                      >
                        {cityAqi} ({city.category})
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-300">
                      Dominant: <span className="text-[#9DC4B5] font-semibold">{city.dominant}</span> (PM2.5: {Math.round(city.pm25 * timeScale)} µg/m³)
                    </div>
                    <button
                      onClick={() => {
                        setSelectedCity(city.name);
                        setMapTarget({ center: [city.lat, city.lon], zoom: 13, label: city.name });
                      }}
                      className="mt-1 w-full py-1 rounded bg-brand-500 hover:bg-brand-400 text-white font-semibold text-center transition-colors shadow"
                    >
                      Focus Digital Twin
                    </button>
                  </div>
                </Popup>
              </Marker>
            );
          })}

          {/* 2. Searched Location Live Pin (If User Searched Area) */}
          {inspectedArea && inspectedArea.location && (
            <Marker
              position={[inspectedArea.location.lat, inspectedArea.location.lon]}
              icon={createSearchedPin(
                inspectedArea.location.name,
                Math.round(inspectedArea.aqi * timeScale),
                getAQIColor(Math.round(inspectedArea.aqi * timeScale))
              )}
            >
              <Popup>
                <div className="p-1 space-y-1.5 text-xs min-w-[220px]">
                  <div className="font-bold text-white text-sm flex items-center gap-1 border-b border-dark-border pb-1">
                    📍 {inspectedArea.location.name}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400">AQI:</span>
                    <span 
                      className="px-2 py-0.5 rounded text-white font-mono font-bold"
                      style={{ backgroundColor: getAQIColor(Math.round(inspectedArea.aqi * timeScale)) }}
                    >
                      {Math.round(inspectedArea.aqi * timeScale)} ({inspectedArea.category})
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Dominant: <span className="font-semibold text-[#9DC4B5]">{inspectedArea.dominant_pollutant}</span>
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Source: {inspectedArea.station_info?.source}
                  </div>
                </div>
              </Popup>
            </Marker>
          )}

          {/* 3. Kharagpur Permanent Landmark Badges */}
          {selectedCity === 'Kharagpur' && kharagpurLandmarks.map((lm) => {
            const aqiVal = Math.round((lm.baselineAqi || 100) * timeScale);
            const aqiColor = getAQIColor(aqiVal);
            return (
              <Marker
                key={lm.id}
                position={[lm.lat, lm.lon]}
                icon={createLandmarkBadge(lm.shortName, lm.icon, aqiVal, aqiColor)}
                eventHandlers={{
                  click: () => {
                    setSelectedLandmark(lm);
                    setMapTarget({ center: [lm.lat, lm.lon], zoom: 15, label: lm.name });
                  }
                }}
              >
                <Popup>
                  <div className="p-1 space-y-1.5 text-xs min-w-[200px]">
                    <div className="font-bold text-white flex items-center gap-1 text-sm border-b border-dark-border pb-1">
                      <span>{lm.icon}</span> {lm.name}
                    </div>
                    <div className="text-[11px] text-[#9DC4B5] font-semibold">{lm.category}</div>
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-white font-medium">AQI ({isPlaybackLive ? 'Live' : currentPlayback.display_time}):</span>
                      <span className="px-2 py-0.5 rounded text-white font-mono font-bold" style={{ backgroundColor: aqiColor }}>
                        {aqiVal}
                      </span>
                    </div>
                    <p className="text-[11px] text-white/90 pt-1">{lm.desc}</p>
                    <div className="text-[10px] font-mono text-white/80">
                      GPS: {lm.lat.toFixed(4)}° N, {lm.lon.toFixed(4)}° E
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}

          {/* 4. Monitoring Station Markers for Active City (Dynamically Scaled with Time Scrubber) */}
          {(twinData?.stations || []).map((station) => {
            const dynamicAqi = Math.round(station.current_aqi * timeScale);
            const dynamicPm25 = Math.round((station.pm25 || 55.0) * timeScale * 10) / 10;
            const dynamicPm10 = Math.round((station.pm10 || 95.0) * timeScale * 10) / 10;
            const dynamicCat = dynamicAqi <= 50 ? 'Good' : dynamicAqi <= 100 ? 'Satisfactory' : dynamicAqi <= 200 ? 'Moderate' : dynamicAqi <= 300 ? 'Poor' : 'Very Poor';

            return (
              <Marker
                key={station.id}
                position={[station.lat, station.lon]}
                icon={createStationIcon(dynamicAqi, dynamicCat)}
              >
                <Popup>
                  <div className="p-1 space-y-2 text-xs min-w-[220px]">
                    <div className="flex items-center justify-between border-b border-dark-border pb-1">
                      <span className="font-bold text-sm text-white">{station.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <AQIBadge aqi={dynamicAqi} category={dynamicCat} size="sm" />
                      <ConfidencePill level={station.confidence} />
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px] bg-dark-bg/60 p-2 rounded border border-dark-border/40">
                      <div>PM2.5: <span className="font-mono text-white font-bold">{dynamicPm25} µg/m³</span></div>
                      <div>PM10: <span className="font-mono text-white font-bold">{dynamicPm10} µg/m³</span></div>
                      <div>NO2: <span className="font-mono text-white">{Math.round((station.no2 || 25) * timeScale)} µg/m³</span></div>
                      <div>SO2: <span className="font-mono text-white">{Math.round((station.so2 || 12) * timeScale)} µg/m³</span></div>
                    </div>
                    <div className="text-[10px] text-white/80">
                      Telemetry: <span className="text-white font-medium">{isPlaybackLive ? 'Live Real-Time Feed' : `Historical ${currentPlayback.display_time}`}</span>
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}

          {/* 5. Hotspots Markers */}
          {(twinData?.hotspots || []).map((h, idx) => (
            <Marker key={idx} position={[h.lat, h.lon]} icon={createHotspotIcon()}>
              <Popup>
                <div className="p-1 space-y-1 text-xs">
                  <div className="font-bold text-rose-400 flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5" /> Hotspot: {h.name}
                  </div>
                  <div className="text-slate-300 font-mono font-bold">AQI {Math.round(h.aqi * timeScale)} ({h.severity})</div>
                  <p className="text-[11px] text-slate-400">{h.dominant_cause}</p>
                </div>
              </Popup>
            </Marker>
          ))}

          {/* 6. Neighbourhood Polygons (Dynamically Scaled with Temporal Scrubber) */}
          {(twinData?.neighbourhoods || []).map((nb) => {
            const dynamicNbAqi = Math.round(nb.current_aqi * timeScale);
            const circleColor = getAQIColor(dynamicNbAqi);
            return (
              <Circle
                key={nb.id}
                center={[nb.lat, nb.lon]}
                radius={900}
                pathOptions={{
                  color: circleColor,
                  fillColor: circleColor,
                  fillOpacity: 0.14,
                  weight: 1.5,
                  dashArray: '4, 4'
                }}
              >
                <MapTooltip direction="center" permanent={false} opacity={0.95}>
                  <div className="text-xs font-sans text-center">
                    <span className="font-bold block text-white">{nb.name}</span>
                    <span className="font-mono font-bold text-[#9DC4B5]">{dynamicNbAqi} AQI</span>
                  </div>
                </MapTooltip>
              </Circle>
            );
          })}

          {/* 7. Downwind Plume Vector (Dynamically Rotates with Hourly Wind) */}
          {plumeLineCoords.length > 0 && (
            <Polyline
              positions={plumeLineCoords}
              pathOptions={{
                color: isPlaybackLive ? '#93A392' : '#f59e0b',
                weight: 3.5,
                dashArray: '8, 8',
                opacity: 0.85
              }}
            >
              <MapTooltip sticky>
                <span className="text-xs font-mono">
                  Plume Corridor ({activeWindSpeed} km/h from {activeWindDir}° → heading {activeHeading}°)
                </span>
              </MapTooltip>
            </Polyline>
          )}

          {/* Plume Expansion Circles along trajectory */}
          {plumeTrajectory.map((pt, i) => (
            <Circle
              key={i}
              center={[pt.lat, pt.lon]}
              radius={pt.plume_width_meters || 600}
              pathOptions={{
                color: isPlaybackLive ? '#93A392' : '#d97706',
                fillColor: isPlaybackLive ? '#9DC4B5' : '#b45309',
                fillOpacity: 0.15,
                weight: 1
              }}
            />
          ))}
        </MapContainer>

        {/* MAP STYLE SWITCHER & NATIONWIDE GRID TOGGLE (Top-Left Controls) */}
        <div className="absolute top-4 left-14 z-[1000] bg-dark-surface/95 border border-dark-border rounded-xl p-1.5 shadow-2xl backdrop-blur-md flex items-center gap-1">
          {Object.values(BASEMAP_PRESETS).map((preset) => (
            <button
              key={preset.id}
              onClick={() => setActiveBasemap(preset.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeBasemap === preset.id
                  ? 'bg-brand-500 text-white shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-dark-bg'
              }`}
              title={preset.subtitle}
            >
              <span>{preset.icon}</span>
              <span className="hidden md:inline">{preset.name}</span>
            </button>
          ))}

          <div className="w-[1px] h-5 bg-dark-border mx-1" />

          {/* Nationwide Cities Pins Toggle */}
          <button
            onClick={() => setShowAllIndiaPins(!showAllIndiaPins)}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              showAllIndiaPins
                ? 'bg-brand-500/25 text-[#9DC4B5] border border-brand-500/40 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
            title="Toggle All-India 108 Cities Pins"
          >
            <span>🇮🇳</span>
            <span className="hidden sm:inline">India Grid</span>
          </button>
        </div>

        {/* Floating Telemetry & Dispersion Legend Overlay (Top-Right) */}
        <div className="absolute top-4 right-4 z-[1000] bg-dark-surface/95 border border-dark-border rounded-xl p-3.5 shadow-2xl backdrop-blur-md max-w-xs text-xs space-y-2.5">
          <div className="flex items-center justify-between border-b border-dark-border pb-2">
            <span className="font-bold text-white flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-brand-400" />
              {selectedCity} Telemetry
            </span>
            <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-bold ${
              isPlaybackLive ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
            }`}>
              {isPlaybackLive ? 'LIVE' : currentPlayback.display_time}
            </span>
          </div>

          <div className="space-y-1 text-white">
            <div>
              Wind Vector: <span className="font-mono text-white font-semibold">{activeWindDir}° ({activeWindSpeed} km/h)</span>
            </div>
            <div>
              Advection Heading: <span className="font-mono text-white font-semibold">{activeHeading}°</span>
            </div>
            <div>
              Plume Regime: <span className="text-[#9DC4B5] font-semibold">{dispersionRegime}</span>
            </div>
            <div>
              Temporal Slice AQI: <span className="font-mono font-bold text-white">{currentPlayback.aqi || twinData?.city?.avg_aqi}</span>
            </div>
          </div>

          <div className="text-[10px] text-white pt-1 border-t border-dark-border">
            Active Layer: <span className="font-mono text-white uppercase font-bold">{activeLayer}</span> ({layerData?.unit})
          </div>
        </div>

        {/* Map Legend (Bottom-Left) */}
        <div className="absolute bottom-4 left-4 z-[1000] bg-dark-surface/95 border border-dark-border rounded-xl p-3 shadow-xl backdrop-blur-md text-[11px] space-y-1.5">
          <div className="font-bold text-white mb-1">CPCB AQI Scale</div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-emerald-500" />
            <span className="text-white font-medium">0 - 50 Good</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-lime-500" />
            <span className="text-white font-medium">51 - 100 Satisfactory</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-amber-500" />
            <span className="text-white font-medium">101 - 200 Moderate</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-orange-500" />
            <span className="text-white font-medium">201 - 300 Poor</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-red-500" />
            <span className="text-white font-medium">301+ Very Poor / Severe</span>
          </div>
        </div>
      </div>

      {/* INSPECTED SEARCHED AREA INTELLIGENCE PANEL */}
      {inspectedArea && (
        <div className="bg-gradient-to-r from-dark-surface via-dark-surface to-dark-bg border border-brand-500/40 rounded-xl p-4 shadow-2xl animate-fadeIn space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-dark-border pb-3">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-xl bg-brand-500/15 border border-brand-500/30 flex items-center justify-center text-2xl shrink-0">
                📍
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-white">{inspectedArea.location.name}</h2>
                  <span 
                    className="text-xs px-2.5 py-0.5 rounded-full font-bold text-white shadow-sm"
                    style={{ backgroundColor: getAQIColor(inspectedArea.aqi) }}
                  >
                    AQI {inspectedArea.aqi} • {inspectedArea.category}
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  {inspectedArea.location.display_name}
                </p>
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-400 mt-1">
                  <span>GPS: {inspectedArea.location.lat.toFixed(4)}° N, {inspectedArea.location.lon.toFixed(4)}° E</span>
                  <span>•</span>
                  <span>Reporting Station: <span className="text-slate-300">{inspectedArea.station_info?.station_name}</span></span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleSetAsActiveCity}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 hover:from-brand-500 hover:to-brand-400 text-white text-xs font-semibold shadow-lg shadow-brand-500/25 transition-all"
                title="Switch all 20 platform modules to analyze this city"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Set as Active Focal City</span>
              </button>
              <button
                onClick={() => setInspectedArea(null)}
                className="p-2 rounded-xl hover:bg-dark-bg text-slate-400 hover:text-white transition-colors"
                title="Close Inspector"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Grid of Pollutants & Weather Telemetry for Searched Location */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-1">
            <div className="bg-dark-bg/60 border border-dark-border/60 rounded-xl p-2.5 text-center">
              <div className="text-[10px] text-white/90 uppercase font-bold">PM2.5</div>
              <div className="text-base font-bold font-mono text-white">{inspectedArea.pollutants?.pm25?.value} <span className="text-[10px] font-normal text-white/80">µg/m³</span></div>
            </div>
            <div className="bg-dark-bg/60 border border-dark-border/60 rounded-xl p-2.5 text-center">
              <div className="text-[10px] text-white/90 uppercase font-bold">PM10</div>
              <div className="text-base font-bold font-mono text-white">{inspectedArea.pollutants?.pm10?.value} <span className="text-[10px] font-normal text-white/80">µg/m³</span></div>
            </div>
            <div className="bg-dark-bg/60 border border-dark-border/60 rounded-xl p-2.5 text-center">
              <div className="text-[10px] text-white/90 uppercase font-bold">NO2</div>
              <div className="text-base font-bold font-mono text-white">{inspectedArea.pollutants?.no2?.value} <span className="text-[10px] font-normal text-white/80">µg/m³</span></div>
            </div>
            <div className="bg-dark-bg/60 border border-dark-border/60 rounded-xl p-2.5 text-center">
              <div className="text-[10px] text-white/90 uppercase font-bold">SO2</div>
              <div className="text-base font-bold font-mono text-white">{inspectedArea.pollutants?.so2?.value} <span className="text-[10px] font-normal text-white/80">µg/m³</span></div>
            </div>
            <div className="bg-dark-bg/60 border border-dark-border/60 rounded-xl p-2.5 text-center">
              <div className="text-[10px] text-white/90 uppercase font-bold">Temperature</div>
              <div className="text-base font-bold font-mono text-amber-300">{inspectedArea.weather?.temperature}°C</div>
            </div>
            <div className="bg-dark-bg/60 border border-dark-border/60 rounded-xl p-2.5 text-center">
              <div className="text-[10px] text-white/90 uppercase font-bold">Wind Vector</div>
              <div className="text-base font-bold font-mono text-emerald-300">{inspectedArea.weather?.wind_speed} <span className="text-[10px] font-normal text-white/80">km/h</span></div>
            </div>
          </div>

          {/* Health Advisory Snippet */}
          <div className="bg-brand-500/10 border border-brand-500/20 rounded-xl p-2.5 flex items-start gap-2.5 text-xs">
            <Info className="w-4 h-4 text-brand-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <span className="font-semibold text-white">CPCB Health Guidance for {inspectedArea.location.name}: </span>
              <span className="text-white font-medium">{inspectedArea.health_advisory?.general}</span>
            </div>
          </div>
        </div>
      )}

      {/* INSPECTED KHARAGPUR LOCAL LANDMARK (When clicked) */}
      {selectedLandmark && !inspectedArea && (
        <div className="bg-dark-surface border border-brand-500/30 rounded-xl p-4 shadow-xl animate-fadeIn">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-500/15 border border-brand-500/30 flex items-center justify-center text-xl shrink-0">
                {selectedLandmark.icon}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-white">{selectedLandmark.name}</h2>
                  <span className="text-xs px-2 py-0.5 rounded bg-brand-500/20 text-brand-300 border border-brand-500/30 font-semibold">
                    {selectedLandmark.category}
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1">{selectedLandmark.desc}</p>
                <div className="text-[11px] font-mono text-slate-400 mt-1">
                  GPS: <span className="text-[#9DC4B5]">{selectedLandmark.lat.toFixed(4)}° N, {selectedLandmark.lon.toFixed(4)}° E</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="text-right">
                <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Estimated AQI</div>
                <div className="text-xl font-bold font-mono" style={{ color: getAQIColor(Math.round((selectedLandmark.baselineAqi || 100) * timeScale)) }}>
                  {Math.round((selectedLandmark.baselineAqi || 100) * timeScale)}
                </div>
              </div>
              <button
                onClick={() => setSelectedLandmark(null)}
                className="p-1 rounded-lg hover:bg-dark-bg text-slate-400 hover:text-white"
                title="Close Details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 24-HOUR TEMPORAL SCRUBBER & PLAYBACK CONTROLS */}
      <div className="bg-dark-surface border border-dark-border rounded-xl p-4 shadow-lg space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className="p-2.5 rounded-xl bg-brand-500 text-white hover:bg-brand-400 transition-colors shadow-md cursor-pointer"
              title={isPlaying ? 'Pause Playback' : 'Start Continuous Temporal Playback'}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>
            <button
              onClick={() => setSelectedPlaybackIndex(Math.max(0, historyData.length - 1))}
              className="p-2.5 rounded-xl bg-dark-bg border border-dark-border text-slate-400 hover:text-white transition-colors cursor-pointer"
              title="Jump to Live Telemetry"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <div>
              <div className="text-xs font-semibold text-white flex items-center gap-2">
                <span>24-Hour Verified Atmospheric Hindcast Playback</span>
                {isPlaybackLive ? (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    LIVE
                  </span>
                ) : (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    {currentPlayback.hours_ago || (historyData.length - 1 - selectedPlaybackIndex)}h AGO
                  </span>
                )}
              </div>
              <div className="text-[11px] text-white/90">
                Timestamp: <span className="font-mono text-[#9DC4B5] font-bold">{currentPlayback.display_time || '--:--'}</span> | Average AQI: <span className="font-mono text-white font-bold">{currentPlayback.aqi || '--'}</span> | Wind: <span className="font-mono text-white">{activeWindDir}° @ {activeWindSpeed} km/h</span>
              </div>
            </div>
          </div>

          <div className="text-right text-xs">
            <span className="text-white font-medium">Slice: </span>
            <span className="font-mono font-bold text-white">
              {selectedPlaybackIndex + 1} / {historyData.length}
            </span>
          </div>
        </div>

        {/* Timeline Slider */}
        <input
          type="range"
          aria-label="Historical playback timeline slider"
          min="0"
          max={Math.max(0, historyData.length - 1)}
          value={selectedPlaybackIndex}
          onChange={(e) => setSelectedPlaybackIndex(Number(e.target.value))}
          className="w-full h-2.5 bg-dark-bg rounded-lg appearance-none cursor-pointer accent-brand-500"
        />

        {/* Clickable Preset Ticks */}
        <div className="flex justify-between items-center text-xs font-mono text-white/90 pt-1">
          {[
            { label: '24h Ago', hours: 24 },
            { label: '18h Ago', hours: 18 },
            { label: '12h Ago', hours: 12 },
            { label: '6h Ago', hours: 6 },
            { label: '3h Ago', hours: 3 },
            { label: 'Now (Live)', hours: 0 }
          ].map((tick) => {
            const matchingIndex = historyData.findIndex(h => h.hours_ago === tick.hours);
            const resolvedIndex = matchingIndex !== -1 ? matchingIndex : Math.max(0, historyData.length - 1 - tick.hours);
            const isCurrent = selectedPlaybackIndex === resolvedIndex;

            return (
              <button
                key={tick.label}
                onClick={() => setSelectedPlaybackIndex(resolvedIndex)}
                className={`px-2 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  isCurrent
                    ? 'bg-brand-500 text-white font-bold shadow-md scale-105'
                    : 'hover:text-white hover:bg-dark-bg text-white/85'
                }`}
              >
                {tick.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
