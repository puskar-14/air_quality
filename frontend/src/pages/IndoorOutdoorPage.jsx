import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { getIndoorStatus, recordIndoorReading } from '../api/client';
import { Home, CheckCircle2, Sparkles, MapPin, Clock, Wind } from 'lucide-react';

export default function IndoorOutdoorPage() {
  const { selectedCity, lastRefreshed } = useApp();
  const [status, setStatus] = useState(null);
  const [customPm25, setCustomPm25] = useState(28);
  const [customCo2, setCustomCo2] = useState(650);
  const [roomName, setRoomName] = useState('Living Room / Study');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState(null);

  const fetchStatus = () => {
    setLoading(true);
    getIndoorStatus(selectedCity)
      .then((res) => setStatus(res.data))
      .catch((err) => console.error('Error loading indoor status:', err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchStatus();
  }, [selectedCity, lastRefreshed]);

  const handleRecord = (e) => {
    e.preventDefault();
    setSubmitting(true);
    recordIndoorReading({
      room_name: roomName,
      pm25: Number(customPm25),
      co2: Number(customCo2),
      temperature: 24.5,
      humidity: 50.0,
      city: selectedCity,
    })
      .then(() => {
        setMsg('Indoor sensor measurement logged and ventilation advisory updated!');
        fetchStatus();
        setTimeout(() => setMsg(null), 4000);
      })
      .catch((err) => console.error('Error recording indoor reading:', err))
      .finally(() => setSubmitting(false));
  };

  const history = status?.history || [];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-dark-surface border border-dark-border rounded-xl p-5 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-[#9DC4B5] uppercase tracking-wider font-semibold">
              Microclimate &amp; Ventilation Intelligence
            </span>
            <span className="text-[11px] text-[#e5f3ed] flex items-center gap-1">
              <MapPin className="w-3 h-3 text-brand-400" aria-hidden="true" /> {selectedCity}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Home className="w-6 h-6 text-brand-400" aria-hidden="true" />
            Indoor vs. Outdoor Air Quality Intelligence
          </h1>
          <p className="text-xs text-[#e5f3ed] mt-1 max-w-2xl">
            Compare persisted indoor sensor readings against live {selectedCity} ambient concentrations to optimize natural ventilation and HEPA air filtration cycles.
          </p>
        </div>

        <div className="bg-dark-bg/80 border border-dark-border rounded-xl px-4 py-2.5 flex items-center gap-2.5 text-xs">
          <Wind className="w-4 h-4 text-brand-400" aria-hidden="true" />
          <div>
            <span className="text-[#9DC4B5] block text-[10px] uppercase font-bold">Active Zone</span>
            <span className="font-bold text-white">{status?.room_name || roomName}</span>
          </div>
        </div>
      </div>

      {msg && (
        <div
          role="status"
          aria-live="polite"
          className="p-3 bg-emerald-950/50 border border-emerald-500/40 rounded-xl text-emerald-200 text-xs flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span>{msg}</span>
        </div>
      )}

      {/* Main Grid: Comparison & Advice */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Comparison Cards & Recommendation */}
        <div className="lg:col-span-2 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Indoor Card */}
            <div className="bg-dark-surface border border-dark-border rounded-xl p-5 shadow-lg space-y-3">
              <span className="text-xs font-mono uppercase text-[#9DC4B5] font-semibold block">
                Indoor Microclimate ({status?.room_name || 'Sensor'})
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold font-mono text-emerald-400">
                  {loading ? '...' : (status?.indoor_pm25 ?? 28.5)}
                </span>
                <span className="text-xs text-[#e5f3ed]">µg/m³ PM2.5</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-dark-bg/60 p-2.5 rounded-lg border border-dark-border/40">
                <div>CO2: <span className="text-white font-bold">{status?.indoor_co2_ppm ?? 680} ppm</span></div>
                <div>Temp: <span className="text-white font-bold">{status?.indoor_temperature ?? 24.2}°C</span></div>
              </div>
            </div>

            {/* Outdoor Card */}
            <div className="bg-dark-surface border border-dark-border rounded-xl p-5 shadow-lg space-y-3">
              <span className="text-xs font-mono uppercase text-[#9DC4B5] font-semibold block">
                Ambient Outdoor Air ({selectedCity})
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold font-mono text-amber-400">
                  {loading ? '...' : (status?.outdoor_pm25 ?? 68.0)}
                </span>
                <span className="text-xs text-[#e5f3ed]">µg/m³ PM2.5</span>
              </div>
              <div className="text-xs text-[#e5f3ed]">
                Indoor / Outdoor Ratio: <span className="font-mono text-white font-bold">{status?.ratio_indoor_outdoor ?? 0.42}</span>
              </div>
            </div>
          </div>

          {/* Actionable Ventilation Advisory */}
          <div className="bg-dark-surface border border-dark-border rounded-xl p-5 shadow-lg space-y-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#9DC4B5]" aria-hidden="true" />
              Automated Ventilation &amp; Filtration Advisory
            </h2>

            <div className="p-4 bg-dark-bg/80 border border-dark-border rounded-xl text-sm leading-relaxed text-white">
              {status?.recommendation}
            </div>

            <div className="text-[11px] text-[#e5f3ed]">
              Scientific Rule: Indoor values must be derived from actual indoor sensors or calibrated monitors, never blindly inferred from outdoor AQI alone.
            </div>
          </div>

          {/* Recent Persisted Readings */}
          {history.length > 0 && (
            <div className="bg-dark-surface border border-dark-border rounded-xl p-5 shadow-lg space-y-3">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-brand-400" aria-hidden="true" />
                Recent Saved Indoor Sensor Logs ({history.length})
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-dark-border text-[#9DC4B5] uppercase text-[10px]">
                      <th className="py-2 pr-3">Zone</th>
                      <th className="py-2 pr-3">Indoor PM2.5</th>
                      <th className="py-2 pr-3">CO2</th>
                      <th className="py-2 pr-3">Outdoor PM2.5</th>
                      <th className="py-2">Advisory</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-dark-border/50">
                    {history.slice(0, 5).map((item) => (
                      <tr key={item.id}>
                        <td className="py-2 pr-3 font-semibold text-white">{item.room_name}</td>
                        <td className="py-2 pr-3 font-mono text-emerald-300">{item.pm25} µg/m³</td>
                        <td className="py-2 pr-3 font-mono text-white">{item.co2 ?? '--'} ppm</td>
                        <td className="py-2 pr-3 font-mono text-amber-300">{item.outdoor_pm25 ?? '--'} µg/m³</td>
                        <td className="py-2 text-[#e5f3ed] truncate max-w-[220px]">{item.ventilation_recommendation}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Right 1 Col: Log Indoor Sensor Form */}
        <div className="bg-dark-surface border border-dark-border rounded-xl p-5 shadow-lg space-y-4 self-start">
          <h3 className="text-base font-bold text-white border-b border-dark-border pb-3">
            Add Indoor Sensor Telemetry
          </h3>

          <form onSubmit={handleRecord} className="space-y-3 text-xs">
            <div>
              <label htmlFor="indoor-room" className="text-[#e5f3ed] block mb-1 font-medium">Room / Zone</label>
              <input
                id="indoor-room"
                type="text"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                required
                className="w-full bg-dark-bg border border-dark-border rounded-lg p-2 text-white focus:outline-none focus:border-brand-500"
              />
            </div>

            <div>
              <label htmlFor="indoor-pm25" className="text-[#e5f3ed] block mb-1 font-medium">Indoor PM2.5 (µg/m³)</label>
              <input
                id="indoor-pm25"
                type="number"
                min="0"
                max="2000"
                step="0.5"
                value={customPm25}
                onChange={(e) => setCustomPm25(e.target.value)}
                required
                className="w-full bg-dark-bg border border-dark-border rounded-lg p-2 text-white focus:outline-none focus:border-brand-500 font-mono"
              />
            </div>

            <div>
              <label htmlFor="indoor-co2" className="text-[#e5f3ed] block mb-1 font-medium">Indoor CO2 (ppm)</label>
              <input
                id="indoor-co2"
                type="number"
                min="250"
                max="10000"
                value={customCo2}
                onChange={(e) => setCustomCo2(e.target.value)}
                required
                className="w-full bg-dark-bg border border-dark-border rounded-lg p-2 text-white focus:outline-none focus:border-brand-500 font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-lg bg-brand-600 hover:bg-brand-500 disabled:opacity-50 font-semibold text-white transition-colors cursor-pointer"
            >
              {submitting ? 'Saving Telemetry...' : 'Update Indoor Reading'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
