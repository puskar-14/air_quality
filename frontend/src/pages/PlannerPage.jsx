import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { planOutdoorActivity, planOutdoorEvent } from '../api/client';
import { 
  Calendar, Clock, Activity, CheckCircle2, ShieldAlert, Sparkles, 
  Users, MapPin, Wind, AlertCircle, RefreshCw, Footprints, Bike, 
  Flame, Award, Check, Sun, ShieldCheck, ArrowRight
} from 'lucide-react';

export default function PlannerPage() {
  const { selectedCity, lastRefreshed } = useApp();

  // Activity Planner states
  const [activityType, setActivityType] = useState('Jogging');
  const [preferredWindow, setPreferredWindow] = useState('morning');
  const [activityPlan, setActivityPlan] = useState(null);
  const [loadingActivity, setLoadingActivity] = useState(false);

  // Event Planner states
  const [eventName, setEventName] = useState(`${selectedCity} Community Marathon & Open Fair`);
  const [eventDate, setEventDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [startHour, setStartHour] = useState(16);
  const [durationHours, setDurationHours] = useState(4);
  const [attendees, setAttendees] = useState(3500);
  const [location, setLocation] = useState(`${selectedCity} Stadium Grounds`);
  const [eventPlan, setEventPlan] = useState(null);
  const [loadingEvent, setLoadingEvent] = useState(false);

  // Update event location and name when selected city changes
  useEffect(() => {
    setEventName(`${selectedCity} Community Marathon & Open Fair`);
    setLocation(`${selectedCity} Stadium Grounds`);
  }, [selectedCity]);

  // Fetch Activity Plan
  const handlePlanActivity = (e) => {
    if (e) e.preventDefault();
    setLoadingActivity(true);
    planOutdoorActivity({
      activity_type: activityType,
      preferred_time_window: preferredWindow,
      city: selectedCity
    })
      .then((res) => setActivityPlan(res.data))
      .catch((err) => console.error('Activity planner error:', err))
      .finally(() => setLoadingActivity(false));
  };

  // Fetch Event Plan
  const handlePlanEvent = (e) => {
    if (e) e.preventDefault();
    setLoadingEvent(true);
    planOutdoorEvent({
      event_name: eventName,
      date_str: eventDate,
      start_hour: Number(startHour),
      duration_hours: Number(durationHours),
      expected_attendees: Number(attendees),
      location: location,
      city: selectedCity
    })
      .then((res) => setEventPlan(res.data))
      .catch((err) => console.error('Event planner error:', err))
      .finally(() => setLoadingEvent(false));
  };

  useEffect(() => {
    handlePlanActivity();
    handlePlanEvent();
  }, [activityType, preferredWindow, selectedCity, lastRefreshed]);

  const getActivityIcon = (type) => {
    const t = (type || '').toLowerCase();
    if (t.includes('jog') || t.includes('run')) return <Activity className="w-4 h-4 text-emerald-400" />;
    if (t.includes('walk')) return <Footprints className="w-4 h-4 text-cyan-400" />;
    if (t.includes('cycl') || t.includes('bike')) return <Bike className="w-4 h-4 text-purple-400" />;
    return <Award className="w-4 h-4 text-amber-400" />;
  };

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto text-white">
      {/* Top Header Banner */}
      <div className="bg-dark-surface border border-dark-border rounded-2xl p-5 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-5 backdrop-blur-md">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-brand-500/20 text-[#9DC4B5] border border-brand-500/30 font-bold uppercase tracking-wider">
              Atmospheric Decision Support • Atmospheric Dispersion Modeling
            </span>
            <span className="text-[11px] text-[#e5f3ed] font-medium flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-brand-400" />
              {selectedCity}
            </span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Calendar className="w-7 h-7 text-brand-400" />
            Pollution-Aware Activity &amp; Event Planner
          </h1>
          <p className="text-xs text-[#e5f3ed] mt-1.5 max-w-2xl leading-relaxed">
            Calculates micro-climate boundary layer dilution cycles to identify optimal time windows for high-intensity exercise and public crowd gatherings.
          </p>
        </div>

        {/* City Info Pill */}
        <div className="bg-dark-bg/90 border border-dark-border rounded-xl p-3.5 flex items-center gap-3 shrink-0">
          <div className="p-2 rounded-lg bg-brand-500/20 text-brand-400">
            <Wind className="w-5 h-5" />
          </div>
          <div className="text-xs">
            <span className="text-[#9DC4B5] block text-[10px] font-bold uppercase tracking-wider">Target Domain</span>
            <span className="font-extrabold text-white text-base">{selectedCity} Air Basin</span>
          </div>
        </div>
      </div>

      {/* Grid: Activity Window Optimizer & Event Suitability Evaluator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Module 1: Outdoor Activity Window Optimizer */}
        <div className="bg-dark-surface border border-dark-border rounded-2xl p-5 shadow-xl space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-dark-border/60 pb-3">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-emerald-400" />
                <h2 className="text-base sm:text-lg font-bold text-white">Outdoor Activity Window Optimizer</h2>
              </div>

              {/* Activity Type Selector */}
              <select
                aria-label="Select outdoor activity type"
                value={activityType}
                onChange={(e) => setActivityType(e.target.value)}
                className="bg-dark-bg border border-dark-border rounded-xl text-xs px-3 py-1.5 text-white font-semibold focus:outline-none focus:border-brand-500 cursor-pointer"
              >
                <option value="Jogging">Jogging &amp; Running (Aerobic Cardio)</option>
                <option value="Walking">Walking / Casual Recreation</option>
                <option value="Cycling">Road Cycling &amp; Commuting</option>
                <option value="Outdoor Sports">School Field Athletics &amp; Football</option>
              </select>
            </div>

            {/* Optimal Slot Highlight Card */}
            {activityPlan && (
              <div className="bg-gradient-to-r from-emerald-950/40 via-dark-bg to-dark-bg border border-emerald-500/40 rounded-2xl p-4 shadow-lg space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono text-emerald-300 font-bold uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                    Recommended Optimal Window
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    LOWEST INTAKE RISK
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xl font-extrabold text-white">
                  <Clock className="w-5 h-5 text-emerald-400" />
                  <span>{activityPlan.best_time_slot}</span>
                </div>
                <p className="text-xs text-[#e5f3ed] leading-relaxed pt-1 border-t border-dark-border/60">
                  {activityPlan.overall_advisory}
                </p>
              </div>
            )}

            {/* Hourly Slot Cards */}
            <div className="space-y-2.5">
              <span className="text-xs font-bold text-white uppercase tracking-wider block">
                Forecasted Diurnal Atmospheric Windows ({selectedCity}):
              </span>

              {(activityPlan?.hourly_slots || []).map((slot, i) => {
                const isRec = slot.suitability.toLowerCase().includes('recommend') && !slot.suitability.toLowerCase().includes('not');
                const isModerate = slot.suitability.toLowerCase().includes('caution') || slot.suitability.toLowerCase().includes('moderate');

                return (
                  <div
                    key={i}
                    className={`p-3.5 rounded-xl border text-xs transition-all ${
                      isRec
                        ? 'bg-emerald-950/30 border-emerald-500/40 text-white hover:border-emerald-400'
                        : isModerate
                        ? 'bg-amber-950/30 border-amber-500/40 text-white hover:border-amber-400'
                        : 'bg-rose-950/30 border-rose-500/40 text-white hover:border-rose-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 mb-1">
                      <div className="flex items-center gap-2">
                        <Clock className={`w-4 h-4 ${isRec ? 'text-emerald-400' : isModerate ? 'text-amber-400' : 'text-rose-400'}`} />
                        <span className="font-extrabold text-sm text-white">{slot.time_str}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono font-extrabold text-white text-sm">
                          {slot.expected_aqi} <span className="text-[10px] text-[#9DC4B5]">AQI</span>
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                          isRec 
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' 
                            : isModerate 
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' 
                            : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                        }`}>
                          {slot.suitability}
                        </span>
                      </div>
                    </div>

                    <p className="text-[11px] text-[#e5f3ed] leading-relaxed">
                      {slot.advisory}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-dark-border/60 flex items-center justify-between text-[11px] text-[#9DC4B5]">
            <span>Model: Boundary Layer Thermal Mixing Ensemble</span>
            <button
              type="button"
              onClick={handlePlanActivity}
              className="text-white hover:text-brand-300 font-semibold flex items-center gap-1"
            >
              <RefreshCw className={`w-3 h-3 ${loadingActivity ? 'animate-spin' : ''}`} /> Recalculate
            </button>
          </div>
        </div>

        {/* Module 2: Public Event Environmental Suitability Evaluator */}
        <div className="bg-dark-surface border border-dark-border rounded-2xl p-5 shadow-xl space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-dark-border/60 pb-3">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-brand-400" />
                <h2 className="text-base sm:text-lg font-bold text-white">Public Event Environmental Evaluator</h2>
              </div>
              <span className="text-[10px] font-mono text-[#9DC4B5] bg-brand-500/10 px-2 py-0.5 rounded border border-brand-500/20">
                Municipal Protocol
              </span>
            </div>

            <form onSubmit={handlePlanEvent} className="space-y-3.5 text-xs">
              <div>
                <label htmlFor="planner-event-title" className="text-white block mb-1 font-semibold">Event Title</label>
                <input
                  id="planner-event-title"
                  type="text"
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  className="w-full bg-dark-bg border border-dark-border rounded-xl p-2.5 text-white font-medium focus:outline-none focus:border-brand-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="planner-venue" className="text-white block mb-1 font-semibold">Venue Location</label>
                  <input
                    id="planner-venue"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full bg-dark-bg border border-dark-border rounded-xl p-2.5 text-white focus:outline-none focus:border-brand-500"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="planner-attendees" className="text-white block mb-1 font-semibold">Expected Attendees</label>
                  <input
                    id="planner-attendees"
                    type="number"
                    min="100"
                    max="100000"
                    step="100"
                    value={attendees}
                    onChange={(e) => setAttendees(Number(e.target.value))}
                    className="w-full bg-dark-bg border border-dark-border rounded-xl p-2.5 text-white focus:outline-none focus:border-brand-500 font-mono text-sm"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label htmlFor="planner-date" className="text-white block mb-1 font-semibold">Date</label>
                  <input
                    id="planner-date"
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full bg-dark-bg border border-dark-border rounded-xl p-2.5 text-white focus:outline-none focus:border-brand-500 font-mono text-xs"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="planner-start-hour" className="text-white block mb-1 font-semibold">Start Hour</label>
                  <select
                    id="planner-start-hour"
                    value={startHour}
                    onChange={(e) => setStartHour(Number(e.target.value))}
                    className="w-full bg-dark-bg border border-dark-border rounded-xl p-2.5 text-white font-semibold focus:outline-none focus:border-brand-500 cursor-pointer"
                  >
                    <option value={7}>07:00 AM</option>
                    <option value={9}>09:00 AM</option>
                    <option value={12}>12:00 PM</option>
                    <option value={15}>03:00 PM</option>
                    <option value={16}>04:00 PM</option>
                    <option value={18}>06:00 PM</option>
                    <option value={20}>08:00 PM</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="planner-duration" className="text-white block mb-1 font-semibold">Duration</label>
                  <select
                    id="planner-duration"
                    value={durationHours}
                    onChange={(e) => setDurationHours(Number(e.target.value))}
                    className="w-full bg-dark-bg border border-dark-border rounded-xl p-2.5 text-white font-semibold focus:outline-none focus:border-brand-500 cursor-pointer"
                  >
                    <option value={2}>2 Hours</option>
                    <option value={4}>4 Hours</option>
                    <option value={6}>6 Hours</option>
                    <option value={8}>8 Hours</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={loadingEvent}
                className="w-full py-3 rounded-xl bg-brand-500 hover:bg-brand-400 disabled:opacity-50 font-bold text-white transition-all flex items-center justify-center gap-2 shadow-lg shadow-brand-500/20 cursor-pointer"
              >
                {loadingEvent ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Evaluating Gathering Suitability...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Evaluate Gathering Suitability</span>
                  </>
                )}
              </button>
            </form>

            {/* Event Verdict & Mandated Protocols */}
            {eventPlan && (
              <div className="bg-dark-bg/90 border border-dark-border rounded-2xl p-4 space-y-3 text-xs shadow-md">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-dark-border/60 pb-3">
                  <div>
                    <span className="text-[10px] text-[#9DC4B5] font-mono font-bold uppercase tracking-wider block">
                      Compliance Verdict
                    </span>
                    <span className="text-sm font-extrabold text-white">
                      {eventPlan.suitability_verdict}
                    </span>
                  </div>
                  <div className="text-right sm:text-right shrink-0">
                    <span className="font-mono text-base font-extrabold text-brand-300 block">
                      {eventPlan.predicted_aqi} AQI
                    </span>
                    <span className="text-[10px] uppercase font-bold text-[#e5f3ed]">
                      {eventPlan.air_quality_category}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-bold text-white uppercase tracking-wider block">
                    Mandated Public Health &amp; Dust Protocols:
                  </span>
                  <div className="space-y-1.5">
                    {(eventPlan.environmental_protocols || []).map((protocol, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs text-[#e5f3ed] bg-dark-surface p-2.5 rounded-xl border border-dark-border/60 leading-relaxed">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{protocol}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <p className="text-[10px] text-[#9DC4B5] pt-1">
                  {eventPlan.disclaimer}
                </p>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-dark-border/60 text-[11px] text-[#9DC4B5] flex items-center justify-between">
            <span>Urban Crowd Safety Guideline (CPCB/WHO)</span>
            <span className="text-white font-medium">{attendees.toLocaleString()} Registered</span>
          </div>
        </div>
      </div>
    </div>
  );
}
