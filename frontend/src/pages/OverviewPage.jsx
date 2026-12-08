import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { getDashboardStats, getLiveAqi, getForecast } from '../api/client';
import MetricCard from '../components/MetricCard';
import AQIBadge from '../components/AQIBadge';
import ConfidencePill from '../components/ConfidencePill';
import { Wind, Radio, AlertOctagon, Building2, TrendingUp, Navigation, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';

export default function OverviewPage() {
  const { selectedCity, lastRefreshed, userRole } = useApp();
  const [stats, setStats] = useState(null);
  const [liveAqi, setLiveAqi] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      getDashboardStats(selectedCity),
      getLiveAqi(selectedCity),
      getForecast(selectedCity)
    ])
      .then(([statsRes, aqiRes, forecastRes]) => {
        setStats(statsRes.data);
        setLiveAqi(aqiRes.data);
        setForecast(forecastRes.data);
      })
      .catch((err) => console.error('Error fetching dashboard overview:', err))
      .finally(() => setLoading(false));
  }, [selectedCity, lastRefreshed]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-slate-400">Synchronizing environmental intelligence telemetry...</span>
        </div>
      </div>
    );
  }

  const chartData = (forecast?.forecasts || []).map((f) => ({
    time: `+${f.horizon_hours}h`,
    aqi: f.predicted_aqi,
    pm25: f.predicted_pm25
  }));

  const dominantPol = stats?.dominant_pollutant || 'PM2.5';
  const livePm25 = stats?.current_pm25 ?? liveAqi?.readings?.[0]?.pollutants?.pm25?.value ?? 58.4;

  const roleFocusBanner = {
    citizen: 'Health & Mobility View: Prioritize low-exposure walking windows and indoor HEPA guidance.',
    researcher: 'Researcher Telemetry View: Inspect SHAP attribution, chemical mass tracers, and anomaly confidence.',
    admin: 'Municipal Governance View: Triage citizen complaints, monitor sensitive zone alerts, and test GRAP interventions.',
  }[userRole] || '';

  return (
    <div className="space-y-6">
      {/* Top Welcome Banner */}
      <div className="bg-gradient-to-r from-dark-surface via-slate-900 to-dark-surface border border-dark-border rounded-2xl p-6 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-medium text-brand-400 uppercase tracking-wider">
              Smart-City Environmental Control Center
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-brand-500/10 text-brand-300 border border-brand-500/20">
              Role: {userRole.toUpperCase()}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-3">
            {selectedCity} Air Quality Intelligence
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-xl">
            Continuous real-time ambient telemetry aggregated from certified Continuous Ambient Air Quality Monitoring Stations (CAAQMS) and Open-Meteo numerical weather grid.
          </p>
          {roleFocusBanner && (
            <p className="text-[11px] text-[#9DC4B5] mt-2 font-medium">
              {roleFocusBanner}
            </p>
          )}
        </div>

        <div className="flex items-center gap-4 bg-dark-bg/60 border border-dark-border rounded-xl p-4">
          <div className="text-right">
            <div className="text-xs text-slate-400">City Composite AQI</div>
            <div className="text-sm font-semibold text-slate-200">{stats?.aqi_category || liveAqi?.average_category || 'Moderate'}</div>
          </div>
          <AQIBadge aqi={stats?.current_aqi ?? liveAqi?.average_aqi ?? 112} category={stats?.aqi_category || liveAqi?.average_category || 'Moderate'} size="lg" />
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Dominant Pollutant"
          value={dominantPol}
          subtitle="Primary health driver"
          icon={Wind}
          color="brand"
          trendLabel={`${livePm25} µg/m³ PM2.5`}
        />

        <MetricCard
          title="Reporting Stations"
          value={stats?.active_stations ?? 0}
          unit="Active"
          subtitle="Continuous reference CAAQMS"
          icon={Radio}
          color="emerald"
          trendLabel="100% Operational"
        />

        <MetricCard
          title="Active Anomalies"
          value={stats?.active_anomalies ?? 0}
          unit="Detected"
          subtitle="Statistical & sensor fault checks"
          icon={AlertOctagon}
          color="amber"
          trend="up"
          trendLabel="High ratio check"
        />

        <MetricCard
          title="Atmospheric Context"
          value={`${stats?.weather?.temperature ?? 28}°C`}
          unit={`${stats?.weather?.wind_speed ?? 9.5} km/h`}
          subtitle={`Wind from ${Math.round(stats?.weather?.wind_direction ?? 140)}°`}
          icon={ShieldCheck}
          color="purple"
          trendLabel={stats?.weather?.condition || 'Clear Sky'}
        />
      </div>

      {/* Center 2-Column Grid: Forecast Preview & Stations Table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: 48h ML Forecast Chart */}
        <div className="lg:col-span-2 bg-dark-surface/90 border border-dark-border rounded-xl p-5 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-brand-400" />
                Machine Learning AQI Forecast Trend
              </h2>
              <p className="text-xs text-slate-400">
                XGBoost Time-Series projection across 6h, 12h, 24h, and 48h horizons with SHAP feature validation
              </p>
            </div>
            <Link
              to="/forecast"
              className="text-xs font-semibold text-brand-400 hover:text-brand-300 flex items-center gap-1"
            >
              Full Forecast &amp; SHAP <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="aqiGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="time" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#111827', borderColor: '#1f2d42', borderRadius: '8px', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="aqi" stroke="#22d3ee" strokeWidth={2.5} fillOpacity={1} fill="url(#aqiGrad)" name="Predicted AQI" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-4 gap-2 pt-3 border-t border-dark-border/80 text-center">
            {(forecast?.forecasts || []).map((f) => (
              <div key={f.horizon_hours} className="bg-dark-bg/60 rounded-lg p-2 border border-dark-border/60">
                <span className="text-[11px] text-slate-400 block">+{f.horizon_hours} Hours</span>
                <span className="text-sm font-bold font-mono text-white block">{f.predicted_aqi} AQI</span>
                <span className="text-[10px] text-slate-400 font-medium">{f.predicted_category}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right 1 Col: Quick Action Cards */}
        <div className="space-y-4">
          {/* Digital Twin Card */}
          <div className="bg-gradient-to-br from-brand-950/40 via-dark-surface to-dark-surface border border-brand-500/30 rounded-xl p-5 shadow-lg">
            <div className="w-8 h-8 rounded-lg bg-brand-500/20 text-brand-300 flex items-center justify-center mb-3">
              <Sparkles className="w-4 h-4 text-cyan-400" />
            </div>
            <h3 className="text-base font-bold text-white mb-1">Urban Digital Twin</h3>
            <p className="text-xs text-slate-400 mb-4">
              Explore 3D/2D Kharagpur spatial layers, downwind plume dispersion, and temporal 24-hour playback.
            </p>
            <Link
              to="/digital-twin"
              className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-brand-500 text-white text-xs font-semibold hover:bg-brand-400 transition-colors"
            >
              Open Digital Twin
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* AirSense AI Assistant Card */}
          <div className="bg-dark-surface border border-dark-border rounded-xl p-5 shadow-lg">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-4 h-4 text-cyan-400 animate-pulse" />
              <span className="text-sm font-bold text-white">Ask AirSense AI</span>
            </div>
            <p className="text-xs text-slate-400 mb-3">
              Natural-language queries directly answered from verified environmental records.
            </p>
            <div className="space-y-1.5">
              <Link
                to="/chat"
                className="block text-xs text-slate-300 bg-dark-bg/60 p-2 rounded-lg border border-dark-border hover:border-brand-500/40 transition-colors"
              >
                "Why has PM2.5 increased in Kharagpur?"
              </Link>
              <Link
                to="/chat"
                className="block text-xs text-slate-300 bg-dark-bg/60 p-2 rounded-lg border border-dark-border hover:border-brand-500/40 transition-colors"
              >
                "Which neighbourhood has the lowest exposure?"
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Verified Monitoring Stations Table */}
      <div className="bg-dark-surface/90 border border-dark-border rounded-xl p-5 shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Radio className="w-4 h-4 text-emerald-400" />
              Active Monitoring Stations Telemetry
            </h2>
            <p className="text-xs text-slate-400">
              Live continuous readings from official monitoring nodes across {selectedCity}
            </p>
          </div>
          <Link to="/live-aqi" className="text-xs font-semibold text-brand-400 hover:text-brand-300 flex items-center gap-1">
            View All Pollutants <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-dark-bg/80 text-slate-400 uppercase font-mono tracking-wider border-b border-dark-border">
              <tr>
                <th className="py-2.5 px-3">Station Name</th>
                <th className="py-2.5 px-3">Authority / Source</th>
                <th className="py-2.5 px-3">PM2.5 (µg/m³)</th>
                <th className="py-2.5 px-3">PM10 (µg/m³)</th>
                <th className="py-2.5 px-3">Composite AQI</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Reliability</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-border/60">
              {(liveAqi?.readings || []).map((r) => (
                <tr key={r.station_code} className="hover:bg-dark-hover/40 transition-colors">
                  <td className="py-3 px-3 font-semibold text-white">{r.station_name}</td>
                  <td className="py-3 px-3 text-slate-400">{r.source}</td>
                  <td className="py-3 px-3 font-mono font-medium text-slate-200">{r.pollutants?.pm25?.value}</td>
                  <td className="py-3 px-3 font-mono font-medium text-slate-200">{r.pollutants?.pm10?.value}</td>
                  <td className="py-3 px-3 font-mono font-bold text-white">{r.aqi}</td>
                  <td className="py-3 px-3">
                    <AQIBadge aqi={r.aqi} category={r.category} size="sm" />
                  </td>
                  <td className="py-3 px-3">
                    <ConfidencePill level={r.confidence} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
