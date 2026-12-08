import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { getExposureSummary, recordExposure, deleteExposureRecord, getLiveAqi } from '../api/client';
import { BREATHING_RATES, calculateExposureDose } from '../utils/aqiUtils';
import { formatIndianDateTime } from '../utils/formatters';
import { 
  User, Activity, Clock, ShieldCheck, Plus, CheckCircle2, 
  TrendingDown, Trash2, MapPin, Wind, Sparkles, Filter, 
  Flame, Footprints, Bike, Car, Building2, RefreshCw, AlertTriangle
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export default function PersonalExposurePage() {
  const { selectedCity, userRole, lastRefreshed } = useApp();

  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [submittedMessage, setSubmittedMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);

  // Form Inputs
  const [activityType, setActivityType] = useState('Walking');
  const [duration, setDuration] = useState(30);
  const [locationName, setLocationName] = useState(`${selectedCity} City Center`);
  const [avgPm25, setAvgPm25] = useState(64.0);
  const [filterType, setFilterType] = useState('ALL');
  const [searchFilter, setSearchFilter] = useState('');

  // Update default location when active city changes
  useEffect(() => {
    setLocationName(`${selectedCity} City Center`);
    // Attempt to fetch current live PM2.5 for the city
    getLiveAqi(selectedCity)
      .then((res) => {
        if (res.data?.pollutants?.pm25?.value) {
          setAvgPm25(Math.round(res.data.pollutants.pm25.value));
        } else if (res.data?.current_aqi) {
          // Approximate PM2.5 from AQI if direct reading is not split
          setAvgPm25(Math.round(res.data.current_aqi * 0.55));
        }
      })
      .catch(() => {});
  }, [selectedCity]);

  // Fetch exposure summary and records
  const fetchSummary = async () => {
    setLoading(true);
    try {
      const res = await getExposureSummary(userRole);
      setSummary(res.data);
    } catch (err) {
      console.error('Error fetching exposure summary:', err);
      setErrorMessage('Could not load exposure logs. Server might be restarting.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, [userRole, lastRefreshed]);

  const breathingRates = BREATHING_RATES;

  // Real-time dose calculation preview
  const livePreview = useMemo(
    () => calculateExposureDose(activityType, duration, avgPm25),
    [activityType, duration, avgPm25]
  );

  // Submit activity log
  const handleLogActivity = async (e) => {
    if (e) e.preventDefault();
    if (!duration || duration <= 0) return;

    setSubmitting(true);
    setErrorMessage(null);
    try {
      await recordExposure({
        activity_type: activityType,
        duration_minutes: Number(duration),
        location_name: locationName || `${selectedCity} Area`,
        avg_pm25: Number(avgPm25) || 64.0,
        role: userRole
      });
      setSubmittedMessage(`Logged ${duration} min of ${activityType} (${livePreview.dose} µg PM2.5 proxy) to your history!`);
      setTimeout(() => setSubmittedMessage(null), 5000);
      await fetchSummary();
    } catch (err) {
      console.error('Error recording exposure:', err);
      setErrorMessage('Failed to save activity log. Please check server connection.');
    } finally {
      setSubmitting(false);
    }
  };

  // Delete activity log
  const handleDeleteRecord = async (recordId) => {
    setDeletingId(recordId);
    try {
      await deleteExposureRecord(recordId);
      setSubmittedMessage('Activity record deleted.');
      setTimeout(() => setSubmittedMessage(null), 3000);
      await fetchSummary();
    } catch (err) {
      console.error('Error deleting record:', err);
      setErrorMessage('Failed to delete log entry.');
    } finally {
      setDeletingId(null);
    }
  };

  // Quick preset chips
  const applyPreset = (type, mins, loc) => {
    setActivityType(type);
    setDuration(mins);
    if (loc) setLocationName(loc);
  };

  // Filtered records
  const records = summary?.records || [];
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      const matchesType = filterType === 'ALL' || r.activity_type.toLowerCase() === filterType.toLowerCase();
      const matchesSearch = !searchFilter.trim() || 
        r.location_name?.toLowerCase().includes(searchFilter.toLowerCase()) ||
        r.activity_type?.toLowerCase().includes(searchFilter.toLowerCase());
      return matchesType && matchesSearch;
    });
  }, [records, filterType, searchFilter]);

  const getActivityIcon = (type) => {
    const t = (type || '').toLowerCase();
    if (t.includes('walk')) return <Footprints className="w-4 h-4 text-emerald-400" />;
    if (t.includes('jog') || t.includes('run')) return <Activity className="w-4 h-4 text-amber-400" />;
    if (t.includes('cyc') || t.includes('bike')) return <Bike className="w-4 h-4 text-cyan-400" />;
    if (t.includes('comm')) return <Car className="w-4 h-4 text-purple-400" />;
    return <Building2 className="w-4 h-4 text-blue-400" />;
  };

  const getRiskBadge = (risk) => {
    const r = (risk || '').toUpperCase();
    if (r === 'HIGH') return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40">HIGH</span>;
    if (r === 'ELEVATED') return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">ELEVATED</span>;
    if (r === 'MODERATE') return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-yellow-500/20 text-yellow-300 border border-yellow-500/40">MODERATE</span>;
    return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">LOW</span>;
  };

  const formatDate = (dateStr) => formatIndianDateTime(dateStr, false);

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto text-white">
      {/* Top Header Banner */}
      <div className="bg-dark-surface border border-dark-border rounded-2xl p-5 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-5 backdrop-blur-md">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-brand-500/20 text-[#9DC4B5] border border-brand-500/30 font-bold uppercase tracking-wider">
              Personal Exposure Ledger • {userRole.toUpperCase()} PROFILE
            </span>
            <span className="text-[11px] text-[#e5f3ed] font-medium flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-brand-400" />
              {selectedCity}
            </span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <User className="w-7 h-7 text-brand-400" />
            Personal Pollution Exposure Tracking
          </h1>
          <p className="text-xs text-[#e5f3ed] mt-1.5 max-w-2xl leading-relaxed">
            Calculates your cumulative inhaled particulate burden based on physiological respiratory volume: 
            <span className="font-mono text-[#9DC4B5] font-semibold ml-1">
              Dose (µg) = Ambient PM2.5 × Duration (hrs) × Breathing Factor
            </span>
          </p>
        </div>

        {/* 3 Metric Pills at Header */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
          <div className="bg-dark-bg/90 border border-dark-border rounded-xl p-3 text-center min-w-[110px] sm:min-w-[125px]">
            <span className="text-[#9DC4B5] block text-[10px] font-bold uppercase tracking-wider">7-Day Dose</span>
            <span className="font-extrabold text-white text-lg sm:text-xl">
              {summary?.cumulative_dose_ug !== undefined ? summary.cumulative_dose_ug : 0} <span className="text-xs text-[#9DC4B5]">µg</span>
            </span>
          </div>
          <div className="bg-dark-bg/90 border border-dark-border rounded-xl p-3 text-center min-w-[110px] sm:min-w-[125px]">
            <span className="text-[#9DC4B5] block text-[10px] font-bold uppercase tracking-wider">Outdoor Time</span>
            <span className="font-extrabold text-white text-lg sm:text-xl">
              {summary?.total_outdoor_minutes !== undefined ? summary.total_outdoor_minutes : 0} <span className="text-xs text-[#9DC4B5]">min</span>
            </span>
          </div>
          <div className="bg-dark-bg/90 border border-dark-border rounded-xl p-3 text-center min-w-[110px] sm:min-w-[125px]">
            <span className="text-[#9DC4B5] block text-[10px] font-bold uppercase tracking-wider">Logs Saved</span>
            <span className="font-extrabold text-brand-300 text-lg sm:text-xl">
              {records.length} <span className="text-xs text-[#9DC4B5]">sessions</span>
            </span>
          </div>
        </div>
      </div>

      {/* Alerts / Feedback Toasts */}
      {submittedMessage && (
        <div
          role="status"
          aria-live="polite"
          className="p-3.5 bg-emerald-950/60 border border-emerald-500/50 rounded-xl text-emerald-200 text-xs font-semibold flex items-center justify-between shadow-lg animate-fadeIn"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
            <span>{submittedMessage}</span>
          </div>
          <button type="button" aria-label="Dismiss notification" onClick={() => setSubmittedMessage(null)} className="text-emerald-400 hover:text-white text-xs cursor-pointer">✕</button>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="p-3.5 bg-rose-950/60 border border-rose-500/50 rounded-xl text-rose-200 text-xs font-semibold flex items-center justify-between shadow-lg"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
          <button type="button" aria-label="Dismiss error" onClick={() => setErrorMessage(null)} className="text-rose-400 hover:text-white text-xs cursor-pointer">✕</button>
        </div>
      )}

      {/* Main Grid: Weekly Trend & Log Form */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Weekly Trend Bar Chart + Health Tips */}
        <div className="lg:col-span-2 bg-dark-surface border border-dark-border rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-dark-border/60 pb-3">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <Activity className="w-5 h-5 text-brand-400" />
                7-Day Inhaled Particulate Burden Profile
              </h2>
              <p className="text-xs text-[#e5f3ed]">
                Daily cumulative PM2.5 proxy (µg) dynamically calculated from your saved activity logs
              </p>
            </div>
            <button 
              onClick={fetchSummary}
              className="p-1.5 rounded-lg bg-dark-bg border border-dark-border text-white hover:text-[#9DC4B5] transition-colors self-start sm:self-auto flex items-center gap-1.5 text-xs font-medium"
              title="Refresh chart & logs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          <div className="h-64 sm:h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary?.weekly_trend || []} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#232f26" vertical={false} />
                <XAxis dataKey="day" stroke="#93A392" fontSize={11} tickLine={false} tick={{ fill: '#e5f3ed' }} />
                <YAxis stroke="#93A392" fontSize={11} tickLine={false} tick={{ fill: '#e5f3ed' }} unit=" µg" />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-[#18221b] border border-brand-500/40 rounded-xl p-3 shadow-2xl text-xs space-y-1">
                          <p className="font-extrabold text-white text-sm border-b border-dark-border pb-1">
                            {data.day} ({data.date})
                          </p>
                          <p className="text-[#9DC4B5] font-semibold flex items-center justify-between gap-4">
                            <span>Inhaled PM2.5 Dose:</span>
                            <span className="font-mono text-white font-bold">{data.exposure_score} µg</span>
                          </p>
                          <p className="text-[#e5f3ed] flex items-center justify-between gap-4">
                            <span>Outdoor Activity Time:</span>
                            <span className="font-mono text-white">{data.outdoor_mins} mins</span>
                          </p>
                          <p className="text-[#e5f3ed] flex items-center justify-between gap-4">
                            <span>Logged Sessions:</span>
                            <span className="font-mono text-brand-300 font-bold">{data.activities_count || 0}</span>
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="exposure_score" fill="#93A392" name="Inhaled Dose" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Actionable Health Recommendations */}
          <div className="pt-3 border-t border-dark-border/60 space-y-2.5">
            <span className="text-xs font-bold text-white uppercase tracking-wider block flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-brand-400" />
              Personalized Exposure Mitigation Advisory
            </span>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {(summary?.recommendations || []).map((rec, i) => (
                <div key={i} className="flex items-start gap-2 text-xs text-[#e5f3ed] bg-dark-bg/80 p-3 rounded-xl border border-dark-border/80 shadow-sm leading-relaxed">
                  <TrendingDown className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{rec}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right 1 Col: Log Activity Form */}
        <div className="bg-dark-surface border border-dark-border rounded-2xl p-5 shadow-xl space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-dark-border/60 pb-3">
              <div className="flex items-center gap-2">
                <Plus className="w-5 h-5 text-brand-400" />
                <h3 className="text-base font-bold text-white">Log Outdoor Activity</h3>
              </div>
              <span className="text-[10px] font-mono text-[#9DC4B5] bg-brand-500/10 px-2 py-0.5 rounded border border-brand-500/20">
                Auto-Persisting
              </span>
            </div>

            {/* Fast Presets Chips */}
            <div className="mt-3">
              <label className="text-[11px] font-bold text-[#9DC4B5] uppercase tracking-wider block mb-1.5">
                Quick Activity Presets
              </label>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => applyPreset('Walking', 30, `${selectedCity} Park Walk`)}
                  className="px-2.5 py-1 rounded-lg bg-dark-bg hover:bg-brand-500/20 border border-dark-border text-xs text-white font-medium transition-colors flex items-center gap-1"
                >
                  <Footprints className="w-3 h-3 text-emerald-400" /> 30m Walk
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('Jogging', 45, `${selectedCity} Stadium Track`)}
                  className="px-2.5 py-1 rounded-lg bg-dark-bg hover:bg-brand-500/20 border border-dark-border text-xs text-white font-medium transition-colors flex items-center gap-1"
                >
                  <Activity className="w-3 h-3 text-amber-400" /> 45m Jog
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('Cycling', 25, `${selectedCity} Green Corridor`)}
                  className="px-2.5 py-1 rounded-lg bg-dark-bg hover:bg-brand-500/20 border border-dark-border text-xs text-white font-medium transition-colors flex items-center gap-1"
                >
                  <Bike className="w-3 h-3 text-cyan-400" /> 25m Bike
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('Commuting', 40, `${selectedCity} Transit`)}
                  className="px-2.5 py-1 rounded-lg bg-dark-bg hover:bg-brand-500/20 border border-dark-border text-xs text-white font-medium transition-colors flex items-center gap-1"
                >
                  <Car className="w-3 h-3 text-purple-400" /> 40m Transit
                </button>
              </div>
            </div>

            <form onSubmit={handleLogActivity} className="space-y-3.5 text-xs mt-3.5">
              <div>
                <label htmlFor="exposure-activity-select" className="text-white block mb-1 font-semibold flex items-center justify-between">
                  <span>Activity Type</span>
                  <span className="text-[10px] text-[#9DC4B5] font-mono">
                    Rate: {breathingRates[activityType]}x breathing
                  </span>
                </label>
                <select
                  id="exposure-activity-select"
                  value={activityType}
                  onChange={(e) => setActivityType(e.target.value)}
                  className="w-full bg-dark-bg border border-dark-border rounded-xl p-2.5 text-white font-medium focus:outline-none focus:border-brand-500"
                >
                  <option value="Walking">Walking (1.6x Respiratory Volume)</option>
                  <option value="Jogging">Jogging / Running (3.0x Respiratory Volume)</option>
                  <option value="Cycling">Cycling (2.6x Respiratory Volume)</option>
                  <option value="Commuting">Commuting (1.2x Transit/Auto)</option>
                  <option value="Indoor Work">Indoor Work (0.8x Sedentary Volume)</option>
                </select>
              </div>

              <div>
                <label htmlFor="exposure-duration-input" className="text-white block mb-1 font-semibold flex items-center justify-between">
                  <span>Duration (Minutes)</span>
                  <div className="flex gap-1 text-[10px]">
                    <button type="button" onClick={() => setDuration(Math.max(5, duration - 15))} className="px-1.5 py-0.5 bg-dark-bg border border-dark-border rounded hover:bg-brand-500/20 text-[#9DC4B5]">-15m</button>
                    <button type="button" onClick={() => setDuration(duration + 15)} className="px-1.5 py-0.5 bg-dark-bg border border-dark-border rounded hover:bg-brand-500/20 text-[#9DC4B5]">+15m</button>
                  </div>
                </label>
                <input
                  id="exposure-duration-input"
                  type="number"
                  min="5"
                  max="480"
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="w-full bg-dark-bg border border-dark-border rounded-xl p-2.5 text-white focus:outline-none focus:border-brand-500 font-mono text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="exposure-pm25-input" className="text-white block mb-1 font-semibold">
                    Ambient PM2.5 (µg/m³)
                  </label>
                  <input
                    id="exposure-pm25-input"
                    type="number"
                    min="5"
                    max="999"
                    value={avgPm25}
                    onChange={(e) => setAvgPm25(Number(e.target.value))}
                    className="w-full bg-dark-bg border border-dark-border rounded-xl p-2.5 text-white focus:outline-none focus:border-brand-500 font-mono text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="exposure-location-input" className="text-white block mb-1 font-semibold">Location</label>
                  <input
                    id="exposure-location-input"
                    type="text"
                    value={locationName}
                    onChange={(e) => setLocationName(e.target.value)}
                    placeholder="e.g. MG Road, City Park"
                    className="w-full bg-dark-bg border border-dark-border rounded-xl p-2.5 text-white focus:outline-none focus:border-brand-500 text-xs"
                    required
                  />
                </div>
              </div>

              {/* Live Inhaled Dose Live Calculator Preview */}
              <div className="bg-dark-bg/90 border border-brand-500/30 rounded-xl p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#9DC4B5] uppercase">Calculated Inhaled Dose:</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${livePreview.riskColor}`}>
                    {livePreview.risk} RISK
                  </span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold text-white font-mono">{livePreview.dose}</span>
                  <span className="text-xs text-[#9DC4B5]">µg PM2.5 particulate proxy</span>
                </div>
                <p className="text-[10px] text-[#e5f3ed] leading-tight">
                  Based on {duration}m @ {avgPm25} µg/m³ with {livePreview.rate}x breathing intake multiplier.
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-brand-500 hover:bg-brand-400 font-bold text-white transition-all flex items-center justify-center gap-2 shadow-lg shadow-brand-500/20 cursor-pointer disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Saving Activity Log...</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    <span>Save Outdoor Activity Log</span>
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="p-3 bg-dark-bg/60 border border-dark-border/60 rounded-xl text-[10px] text-[#e5f3ed] leading-relaxed">
            <span className="font-semibold text-white">Environmental Notice: </span>
            {summary?.disclaimer}
          </div>
        </div>
      </div>

      {/* SAVED ACTIVITY LOGS & EXPOSURE TIMELINE TABLE */}
      <div className="bg-dark-surface border border-dark-border rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-dark-border/60 pb-3">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Footprints className="w-5 h-5 text-brand-400" />
                Saved Activity Logs &amp; Exposure History
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand-500/20 text-[#9DC4B5] border border-brand-500/30">
                {filteredRecords.length} of {records.length} Logs
              </span>
            </div>
            <p className="text-xs text-[#e5f3ed] mt-0.5">
              All logged outdoor workouts, commutes, and exposures stored in your local environmental twin
            </p>
          </div>

          {/* Filters & Search */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <input
                type="text"
                aria-label="Filter exposure logs by location"
                placeholder="Filter logs by location..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="bg-dark-bg border border-dark-border rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-brand-500 w-44 sm:w-56"
              />
              {searchFilter && (
                <button
                  type="button"
                  aria-label="Clear location filter"
                  onClick={() => setSearchFilter('')}
                  className="absolute right-2.5 top-2 text-[#9DC4B5] hover:text-white text-xs cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            <select
              aria-label="Filter logs by activity type"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="bg-dark-bg border border-dark-border rounded-xl px-3 py-1.5 text-xs font-semibold text-white focus:outline-none focus:border-brand-500 cursor-pointer"
            >
              <option value="ALL">All Activities</option>
              <option value="Walking">Walking</option>
              <option value="Jogging">Jogging</option>
              <option value="Cycling">Cycling</option>
              <option value="Commuting">Commuting</option>
              <option value="Indoor Work">Indoor Work</option>
            </select>
          </div>
        </div>

        {/* Table View */}
        {filteredRecords.length === 0 ? (
          <div className="py-12 text-center space-y-3 bg-dark-bg/50 rounded-xl border border-dashed border-dark-border">
            <Footprints className="w-10 h-10 text-brand-400 mx-auto opacity-60" aria-hidden="true" />
            <h3 className="text-sm font-bold text-white">No Exposure Logs Found</h3>
            <p className="text-xs text-[#e5f3ed] max-w-md mx-auto">
              {searchFilter || filterType !== 'ALL'
                ? 'No activities match your current filter. Try clearing your search.'
                : 'You have not recorded any activities yet. Use the "Log Outdoor Activity" form above to track your first outdoor run, walk, or commute!'}
            </p>
            {records.length === 0 && (
              <button
                onClick={() => applyPreset('Walking', 30, `${selectedCity} Main Boulevard`)}
                className="px-4 py-2 rounded-xl bg-brand-500/20 hover:bg-brand-500/30 text-[#9DC4B5] border border-brand-500/40 text-xs font-bold transition-colors inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Populate Sample Walk
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-dark-border/80">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-dark-bg/90 border-b border-dark-border text-[#9DC4B5] font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">Date &amp; Time</th>
                  <th className="py-3 px-4">Activity</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Duration</th>
                  <th className="py-3 px-4">Ambient PM2.5</th>
                  <th className="py-3 px-4">Inhaled Dose</th>
                  <th className="py-3 px-4">Risk Level</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-border/50 bg-dark-surface/80">
                {filteredRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-brand-500/10 transition-colors">
                    {/* Date */}
                    <td className="py-3 px-4 whitespace-nowrap font-mono text-white">
                      {formatDate(rec.date)}
                    </td>

                    {/* Activity */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-dark-bg border border-dark-border">
                          {getActivityIcon(rec.activity_type)}
                        </div>
                        <div>
                          <span className="font-bold text-white block">{rec.activity_type}</span>
                          <span className="text-[10px] text-[#9DC4B5]">
                            {rec.breathing_rate_factor || 1.5}x breathing
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Location */}
                    <td className="py-3 px-4 text-white font-medium">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-brand-400 shrink-0" />
                        <span>{rec.location_name}</span>
                      </div>
                    </td>

                    {/* Duration */}
                    <td className="py-3 px-4 whitespace-nowrap font-mono font-semibold text-white">
                      {rec.duration_minutes} min
                    </td>

                    {/* Ambient PM2.5 */}
                    <td className="py-3 px-4 whitespace-nowrap font-mono text-white">
                      {rec.avg_pm25} <span className="text-[10px] text-[#9DC4B5]">µg/m³</span>
                    </td>

                    {/* Inhaled Dose */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-mono font-extrabold text-brand-300 text-sm">
                        {rec.estimated_dose_ug}
                      </span>
                      <span className="text-[10px] text-[#9DC4B5] ml-1">µg</span>
                    </td>

                    {/* Risk Level */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      {getRiskBadge(rec.risk_level)}
                    </td>

                    {/* Action */}
                    <td className="py-3 px-4 whitespace-nowrap text-right">
                      <button
                        onClick={() => handleDeleteRecord(rec.id)}
                        disabled={deletingId === rec.id}
                        className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 transition-colors disabled:opacity-50 cursor-pointer"
                        title="Delete this exposure log"
                      >
                        {deletingId === rec.id ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
