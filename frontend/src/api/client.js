import axios from 'axios';

const api = axios.create({
  baseURL: '/api/v1',
  timeout: 15000,
});

// Interceptor for JWT auth token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('urbanair_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const getDashboardStats = (city = 'Kharagpur') => api.get(`/dashboard/stats?city=${city}`);
export const getLiveAqi = (city = 'Kharagpur') => api.get(`/aqi/live?city=${city}`);
export const getSupportedCities = () => api.get('/aqi/cities');
export const getSupportedStates = () => api.get('/aqi/states');
export const getIndiaOverview = () => api.get('/aqi/india-overview');
export const getDigitalTwinOverview = (city = 'Kharagpur') => api.get(`/digital-twin/overview?city=${city}`);
export const getDigitalTwinLayers = (city = 'Kharagpur', pollutant = 'aqi') => api.get(`/digital-twin/layers?city=${city}&pollutant=${pollutant}`);
export const getDigitalTwinHistory = (city = 'Kharagpur', hours = 24) => api.get(`/digital-twin/history?city=${city}&hours=${hours}`);
export const getForecast = (city = 'Kharagpur') => api.get(`/forecast?city=${city}`);
export const getSourceAttribution = (city = 'Kharagpur') => api.get(`/source-attribution?city=${city}`);
export const getRouteRecommendation = (data) => api.post('/routes/recommend', data);
export const getExposureSummary = (role = 'citizen') => api.get(`/exposure/summary?role=${encodeURIComponent(role)}`);
export const recordExposure = (data) => api.post('/exposure/record', data);
export const deleteExposureRecord = (recordId) => api.delete(`/exposure/record/${recordId}`);
export const getEquityIndex = (city = 'Kharagpur') => api.get(`/equity?city=${city}`);
export const getAnomalies = (city = 'Kharagpur') => api.get(`/anomalies?city=${city}`);
export const getDispersion = (city = 'Kharagpur', lat, lon) => api.get(`/dispersion?city=${city}${lat ? `&source_lat=${lat}&source_lon=${lon}` : ''}`);
export const simulateScenario = (data) => api.post('/scenarios/simulate', data);
export const getCommunityReports = (status, city) => {
  const params = new URLSearchParams();
  if (status) params.append('status', status);
  if (city && city !== 'All Cities') params.append('city', city);
  const q = params.toString();
  return api.get(`/community/reports${q ? `?${q}` : ''}`);
};
export const getReportsSummary = () => api.get('/community/summary');
export const submitCommunityReport = (formData) => api.post('/community/reports', formData, {
  headers: { 'Content-Type': 'multipart/form-data' },
});
export const updateReportStatus = (id, status, notes) => api.patch(`/community/reports/${id}/status?status=${status}${notes ? `&admin_notes=${encodeURIComponent(notes)}` : ''}`);
export const deleteCommunityReport = (id) => api.delete(`/community/reports/${id}`);
export const getSensitiveLocations = (city = 'Kharagpur') => api.get(`/sensitive-locations?city=${city}`);
export const getIndoorStatus = (city = 'Kharagpur') => api.get(`/indoor-outdoor/status?city=${encodeURIComponent(city)}`);
export const recordIndoorReading = (data) => api.post('/indoor-outdoor/record', data);
export const sendChatMessage = (data) => api.post('/chat', data);
export const getLlmStatus = () => api.get('/chat/status');
export const saveLlmKey = (data) => api.post('/chat/save-key', data);
export const planOutdoorActivity = (data) => api.post('/planner/activity', data);
export const planOutdoorEvent = (data) => api.post('/planner/event', data);

// Global Geocoding & Any-Area Air Quality Inspection
export const searchLocations = (query) => api.get(`/geo/search?q=${encodeURIComponent(query)}`);
export const inspectLocation = (lat, lon, name) => api.get(`/geo/inspect?lat=${lat}&lon=${lon}${name ? `&name=${encodeURIComponent(name)}` : ''}`);
export const addOrActivateCity = (cityData) => api.post('/geo/add-city', cityData);

export default api;
