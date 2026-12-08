import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, Polyline, Tooltip as MapTooltip, useMap } from 'react-leaflet';
import { Compass, Flame } from 'lucide-react';
import AQIBadge from '../AQIBadge';
import ConfidencePill from '../ConfidencePill';
import {
  BASEMAP_PRESETS,
  KHARAGPUR_LANDMARKS,
  getAQIColor,
  createStationIcon,
  createIndiaCityPin,
  createLandmarkBadge,
  createSearchedPin,
  createHotspotIcon,
} from './twinConstants';

function MapViewController({ target }) {
  const map = useMap();
  useEffect(() => {
    if (target?.center) {
      map.flyTo(target.center, target.zoom || 13, { duration: 1.4, easeLinearity: 0.25 });
    }
  }, [target, map]);
  return null;
}

export default function TwinMapView({
  defaultCenter,
  mapTarget,
  setMapTarget,
  activeBasemap,
  setActiveBasemap,
  showAllIndiaPins,
  setShowAllIndiaPins,
  indiaOverviewCities,
  selectedCity,
  setSelectedCity,
  inspectedArea,
  setSelectedLandmark,
  twinData,
  layerData,
  activeLayer,
  timeScale,
  isPlaybackLive,
  currentPlayback,
  activeWindSpeed,
  activeWindDir,
  activeHeading,
  plumeTrajectory,
  dispersionRegime,
}) {
  const plumeLineCoords = plumeTrajectory.map((pt) => [pt.lat, pt.lon]);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-dark-border shadow-2xl h-[580px] bg-dark-bg">
      <MapContainer center={defaultCenter} zoom={13} minZoom={2} maxZoom={19} scrollWheelZoom className="w-full h-full">
        <MapViewController target={mapTarget} />
        {BASEMAP_PRESETS[activeBasemap].layers.map((layer, index) => (
          <TileLayer key={`${activeBasemap}-${index}`} url={layer.url} attribution={layer.attribution} maxZoom={layer.maxZoom} />
        ))}

        {showAllIndiaPins && (indiaOverviewCities || []).map((city) => {
          if (city.name === selectedCity) return null;
          const cityAqi = Math.round(city.aqi * (isPlaybackLive ? 1.0 : timeScale));
          const aqiColor = getAQIColor(cityAqi);
          return (
            <Marker
              key={city.id}
              position={[city.lat, city.lon]}
              icon={createIndiaCityPin(cityAqi, aqiColor)}
              eventHandlers={{ click: () => { setSelectedCity(city.name); setMapTarget({ center: [city.lat, city.lon], zoom: 12, label: city.name }); } }}
            >
              <Popup>
                <div className="p-1 space-y-1.5 text-xs min-w-[200px]">
                  <div className="font-bold text-white text-sm border-b border-dark-border pb-1">
                    {city.name}, <span className="text-slate-300 font-normal">{city.state}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-300">AQI:</span>
                    <span className="px-2 py-0.5 rounded text-white font-mono font-bold" style={{ backgroundColor: aqiColor }}>
                      {cityAqi} ({city.category})
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Dominant: <span className="text-[#9DC4B5] font-semibold">{city.dominant}</span> (PM2.5: {Math.round(city.pm25 * timeScale)} µg/m³)
                  </div>
                  <button
                    type="button"
                    onClick={() => { setSelectedCity(city.name); setMapTarget({ center: [city.lat, city.lon], zoom: 13, label: city.name }); }}
                    className="mt-1 w-full py-1 rounded bg-brand-500 hover:bg-brand-400 text-white font-semibold text-center transition-colors shadow"
                  >
                    Focus Digital Twin
                  </button>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {inspectedArea?.location && (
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
                <div className="font-bold text-white text-sm border-b border-dark-border pb-1">📍 {inspectedArea.location.name}</div>
                <div className="flex items-center gap-2">
                  <span className="text-slate-300">AQI:</span>
                  <span className="px-2 py-0.5 rounded text-white font-mono font-bold" style={{ backgroundColor: getAQIColor(Math.round(inspectedArea.aqi * timeScale)) }}>
                    {Math.round(inspectedArea.aqi * timeScale)} ({inspectedArea.category})
                  </span>
                </div>
                <div className="text-[11px] text-slate-300">Dominant: <span className="font-semibold text-[#9DC4B5]">{inspectedArea.dominant_pollutant}</span></div>
                <div className="text-[10px] text-slate-300">Source: {inspectedArea.station_info?.source}</div>
              </div>
            </Popup>
          </Marker>
        )}

        {selectedCity === 'Kharagpur' && KHARAGPUR_LANDMARKS.map((lm) => {
          const aqiVal = Math.round((lm.baselineAqi || 100) * timeScale);
          const aqiColor = getAQIColor(aqiVal);
          return (
            <Marker
              key={lm.id}
              position={[lm.lat, lm.lon]}
              icon={createLandmarkBadge(lm.shortName, lm.icon, aqiVal, aqiColor)}
              eventHandlers={{ click: () => { setSelectedLandmark(lm); setMapTarget({ center: [lm.lat, lm.lon], zoom: 15, label: lm.name }); } }}
            >
              <Popup>
                <div className="p-1 space-y-1.5 text-xs min-w-[200px]">
                  <div className="font-bold text-white flex items-center gap-1 text-sm border-b border-dark-border pb-1"><span>{lm.icon}</span> {lm.name}</div>
                  <div className="text-[11px] text-[#9DC4B5] font-semibold">{lm.category}</div>
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-white font-medium">AQI ({isPlaybackLive ? 'Live' : currentPlayback.display_time}):</span>
                    <span className="px-2 py-0.5 rounded text-white font-mono font-bold" style={{ backgroundColor: aqiColor }}>{aqiVal}</span>
                  </div>
                  <p className="text-[11px] text-white/90 pt-1">{lm.desc}</p>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {(twinData?.stations || []).map((station) => {
          const dynamicAqi = Math.round(station.current_aqi * timeScale);
          const dynamicCat = dynamicAqi <= 50 ? 'Good' : dynamicAqi <= 100 ? 'Satisfactory' : dynamicAqi <= 200 ? 'Moderate' : dynamicAqi <= 300 ? 'Poor' : 'Very Poor';
          return (
            <Marker key={station.id} position={[station.lat, station.lon]} icon={createStationIcon(dynamicAqi)}>
              <Popup>
                <div className="p-1 space-y-2 text-xs min-w-[220px]">
                  <div className="font-bold text-sm text-white border-b border-dark-border pb-1">{station.name}</div>
                  <div className="flex items-center gap-2">
                    <AQIBadge aqi={dynamicAqi} category={dynamicCat} size="sm" />
                    <ConfidencePill level={station.confidence} />
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] bg-dark-bg/60 p-2 rounded border border-dark-border/40">
                    <div>PM2.5: <span className="font-mono text-white font-bold">{Math.round((station.pm25 || 55) * timeScale * 10) / 10} µg/m³</span></div>
                    <div>PM10: <span className="font-mono text-white font-bold">{Math.round((station.pm10 || 95) * timeScale * 10) / 10} µg/m³</span></div>
                    <div>NO2: <span className="font-mono text-white">{Math.round((station.no2 || 25) * timeScale)} µg/m³</span></div>
                    <div>SO2: <span className="font-mono text-white">{Math.round((station.so2 || 12) * timeScale)} µg/m³</span></div>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {(twinData?.hotspots || []).map((h, idx) => (
          <Marker key={idx} position={[h.lat, h.lon]} icon={createHotspotIcon()}>
            <Popup>
              <div className="p-1 space-y-1 text-xs">
                <div className="font-bold text-rose-400 flex items-center gap-1"><Flame className="w-3.5 h-3.5" aria-hidden="true" /> Hotspot: {h.name}</div>
                <div className="text-slate-300 font-mono font-bold">AQI {Math.round(h.aqi * timeScale)} ({h.severity})</div>
                <p className="text-[11px] text-slate-300">{h.dominant_cause}</p>
              </div>
            </Popup>
          </Marker>
        ))}

        {(twinData?.neighbourhoods || []).map((nb) => {
          const dynamicNbAqi = Math.round(nb.current_aqi * timeScale);
          const circleColor = getAQIColor(dynamicNbAqi);
          return (
            <Circle key={nb.id} center={[nb.lat, nb.lon]} radius={900} pathOptions={{ color: circleColor, fillColor: circleColor, fillOpacity: 0.14, weight: 1.5, dashArray: '4, 4' }}>
              <MapTooltip direction="center" permanent={false} opacity={0.95}>
                <div className="text-xs font-sans text-center">
                  <span className="font-bold block text-white">{nb.name}</span>
                  <span className="font-mono font-bold text-[#9DC4B5]">{dynamicNbAqi} AQI</span>
                </div>
              </MapTooltip>
            </Circle>
          );
        })}

        {plumeLineCoords.length > 0 && (
          <Polyline positions={plumeLineCoords} pathOptions={{ color: isPlaybackLive ? '#93A392' : '#f59e0b', weight: 3.5, dashArray: '8, 8', opacity: 0.85 }}>
            <MapTooltip sticky>
              <span className="text-xs font-mono">Plume Corridor ({activeWindSpeed} km/h from {activeWindDir}° → heading {activeHeading}°)</span>
            </MapTooltip>
          </Polyline>
        )}

        {plumeTrajectory.map((pt, i) => (
          <Circle key={i} center={[pt.lat, pt.lon]} radius={pt.plume_width_meters || 600} pathOptions={{ color: isPlaybackLive ? '#93A392' : '#d97706', fillColor: isPlaybackLive ? '#9DC4B5' : '#b45309', fillOpacity: 0.15, weight: 1 }} />
        ))}
      </MapContainer>

      <div className="absolute top-4 left-14 z-[1000] bg-dark-surface/95 border border-dark-border rounded-xl p-1.5 shadow-2xl backdrop-blur-md flex items-center gap-1">
        {Object.values(BASEMAP_PRESETS).map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => setActiveBasemap(preset.id)}
            aria-label={`Switch basemap to ${preset.name}`}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeBasemap === preset.id ? 'bg-brand-500 text-white shadow-md' : 'text-slate-300 hover:text-white hover:bg-dark-bg'
            }`}
            title={preset.subtitle}
          >
            <span aria-hidden="true">{preset.icon}</span>
            <span className="hidden md:inline">{preset.name}</span>
          </button>
        ))}
        <div className="w-[1px] h-5 bg-dark-border mx-1" />
        <button
          type="button"
          onClick={() => setShowAllIndiaPins(!showAllIndiaPins)}
          aria-pressed={showAllIndiaPins}
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            showAllIndiaPins ? 'bg-brand-500/25 text-[#9DC4B5] border border-brand-500/40 shadow-sm' : 'text-slate-300 hover:text-white'
          }`}
          title="Toggle All-India 108 Cities Pins"
        >
          <span aria-hidden="true">🇮🇳</span>
          <span className="hidden sm:inline">India Grid</span>
        </button>
      </div>

      <div className="absolute top-4 right-4 z-[1000] bg-dark-surface/95 border border-dark-border rounded-xl p-3.5 shadow-2xl backdrop-blur-md max-w-xs text-xs space-y-2.5">
        <div className="flex items-center justify-between border-b border-dark-border pb-2">
          <span className="font-bold text-white flex items-center gap-1.5"><Compass className="w-4 h-4 text-brand-400" aria-hidden="true" /> {selectedCity} Telemetry</span>
          <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-bold ${isPlaybackLive ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
            {isPlaybackLive ? 'LIVE' : currentPlayback.display_time}
          </span>
        </div>
        <div className="space-y-1 text-white">
          <div>Wind Vector: <span className="font-mono text-white font-semibold">{activeWindDir}° ({activeWindSpeed} km/h)</span></div>
          <div>Advection Heading: <span className="font-mono text-white font-semibold">{activeHeading}°</span></div>
          <div>Plume Regime: <span className="text-[#9DC4B5] font-semibold">{dispersionRegime}</span></div>
          <div>Temporal Slice AQI: <span className="font-mono font-bold text-white">{currentPlayback.aqi || twinData?.city?.avg_aqi}</span></div>
        </div>
        <div className="text-[10px] text-white pt-1 border-t border-dark-border">
          Active Layer: <span className="font-mono text-white uppercase font-bold">{activeLayer}</span> ({layerData?.unit})
        </div>
      </div>

      <div className="absolute bottom-4 left-4 z-[1000] bg-dark-surface/95 border border-dark-border rounded-xl p-3 shadow-xl backdrop-blur-md text-[11px] space-y-1.5">
        <div className="font-bold text-white mb-1">CPCB AQI Scale</div>
        {[['bg-emerald-500', '0 - 50 Good'], ['bg-lime-500', '51 - 100 Satisfactory'], ['bg-amber-500', '101 - 200 Moderate'], ['bg-orange-500', '201 - 300 Poor'], ['bg-red-500', '301+ Very Poor / Severe']].map(([dot, text]) => (
          <div key={text} className="flex items-center gap-2"><span className={`w-3 h-3 rounded-full ${dot}`} /><span className="text-white font-medium">{text}</span></div>
        ))}
      </div>
    </div>
  );
}
