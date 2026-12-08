import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Popup, Tooltip as MapTooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import { MapPin, Compass, ShieldAlert } from 'lucide-react';
import { BASEMAP_PRESETS } from '../digitalTwin/twinConstants';

const origIcon = L.divIcon({
  className: 'route-orig-icon',
  html: '<div style="background-color:#10b981;width:22px;height:22px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 14px #10b981;display:flex;align-items:center;justify-content:center;font-size:10px;color:#fff;font-weight:bold;">A</div>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
  popupAnchor: [0, -12],
});

const destIcon = L.divIcon({
  className: 'route-dest-icon',
  html: '<div style="background-color:#ef4444;width:22px;height:22px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 14px #ef4444;display:flex;align-items:center;justify-content:center;font-size:10px;color:#fff;font-weight:bold;">B</div>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
  popupAnchor: [0, -12],
});

function MapBoundsController({ origin, dest, activePolyline }) {
  const map = useMap();
  useEffect(() => {
    if (origin?.lat && dest?.lat) {
      if (activePolyline?.length > 1) {
        map.fitBounds(activePolyline, { padding: [40, 40], maxZoom: 16 });
      } else {
        map.fitBounds([[origin.lat, origin.lon], [dest.lat, dest.lon]], { padding: [40, 40], maxZoom: 16 });
      }
    }
  }, [origin, dest, activePolyline, map]);
  return null;
}

export default function RouteMapAndOptions({
  originLocation,
  destLocation,
  options,
  activeRoute,
  selectedRouteId,
  setSelectedRouteId,
  activeBasemap,
  setActiveBasemap,
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 bg-dark-surface border border-dark-border rounded-2xl overflow-hidden shadow-2xl h-[540px] relative">
        <MapContainer center={[originLocation.lat, originLocation.lon]} zoom={13} scrollWheelZoom className="w-full h-full">
          <MapBoundsController origin={originLocation} dest={destLocation} activePolyline={activeRoute?.route_polyline} />
          {BASEMAP_PRESETS[activeBasemap].layers.map((layer, index) => (
            <TileLayer key={`${activeBasemap}-${index}`} url={layer.url} attribution={layer.attribution} maxZoom={layer.maxZoom} />
          ))}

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

          {options.map((opt) => {
            const isSelected = opt.id === selectedRouteId;
            const color = opt.id.includes('green') ? '#10b981' : opt.id.includes('balanced') ? '#06b6d4' : '#f97316';
            return (
              <Polyline
                key={opt.id}
                positions={opt.route_polyline || []}
                pathOptions={{ color, weight: isSelected ? 6.0 : 3.0, opacity: isSelected ? 1.0 : 0.4, dashArray: opt.id.includes('green') ? undefined : '7, 7' }}
                eventHandlers={{ click: () => setSelectedRouteId(opt.id) }}
              >
                <MapTooltip sticky>
                  <span className="text-xs font-mono font-bold">{opt.name} ({opt.distance_km} km | {opt.duration_minutes} min)</span>
                </MapTooltip>
              </Polyline>
            );
          })}
        </MapContainer>

        <div className="absolute top-4 left-4 z-[1000] bg-dark-surface/95 border border-dark-border rounded-xl p-3 shadow-xl text-xs max-w-sm space-y-1 backdrop-blur-md">
          <div className="font-bold text-white flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-brand-400" aria-hidden="true" />
            {originLocation.name} → {destLocation.name}
          </div>
          <div className="flex items-center gap-2 pt-0.5 text-[11px]">
            <span className="text-white/80">Active Selected Route:</span>
            <span className="font-bold text-white">{activeRoute?.name || 'Eco-Clean Pathway'}</span>
          </div>
        </div>

        <div className="absolute top-4 right-4 z-[1000] bg-dark-surface/95 border border-dark-border rounded-xl p-1.5 shadow-xl flex items-center gap-1 text-xs backdrop-blur-md">
          {Object.values(BASEMAP_PRESETS).map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => setActiveBasemap(preset.id)}
              className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                activeBasemap === preset.id ? 'bg-brand-500 text-white font-bold' : 'text-white/80 hover:text-white'
              }`}
            >
              <span aria-hidden="true">{preset.icon}</span> {preset.name}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white flex items-center gap-1.5">
            <Compass className="w-4 h-4 text-brand-400" aria-hidden="true" /> All Alternative Routes ({options.length})
          </h2>
          <span className="text-xs text-white/80 font-medium">Select to Inspect</span>
        </div>

        {options.map((opt) => {
          const isSelected = opt.id === selectedRouteId;
          const isGreen = opt.id.includes('green');
          const isBalanced = opt.id.includes('balanced');
          const activeStyles = isGreen
            ? 'bg-emerald-950/25 border-emerald-500 shadow-xl ring-1 ring-emerald-500/50'
            : isBalanced
              ? 'bg-brand-500/15 border-brand-500 shadow-xl ring-1 ring-brand-500/50'
              : 'bg-orange-950/25 border-orange-500 shadow-xl ring-1 ring-orange-500/50';

          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedRouteId(opt.id)}
              className={`w-full text-left p-4 rounded-xl border transition-all ${isSelected ? activeStyles : 'bg-dark-surface border-dark-border hover:border-brand-500/40'}`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className={`text-sm font-bold ${isSelected ? 'text-white' : 'text-white/90'}`}>{opt.name}</span>
                {isGreen && <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">LOWEST EXPOSURE</span>}
                {isBalanced && <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-500/20 text-[#9DC4B5] border border-cyan-500/40">BALANCED</span>}
                {!isGreen && !isBalanced && <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-orange-500/20 text-orange-300 border border-orange-500/40">FASTEST</span>}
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
                {opt.hotspot_warning && <div className="text-[10px] text-amber-300 font-medium pt-0.5">⚠️ {opt.hotspot_warning}</div>}
              </div>
            </button>
          );
        })}

        <div className="p-3 bg-dark-surface border border-dark-border rounded-xl text-[11px] text-white/80 flex items-start gap-2 shadow">
          <ShieldAlert className="w-4 h-4 text-brand-400 shrink-0 mt-0.5" aria-hidden="true" />
          <span>Disclaimer: Route exposure estimates combine road distance with continuous CPCB CAAQMS ambient PM2.5/PM10 concentration proxies.</span>
        </div>
      </div>
    </div>
  );
}
