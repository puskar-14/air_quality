import React, { useState, useEffect, useMemo } from 'react';
import { User, Activity, ShieldCheck, CheckCircle2, TrendingDown, MapPin, RefreshCw, AlertTriangle } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useApp } from '../context/AppContext';
import { getExposureSummary, recordExposure, deleteExposureRecord, getLiveAqi } from '../api/client';
import { calculateExposureDose } from '../utils/aqiUtils';
import ExposureLogForm from '../components/exposure/ExposureLogForm';
import ExposureHistoryTable from '../components/exposure/ExposureHistoryTable';

export default function PersonalExposurePage() {
  const { selectedCity, userRole, lastRefreshed } = useApp();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [submittedMessage, setSubmittedMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [activityType, setActivityType] = useState('Walking');
  const [duration, setDuration] = useState(30);
  const [locationName, setLocationName] = useState(`${selectedCity} City Center`);
  const [avgPm25, setAvgPm25] = useState(64.0);
  const [filterType, setFilterType] = useState('ALL');
  const [searchFilter, setSearchFilter] = useState('');

  useEffect(() => {
    setLocationName(`${selectedCity} City Center`);
    getLiveAqi(selectedCity)
      .then((res) => {
        if (res.data?.pollutants?.pm25?.value) setAvgPm25(Math.round(res.data.pollutants.pm25.value));
        else if (res.data?.current_aqi) setAvgPm25(Math.round(res.data.current_aqi * 0.55));
      })
      .catch(() => {});
  }, [selectedCity]);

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

  const livePreview = useMemo(() => calculateExposureDose(activityType, duration, avgPm25), [activityType, duration, avgPm25]);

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
        role: userRole,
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

  const applyPreset = (type, mins, loc) => {
    setActivityType(type);
    setDuration(mins);
    if (loc) setLocationName(loc);
  };

  const records = summary?.records || [];
  const filteredRecords = useMemo(
    () =>
      records.filter((r) => {
        const matchesType = filterType === 'ALL' || r.activity_type.toLowerCase() === filterType.toLowerCase();
        const matchesSearch = !searchFilter.trim()
          || r.location_name?.toLowerCase().includes(searchFilter.toLowerCase())
          || r.activity_type?.toLowerCase().includes(searchFilter.toLowerCase());
        return matchesType && matchesSearch;
      }),
    [records, filterType, searchFilter]
  );

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto text-white">
      <div className="bg-dark-surface border border-dark-border rounded-2xl p-5 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-5 backdrop-blur-md">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-brand-500/20 text-[#9DC4B5] border border-brand-500/30 font-bold uppercase tracking-wider">
              Personal Exposure Ledger • {userRole.toUpperCase()} PROFILE
            </span>
            <span className="text-[11px] text-[#e5f3ed] font-medium flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-brand-400" aria-hidden="true" /> {selectedCity}
            </span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <User className="w-7 h-7 text-brand-400" aria-hidden="true" /> Personal Pollution Exposure Tracking
          </h1>
          <p className="text-xs text-[#e5f3ed] mt-1.5 max-w-2xl leading-relaxed">
            Calculates cumulative inhaled particulate burden:
            <span className="font-mono text-[#9DC4B5] font-semibold ml-1">Dose (µg) = Ambient PM2.5 × Duration (hrs) × Breathing Factor</span>
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
          {[
            ['7-Day Dose', summary?.cumulative_dose_ug ?? 0, 'µg', 'text-white'],
            ['Outdoor Time', summary?.total_outdoor_minutes ?? 0, 'min', 'text-white'],
            ['Logs Saved', records.length, 'sessions', 'text-brand-300'],
          ].map(([label, val, unit, cls]) => (
            <div key={label} className="bg-dark-bg/90 border border-dark-border rounded-xl p-3 text-center min-w-[110px] sm:min-w-[125px]">
              <span className="text-[#9DC4B5] block text-[10px] font-bold uppercase tracking-wider">{label}</span>
              <span className={`font-extrabold text-lg sm:text-xl ${cls}`}>
                {val} <span className="text-xs text-[#9DC4B5]">{unit}</span>
              </span>
            </div>
          ))}
        </div>
      </div>

      {submittedMessage && (
        <div role="status" aria-live="polite" className="p-3.5 bg-emerald-950/60 border border-emerald-500/50 rounded-xl text-emerald-200 text-xs font-semibold flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" /><span>{submittedMessage}</span></div>
          <button type="button" aria-label="Dismiss notification" onClick={() => setSubmittedMessage(null)} className="text-emerald-400 hover:text-white text-xs cursor-pointer">✕</button>
        </div>
      )}

      {errorMessage && (
        <div role="alert" className="p-3.5 bg-rose-950/60 border border-rose-500/50 rounded-xl text-rose-200 text-xs font-semibold flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" /><span>{errorMessage}</span></div>
          <button type="button" aria-label="Dismiss error" onClick={() => setErrorMessage(null)} className="text-rose-400 hover:text-white text-xs cursor-pointer">✕</button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-dark-surface border border-dark-border rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-dark-border/60 pb-3">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <Activity className="w-5 h-5 text-brand-400" aria-hidden="true" /> 7-Day Inhaled Particulate Burden Profile
              </h2>
              <p className="text-xs text-[#e5f3ed]">Daily cumulative PM2.5 proxy (µg) dynamically calculated from your saved activity logs</p>
            </div>
            <button type="button" onClick={fetchSummary} className="p-1.5 rounded-lg bg-dark-bg border border-dark-border text-white hover:text-[#9DC4B5] transition-colors self-start sm:self-auto flex items-center gap-1.5 text-xs font-medium">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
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
                    if (!active || !payload?.length) return null;
                    const data = payload[0].payload;
                    return (
                      <div className="bg-[#18221b] border border-brand-500/40 rounded-xl p-3 shadow-2xl text-xs space-y-1">
                        <p className="font-extrabold text-white text-sm border-b border-dark-border pb-1">{data.day} ({data.date})</p>
                        <p className="text-[#9DC4B5] font-semibold flex justify-between gap-4"><span>Inhaled PM2.5 Dose:</span><span className="font-mono text-white font-bold">{data.exposure_score} µg</span></p>
                        <p className="text-[#e5f3ed] flex justify-between gap-4"><span>Outdoor Activity Time:</span><span className="font-mono text-white">{data.outdoor_mins} mins</span></p>
                        <p className="text-[#e5f3ed] flex justify-between gap-4"><span>Logged Sessions:</span><span className="font-mono text-brand-300 font-bold">{data.activities_count || 0}</span></p>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="exposure_score" fill="#93A392" name="Inhaled Dose" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="pt-3 border-t border-dark-border/60 space-y-2.5">
            <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-brand-400" aria-hidden="true" /> Personalized Exposure Mitigation Advisory
            </span>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {(summary?.recommendations || []).map((rec, i) => (
                <div key={i} className="flex items-start gap-2 text-xs text-[#e5f3ed] bg-dark-bg/80 p-3 rounded-xl border border-dark-border/80 shadow-sm leading-relaxed">
                  <TrendingDown className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{rec}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <ExposureLogForm
          selectedCity={selectedCity} activityType={activityType} setActivityType={setActivityType}
          duration={duration} setDuration={setDuration} avgPm25={avgPm25} setAvgPm25={setAvgPm25}
          locationName={locationName} setLocationName={setLocationName} livePreview={livePreview}
          submitting={submitting} summaryDisclaimer={summary?.disclaimer}
          applyPreset={applyPreset} handleLogActivity={handleLogActivity}
        />
      </div>

      <ExposureHistoryTable
        records={records} filteredRecords={filteredRecords} searchFilter={searchFilter}
        setSearchFilter={setSearchFilter} filterType={filterType} setFilterType={setFilterType}
        selectedCity={selectedCity} applyPreset={applyPreset}
        deletingId={deletingId} handleDeleteRecord={handleDeleteRecord}
      />
    </div>
  );
}
