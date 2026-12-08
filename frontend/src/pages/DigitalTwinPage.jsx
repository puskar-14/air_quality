import React, { useState, useEffect } from 'react';
import { Globe, Clock, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useLocationSearch } from '../hooks/useLocationSearch';
import {
  getDigitalTwinOverview,
  getDigitalTwinLayers,
  getDigitalTwinHistory,
  inspectLocation,
  addOrActivateCity,
  getIndiaOverview,
} from '../api/client';
import TwinMapView from '../components/digitalTwin/TwinMapView';
import { TwinSearchAndNav, TwinInspectedPanel, TwinPlaybackBar } from '../components/digitalTwin/TwinControlPanels';

export default function DigitalTwinPage() {
  const {
    selectedCity, setSelectedCity, selectedState, setSelectedState,
    states, cities, filteredCities, selectOrAddCity, lastRefreshed,
  } = useApp();

  const [twinData, setTwinData] = useState(null);
  const [layerData, setLayerData] = useState(null);
  const [activeLayer, setActiveLayer] = useState('aqi');
  const [historyData, setHistoryData] = useState([]);
  const [selectedPlaybackIndex, setSelectedPlaybackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeBasemap, setActiveBasemap] = useState('osm');
  const [showAllIndiaPins, setShowAllIndiaPins] = useState(true);
  const [indiaOverviewCities, setIndiaOverviewCities] = useState([]);
  const [selectedLandmark, setSelectedLandmark] = useState(null);
  const [inspectedArea, setInspectedArea] = useState(null);
  const defaultCenter = [22.335, 87.315];
  const [mapTarget, setMapTarget] = useState({ center: defaultCenter, zoom: 13, label: 'Kharagpur' });

  const {
    searchQuery, setSearchQuery, searchResults, isSearching,
    searchDropdownOpen, setSearchDropdownOpen, clearSearch,
  } = useLocationSearch('');

  useEffect(() => {
    setLoading(true);
    Promise.all([
      getDigitalTwinOverview(selectedCity),
      getDigitalTwinLayers(selectedCity, activeLayer),
      getDigitalTwinHistory(selectedCity, 24),
      getIndiaOverview(),
    ])
      .then(([overviewRes, layersRes, historyRes, indiaRes]) => {
        setTwinData(overviewRes.data);
        setLayerData(layersRes.data);
        const timeline = historyRes.data?.playback_timeline || [];
        setHistoryData(timeline);
        setSelectedPlaybackIndex(Math.max(0, timeline.length - 1));
        if (indiaRes?.data) setIndiaOverviewCities(indiaRes.data);
        if (overviewRes.data?.city?.lat && overviewRes.data?.city?.lon) {
          setMapTarget({ center: [overviewRes.data.city.lat, overviewRes.data.city.lon], zoom: overviewRes.data.city.zoom || 13, label: overviewRes.data.city.name });
        }
      })
      .catch((err) => console.error('Error fetching digital twin data:', err))
      .finally(() => setLoading(false));
  }, [selectedCity, activeLayer, lastRefreshed]);

  useEffect(() => {
    if (!isPlaying || historyData.length === 0) return undefined;
    const interval = setInterval(() => setSelectedPlaybackIndex((prev) => (prev + 1) % historyData.length), 1500);
    return () => clearInterval(interval);
  }, [isPlaying, historyData]);

  const handleSelectLocation = async (loc) => {
    setSearchDropdownOpen(false);
    setSelectedLandmark(null);
    setSearchQuery(loc.display_name || loc.name);
    setMapTarget({ center: [loc.lat, loc.lon], zoom: loc.zoom || 13, label: loc.name });
    try {
      const res = await inspectLocation(loc.lat, loc.lon, loc.name);
      setInspectedArea(res.data);
    } catch (err) {
      console.error('Inspection error:', err);
    }
  };

  const handleSetAsActiveCity = async () => {
    if (!inspectedArea) return;
    const loc = inspectedArea.location;
    try {
      await addOrActivateCity({
        name: loc.name,
        state: loc.display_name?.includes(',') ? loc.display_name.split(',')[1].trim() : 'India',
        lat: loc.lat,
        lon: loc.lon,
        zoom: 12,
      });
    } catch (err) {
      console.error('Failed to persist active city:', err);
    }
    selectOrAddCity({ name: loc.name, lat: loc.lat, lon: loc.lon, aqi: inspectedArea.aqi });
    setSelectedCity(loc.name);
  };

  const handleFlyToLandmark = (lm) => {
    setMapTarget({ center: [lm.lat, lm.lon], zoom: lm.zoom || 15, label: lm.name });
    setSelectedLandmark(lm);
  };

  const handleStateFilterClick = (st) => {
    setSelectedState(st);
    const matching = st === 'All States' ? cities : cities.filter((c) => c.state?.toLowerCase() === st.toLowerCase());
    if (matching.length > 0) {
      setSelectedCity(matching[0].name);
      setMapTarget({ center: [matching[0].lat, matching[0].lon], zoom: st === 'All States' ? 5 : 9, label: matching[0].name });
    }
  };

  if (loading && !twinData) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-slate-300">Rendering {selectedCity} Urban Digital Twin Mesh...</span>
        </div>
      </div>
    );
  }

  const currentPlayback = historyData[selectedPlaybackIndex] || {};
  const isPlaybackLive = selectedPlaybackIndex === historyData.length - 1 || currentPlayback.is_live === true;
  const timeScale = currentPlayback.scale_factor || (currentPlayback.aqi && twinData?.city?.avg_aqi ? currentPlayback.aqi / twinData.city.avg_aqi : 1.0);
  const activeWindSpeed = !isPlaybackLive && currentPlayback.wind_speed_kmh ? currentPlayback.wind_speed_kmh : (twinData?.dispersion?.wind_speed_kmh || 9.5);
  const activeWindDir = !isPlaybackLive && currentPlayback.wind_from_direction_deg ? currentPlayback.wind_from_direction_deg : (twinData?.dispersion?.wind_from_direction_deg || 145.0);
  const activeHeading = !isPlaybackLive && currentPlayback.advection_heading_deg ? currentPlayback.advection_heading_deg : (twinData?.dispersion?.advection_heading_deg || 325.0);
  const plumeTrajectory = !isPlaybackLive && currentPlayback.plume_trajectory?.length ? currentPlayback.plume_trajectory : (twinData?.dispersion?.plume_trajectory || []);

  return (
    <div className="space-y-4">
      <div className="bg-dark-surface border border-dark-border rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-500/20 text-brand-300 flex items-center justify-center border border-brand-500/30">
            <Globe className="w-5 h-5 text-brand-400" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white flex items-center gap-2">
              All-India &amp; Global Air Quality Digital Twin
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">108 Cities • 27 States</span>
            </h1>
            <p className="text-xs text-white/90">
              Active Focus: <span className="text-white font-bold">{selectedCity} ({twinData?.city?.state || selectedState})</span> — Continuous CPCB standard telemetry &amp; Gaussian plume vectors
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-white font-medium hidden sm:inline">Layer:</span>
          <div className="flex flex-wrap items-center gap-1 bg-dark-bg/80 border border-dark-border rounded-xl p-1">
            {['aqi', 'pm25', 'pm10', 'no2', 'so2', 'co', 'o3'].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setActiveLayer(p)}
                className={`px-2.5 py-1 text-xs font-mono uppercase font-semibold rounded-lg transition-all ${
                  activeLayer === p ? 'bg-brand-500 text-white shadow-sm' : 'text-slate-300 hover:text-white hover:bg-dark-surface'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      <TwinSearchAndNav
        searchQuery={searchQuery} setSearchQuery={setSearchQuery} searchResults={searchResults}
        isSearching={isSearching} searchDropdownOpen={searchDropdownOpen} setSearchDropdownOpen={setSearchDropdownOpen}
        clearSearch={clearSearch} handleSelectLocation={handleSelectLocation} states={states}
        selectedState={selectedState} handleStateFilterClick={handleStateFilterClick}
        filteredCities={filteredCities} selectedCity={selectedCity} setSelectedCity={setSelectedCity}
        selectedLandmark={selectedLandmark} handleFlyToLandmark={handleFlyToLandmark}
      />

      <div className={`rounded-xl p-2.5 px-4 flex items-center justify-between text-xs transition-all border shadow-md ${
        isPlaybackLive ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300' : 'bg-amber-950/50 border-amber-500/60 text-amber-200'
      }`}>
        <div className="flex items-center gap-2.5">
          {isPlaybackLive ? (
            <>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
              <span className="font-bold text-white uppercase tracking-wider">Live Real-Time Feed</span>
              <span className="text-slate-300 hidden sm:inline">• CPCB / WBPCB Ground CAAQMS ({twinData?.city?.name}: <span className="font-mono font-bold text-emerald-400">{twinData?.city?.avg_aqi} AQI</span>)</span>
            </>
          ) : (
            <>
              <Clock className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" aria-hidden="true" />
              <span className="font-bold text-amber-300 uppercase tracking-wider">Historical Playback: {currentPlayback.hours_ago || (historyData.length - 1 - selectedPlaybackIndex)}h Ago ({currentPlayback.display_time})</span>
              <span className="text-slate-200">• City Average: <span className="font-mono font-bold text-white">{currentPlayback.aqi} AQI</span> ({currentPlayback.category})</span>
            </>
          )}
        </div>
        {!isPlaybackLive && (
          <button type="button" onClick={() => setSelectedPlaybackIndex(historyData.length - 1)} className="flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shrink-0">
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" /> Return to Live Telemetry
          </button>
        )}
      </div>

      <TwinMapView
        defaultCenter={defaultCenter} mapTarget={mapTarget} setMapTarget={setMapTarget}
        activeBasemap={activeBasemap} setActiveBasemap={setActiveBasemap}
        showAllIndiaPins={showAllIndiaPins} setShowAllIndiaPins={setShowAllIndiaPins}
        indiaOverviewCities={indiaOverviewCities} selectedCity={selectedCity} setSelectedCity={setSelectedCity}
        inspectedArea={inspectedArea} setSelectedLandmark={setSelectedLandmark}
        twinData={twinData} layerData={layerData} activeLayer={activeLayer}
        timeScale={timeScale} isPlaybackLive={isPlaybackLive} currentPlayback={currentPlayback}
        activeWindSpeed={activeWindSpeed} activeWindDir={activeWindDir} activeHeading={activeHeading}
        plumeTrajectory={plumeTrajectory} dispersionRegime={twinData?.dispersion?.dispersion_regime || 'Active Downwind Transport'}
      />

      <TwinInspectedPanel
        inspectedArea={inspectedArea} setInspectedArea={setInspectedArea}
        handleSetAsActiveCity={handleSetAsActiveCity} selectedLandmark={selectedLandmark}
        setSelectedLandmark={setSelectedLandmark} timeScale={timeScale}
      />

      <TwinPlaybackBar
        isPlaying={isPlaying} setIsPlaying={setIsPlaying} historyData={historyData}
        selectedPlaybackIndex={selectedPlaybackIndex} setSelectedPlaybackIndex={setSelectedPlaybackIndex}
        isPlaybackLive={isPlaybackLive} currentPlayback={currentPlayback}
        activeWindDir={activeWindDir} activeWindSpeed={activeWindSpeed}
      />
    </div>
  );
}
