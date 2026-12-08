import L from 'leaflet';

export const BASEMAP_PRESETS = {
  osm: {
    id: 'osm',
    name: 'Street Map',
    subtitle: 'Global street names, roads & landmarks',
    icon: '🗺️',
    layers: [
      {
        url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      },
    ],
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
        maxZoom: 18,
      },
      {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        attribution: '&copy; Esri',
        maxZoom: 18,
      },
    ],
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
        maxZoom: 16,
      },
      {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
        attribution: '&copy; Esri',
        maxZoom: 16,
      },
    ],
  },
};

export const KHARAGPUR_LANDMARKS = [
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
    pm10: 98.2,
  },
  {
    id: 'rly_stn',
    name: 'Kharagpur Railway Junction',
    shortName: 'Railway Junction',
    icon: '🚂',
    lat: 22.34,
    lon: 87.32,
    zoom: 15,
    desc: 'Major South Eastern Railway passenger hub with world-renowned long platform and high transit congestion.',
    category: 'Transit & Transport Hub',
    baselineAqi: 152,
    pm25: 112.5,
    pm10: 184.0,
  },
  {
    id: 'golbazar',
    name: 'Golbazar Commercial Hub',
    shortName: 'Golbazar Market',
    icon: '🛍️',
    lat: 22.338,
    lon: 87.328,
    zoom: 15,
    desc: 'Central commercial and retail bazaar with dense pedestrian volume, three-wheelers, and commercial traffic.',
    category: 'Commercial District',
    baselineAqi: 138,
    pm25: 94.0,
    pm10: 156.0,
  },
  {
    id: 'nimpura',
    name: 'Nimpura Industrial Corridor',
    shortName: 'Nimpura Industrial',
    icon: '🏭',
    lat: 22.36,
    lon: 87.275,
    zoom: 15,
    desc: 'Heavy manufacturing estate, engineering works and railway freight marshalling yard near NH16.',
    category: 'Industrial Zone (High Emissions)',
    baselineAqi: 174,
    pm25: 138.0,
    pm10: 242.0,
  },
  {
    id: 'bc_roy',
    name: 'Dr. B. C. Roy Multi-Speciality Hospital',
    shortName: 'B.C. Roy Hospital',
    icon: '🏥',
    lat: 22.321,
    lon: 87.308,
    zoom: 16,
    desc: 'Major 400-bed hospital facility requiring stringent air quality buffer protection.',
    category: 'Sensitive Medical Receptor',
    baselineAqi: 84,
    pm25: 52.0,
    pm10: 89.0,
  },
  {
    id: 'inda_malancha',
    name: 'Inda & Malancha Suburb',
    shortName: 'Inda / Malancha',
    icon: '🏘️',
    lat: 22.352,
    lon: 87.305,
    zoom: 15,
    desc: 'Mixed residential-commercial belt connecting the city to the Kharagpur-Midnapore highway.',
    category: 'Residential Suburb',
    baselineAqi: 114,
    pm25: 78.0,
    pm10: 125.0,
  },
];

export const getAQIColor = (aqi) => {
  if (aqi <= 50) return '#10b981';
  if (aqi <= 100) return '#84cc16';
  if (aqi <= 200) return '#f59e0b';
  if (aqi <= 300) return '#f97316';
  return '#ef4444';
};

export const createStationIcon = (aqi) => {
  const color = getAQIColor(aqi || 100);
  return L.divIcon({
    className: 'custom-station-icon',
    html: `<div style="background-color:${color};width:34px;height:34px;border-radius:50%;border:3px solid #111827;box-shadow:0 0 15px ${color};display:flex;align-items:center;justify-content:center;font-family:monospace;font-size:11px;font-weight:bold;color:#fff;">${Math.round(aqi)}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -18],
  });
};

export const createIndiaCityPin = (aqi, aqiColor) =>
  L.divIcon({
    className: 'custom-india-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;background-color:${aqiColor};color:#fff;width:26px;height:26px;border-radius:50%;border:2px solid #0f172a;box-shadow:0 2px 8px rgba(0,0,0,0.7),0 0 10px ${aqiColor}88;font-family:monospace;font-size:10px;font-weight:800;cursor:pointer;">${Math.round(aqi)}</div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -14],
  });

export const createLandmarkBadge = (name, icon, aqi, aqiColor) =>
  L.divIcon({
    className: 'custom-landmark-badge',
    html: `<div style="display:inline-flex;align-items:center;gap:5px;background:rgba(15,23,42,0.94);border:1.5px solid ${aqiColor};border-radius:9999px;padding:3px 9px;box-shadow:0 4px 14px rgba(0,0,0,0.65);white-space:nowrap;cursor:pointer;transform:translate(-50%,-100%);"><span style="font-size:13px;">${icon}</span><span style="font-size:11px;font-weight:700;color:#f8fafc;">${name}</span><span style="background:${aqiColor};color:#fff;font-size:10px;font-weight:800;border-radius:9999px;padding:1px 6px;font-family:monospace;">${Math.round(aqi)}</span></div>`,
    iconSize: [140, 30],
    iconAnchor: [70, 30],
  });

export const createSearchedPin = (name, aqi, aqiColor) =>
  L.divIcon({
    className: 'custom-searched-badge',
    html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);"><div style="display:flex;align-items:center;gap:6px;background:rgba(15,23,42,0.96);border:2px solid ${aqiColor};border-radius:9999px;padding:4px 10px;box-shadow:0 0 20px ${aqiColor}66,0 6px 16px rgba(0,0,0,0.7);white-space:nowrap;"><span style="font-size:14px;">📍</span><span style="font-size:12px;font-weight:800;color:#fff;">${name}</span><span style="background:${aqiColor};color:#fff;font-size:11px;font-weight:800;border-radius:9999px;padding:1px 7px;font-family:monospace;">${Math.round(aqi)} AQI</span></div><div style="width:2px;height:12px;background:${aqiColor};"></div><div style="width:8px;height:8px;border-radius:50%;background:${aqiColor};"></div></div>`,
    iconSize: [180, 52],
    iconAnchor: [90, 52],
  });

export const createHotspotIcon = () =>
  L.divIcon({
    className: 'custom-hotspot-icon',
    html: '<div style="background-color:#dc2626;width:28px;height:28px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 20px #ef4444;display:flex;align-items:center;justify-content:center;color:#fff;font-size:13px;">⚠️</div>',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
