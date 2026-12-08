import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Wind, Layers, Brain, Navigation, ShieldCheck, Scale, Sparkles, ArrowRight, Activity, Eye, Zap } from 'lucide-react';
import AQIBadge from '../components/AQIBadge';
import { getDashboardStats } from '../api/client';

export default function LandingPage() {
  const [liveStats, setLiveStats] = useState(null);

  useEffect(() => {
    getDashboardStats('Kharagpur')
      .then((res) => setLiveStats(res.data))
      .catch(() => {});
  }, []);

  const heroAqi = liveStats?.current_aqi ?? 112;
  const heroCategory = liveStats?.aqi_category || 'Moderate';
  const heroPm25 = liveStats?.current_pm25 ?? 58.4;
  const heroWind = liveStats?.weather?.wind_speed ?? 9.5;
  const heroStations = liveStats?.active_stations ?? 4;

  return (
    <div className="min-h-screen bg-dark-bg text-slate-100 flex flex-col justify-between">
      {/* Hero Section */}
      <div className="relative overflow-hidden pt-12 pb-20 border-b border-dark-border">
        {/* Ambient Gradient Glows */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-brand-500/10 blur-[120px] rounded-full pointer-events-none" />
        <div className="absolute top-1/3 left-1/4 w-[400px] h-[300px] bg-brand-600/10 blur-[100px] rounded-full pointer-events-none" />

        <div className="max-w-6xl mx-auto px-6 relative z-10 text-center">
          {/* Tagline Pill */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/30 text-brand-300 text-xs font-semibold mb-6">
            <Sparkles className="w-3.5 h-3.5 text-brand-400" />
            Next-Gen Urban Environmental Digital Twin Platform
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight max-w-4xl mx-auto">
            Real-Time Urban Air Quality Intelligence &amp;{' '}
            <span className="bg-gradient-to-r from-brand-400 via-mint-300 to-mint-200 bg-clip-text text-transparent">
              Digital Twin
            </span>
          </h1>

          <p className="mt-6 text-lg sm:text-xl text-slate-400 max-w-2xl mx-auto font-light leading-relaxed">
            <span className="font-semibold text-slate-200">Monitor. Predict. Investigate. Explain. Protect.</span>
            <br />
            An AI-powered environmental twin platform integrating real-time telemetry, machine learning forecasts, SHAP explainability, and exposure-aware mobility for Kharagpur and beyond.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/digital-twin"
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-brand-500 to-brand-400 text-white font-semibold flex items-center gap-2 hover:shadow-lg hover:shadow-brand-500/25 hover:scale-[1.02] transition-all"
            >
              <Layers className="w-5 h-5" />
              Launch Digital Twin
              <ArrowRight className="w-4 h-4 ml-1" />
            </Link>

            <Link
              to="/overview"
              className="px-6 py-3 rounded-xl bg-dark-surface border border-dark-border text-slate-200 font-semibold flex items-center gap-2 hover:bg-dark-hover hover:border-slate-600 transition-all"
            >
              <Activity className="w-5 h-5 text-brand-400" />
              Control Center
            </Link>

            <Link
              to="/chat"
              className="px-6 py-3 rounded-xl bg-brand-500/15 border border-brand-500/30 text-[#9DC4B5] font-semibold flex items-center gap-2 hover:bg-brand-500/25 transition-all"
            >
              <Sparkles className="w-5 h-5 text-[#9DC4B5]" />
              Ask AirSense AI
            </Link>
          </div>

          {/* Quick Real-Time Kharagpur Status Preview Card */}
          <div className="mt-14 max-w-3xl mx-auto bg-dark-surface/90 border border-dark-border rounded-2xl p-6 shadow-2xl backdrop-blur-md">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-dark-border pb-4">
              <div className="text-left">
                <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">Primary Focal City</div>
                <div className="text-xl font-bold text-white flex items-center gap-2">
                  Kharagpur, West Bengal
                  <span className="text-xs font-mono font-normal px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                    Live Telemetry
                  </span>
                </div>
              </div>
              <AQIBadge aqi={heroAqi} category={heroCategory} size="lg" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 text-left">
              <div>
                <span className="text-xs text-slate-400 block">PM2.5 (Fine Particulate)</span>
                <span className="text-lg font-mono font-bold text-white">{heroPm25} <span className="text-xs font-normal text-slate-400">µg/m³</span></span>
              </div>
              <div>
                <span className="text-xs text-slate-400 block">Dominant Pollutant</span>
                <span className="text-sm font-semibold text-brand-300">{liveStats?.dominant_pollutant || 'PM2.5'}</span>
              </div>
              <div>
                <span className="text-xs text-slate-400 block">Wind Dispersion</span>
                <span className="text-sm font-mono font-bold text-white">{heroWind} km/h</span>
              </div>
              <div>
                <span className="text-xs text-slate-400 block">Active Stations</span>
                <span className="text-sm font-semibold text-emerald-400">{heroStations} CAAQMS Verified</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Feature Pillar Cards */}
      <div className="max-w-6xl mx-auto px-6 py-16">
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold">Comprehensive Environmental Intelligence Architecture</h2>
          <p className="text-slate-400 text-sm mt-2">Built on verified data pipelines, machine learning, and explainable AI</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-dark-surface/60 border border-dark-border rounded-xl p-6 hover:border-brand-500/40 transition-colors">
            <div className="w-10 h-10 rounded-lg bg-brand-500/15 border border-brand-500/30 flex items-center justify-center text-brand-400 mb-4">
              <Layers className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Urban Digital Twin</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Spatial representation of Kharagpur with micro-neighbourhood layers, station telemetry, downwind plume dispersion tracking, and 24h temporal playback.
            </p>
          </div>

          <div className="bg-dark-surface/60 border border-dark-border rounded-xl p-6 hover:border-brand-500/40 transition-colors">
            <div className="w-10 h-10 rounded-lg bg-brand-500/15 border border-brand-500/30 flex items-center justify-center text-brand-400 mb-4">
              <Brain className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Explainable AI &amp; SHAP</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              XGBoost and Random Forest forecasting across 6h, 12h, 24h, and 48h horizons with TreeSHAP feature attributions and chronologically validated metrics.
            </p>
          </div>

          <div className="bg-dark-surface/60 border border-dark-border rounded-xl p-6 hover:border-brand-500/40 transition-colors">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4">
              <Navigation className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Exposure-Aware Routing</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Plan daily commutes minimizing cumulative inhaled particulate burden, comparing arterial highways with low-exposure eco-corridors.
            </p>
          </div>

          <div className="bg-dark-surface/60 border border-dark-border rounded-xl p-6 hover:border-brand-500/40 transition-colors">
            <div className="w-10 h-10 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-4">
              <Scale className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Air Quality Equity Index</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Multidimensional environmental justice metric evaluating pollution burden, monitoring coverage deficits, and population vulnerability.
            </p>
          </div>

          <div className="bg-dark-surface/60 border border-dark-border rounded-xl p-6 hover:border-brand-500/40 transition-colors">
            <div className="w-10 h-10 rounded-lg bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400 mb-4">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">What-If Scenario Simulator</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Simulate municipal policy interventions (EV traffic shifts, dust suppression, canopy expansion) using non-linear CPCB breakpoint formulas.
            </p>
          </div>

          <div className="bg-dark-surface/60 border border-dark-border rounded-xl p-6 hover:border-brand-500/40 transition-colors">
            <div className="w-10 h-10 rounded-lg bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 mb-4">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Confidence Indicators</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Every reading and forecast features a transparent reliability score, distinguishing certified reference stations from spatial approximations.
            </p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-dark-border py-8 text-center text-xs text-slate-500">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-300">UrbanAir AI</span>
            <span>—</span>
            <span>Kharagpur Digital Twin &amp; Environmental Intelligence</span>
          </div>
          <div>B.Tech Major Engineering Capstone &amp; Environmental Decision Support System</div>
        </div>
      </footer>
    </div>
  );
}
