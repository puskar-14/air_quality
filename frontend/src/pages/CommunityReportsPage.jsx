import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { 
  getCommunityReports, 
  getReportsSummary, 
  submitCommunityReport, 
  updateReportStatus, 
  deleteCommunityReport 
} from '../api/client';
import { formatIndianDateTime } from '../utils/formatters';
import { 
  Users, Upload, CheckCircle2, ShieldAlert, Sparkles, Filter, Clock, 
  MapPin, Eye, Trash2, RefreshCw, AlertTriangle, Flame, Factory, 
  Truck, HardHat, FileText, CheckCircle, Info, ExternalLink
} from 'lucide-react';

export default function CommunityReportsPage() {
  const { userRole, selectedCity, cities, lastRefreshed } = useApp();

  const [reports, setReports] = useState([]);
  const [summaryStats, setSummaryStats] = useState({
    total_reports: 0,
    submitted: 0,
    investigating: 0,
    verified: 0,
    resolved: 0
  });
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Form states
  const [incidentType, setIncidentType] = useState('Construction Dust');
  const [locationName, setLocationName] = useState(`${selectedCity} Station Road`);
  const [lat, setLat] = useState(22.3412);
  const [lon, setLon] = useState(87.3225);
  const [description, setDescription] = useState('');
  const [reporterName, setReporterName] = useState('Citizen Observer');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Auto-sync coordinates and location with active city
  useEffect(() => {
    setLocationName(`${selectedCity} Central Corridor`);
    const activeCityObj = (cities || []).find(
      (c) => c.name.toLowerCase() === selectedCity.toLowerCase()
    );
    if (activeCityObj) {
      setLat(Number(activeCityObj.lat.toFixed(4)));
      setLon(Number(activeCityObj.lon.toFixed(4)));
    }
  }, [selectedCity, cities]);

  // Handle image selection with preview
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    } else {
      setSelectedFile(null);
      setPreviewUrl(null);
    }
  };

  const fetchReportsAndSummary = async () => {
    setLoading(true);
    try {
      const [reportsRes, summaryRes] = await Promise.all([
        getCommunityReports(statusFilter),
        getReportsSummary().catch(() => ({ data: null }))
      ]);
      setReports(reportsRes.data || []);
      if (summaryRes.data) {
        setSummaryStats(summaryRes.data);
      }
    } catch (err) {
      console.error('Error fetching reports:', err);
      setErrorMessage('Could not load reports. Please verify backend connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReportsAndSummary();
  }, [statusFilter, lastRefreshed]);

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!description.trim() || !locationName.trim()) return;

    setSubmitting(true);
    setErrorMessage(null);
    const formData = new FormData();
    formData.append('incident_type', incidentType);
    formData.append('location_name', locationName);
    formData.append('latitude', String(lat));
    formData.append('longitude', String(lon));
    formData.append('description', description);
    formData.append('reporter_name', reporterName || 'Citizen Observer');
    if (selectedFile) {
      formData.append('file', selectedFile);
    }

    try {
      await submitCommunityReport(formData);
      setFeedback('Pollution incident report submitted and evaluated by AI Computer Vision verifier!');
      setDescription('');
      setSelectedFile(null);
      setPreviewUrl(null);
      await fetchReportsAndSummary();
      setTimeout(() => setFeedback(null), 6000);
    } catch (err) {
      console.error('Error submitting report:', err);
      setErrorMessage('Error submitting incident report. Please verify input fields.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      await updateReportStatus(id, newStatus, `Status updated to ${newStatus} via Control Dashboard`);
      setFeedback(`Report #${id} updated to ${newStatus}.`);
      setTimeout(() => setFeedback(null), 4000);
      await fetchReportsAndSummary();
    } catch (err) {
      console.error('Error updating status:', err);
      setErrorMessage('Failed to update report status.');
    }
  };

  const handleDeleteReport = async (id) => {
    setDeletingId(id);
    try {
      await deleteCommunityReport(id);
      setFeedback(`Report #${id} removed successfully.`);
      setTimeout(() => setFeedback(null), 3000);
      await fetchReportsAndSummary();
    } catch (err) {
      console.error('Error deleting report:', err);
      setErrorMessage('Failed to delete report.');
    } finally {
      setDeletingId(null);
    }
  };

  // Sync to city coordinates
  const handleUseCityCoords = () => {
    const activeCityObj = (cities || []).find(
      (c) => c.name.toLowerCase() === selectedCity.toLowerCase()
    );
    if (activeCityObj) {
      setLat(Number(activeCityObj.lat.toFixed(4)));
      setLon(Number(activeCityObj.lon.toFixed(4)));
      setLocationName(`${selectedCity} Center`);
    }
  };

  // Filtered reports
  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      const matchesType = typeFilter === 'ALL' || r.incident_type.toLowerCase() === typeFilter.toLowerCase();
      const matchesSearch = !searchQuery.trim() || 
        r.location_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.reporter_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.incident_type?.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesType && matchesSearch;
    });
  }, [reports, typeFilter, searchQuery]);

  const getIncidentIcon = (type) => {
    const t = (type || '').toLowerCase();
    if (t.includes('garbage') || t.includes('biomass') || t.includes('burn')) {
      return <Flame className="w-4 h-4 text-rose-400" />;
    }
    if (t.includes('indust') || t.includes('smoke') || t.includes('chimney')) {
      return <Factory className="w-4 h-4 text-purple-400" />;
    }
    if (t.includes('traffic') || t.includes('exhaust') || t.includes('road')) {
      return <Truck className="w-4 h-4 text-amber-400" />;
    }
    return <HardHat className="w-4 h-4 text-yellow-400" />;
  };

  const getStatusBadge = (status) => {
    const s = (status || '').toUpperCase();
    if (s === 'VERIFIED') {
      return <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40">VERIFIED VIOLATION</span>;
    }
    if (s === 'INVESTIGATING') {
      return <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">INVESTIGATING</span>;
    }
    if (s === 'RESOLVED') {
      return <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">RESOLVED</span>;
    }
    return <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/40">SUBMITTED</span>;
  };

  const formatDate = (dateStr) => formatIndianDateTime(dateStr, true);

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto text-white">
      {/* Header Banner */}
      <div className="bg-dark-surface border border-dark-border rounded-2xl p-5 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-5 backdrop-blur-md">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-brand-500/20 text-[#9DC4B5] border border-brand-500/30 font-bold uppercase tracking-wider">
              Citizen Science &amp; AI Evidence Triage
            </span>
            <span className="text-[11px] text-[#e5f3ed] font-medium flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-brand-400" />
              {selectedCity}
            </span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Users className="w-7 h-7 text-brand-400" />
            Community Air Quality Network &amp; Incident Verification
          </h1>
          <p className="text-xs text-[#e5f3ed] mt-1.5 max-w-2xl leading-relaxed">
            Crowdsourced pollution incident reporting with automated Computer Vision photographic verification and rapid municipal triage dispatch.
          </p>
        </div>

        {/* 4 Summary Metric Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
          <div className="bg-dark-bg/90 border border-dark-border rounded-xl p-3 text-center min-w-[105px]">
            <span className="text-[#9DC4B5] block text-[10px] font-bold uppercase tracking-wider">Total Reports</span>
            <span className="font-extrabold text-white text-lg sm:text-xl">
              {summaryStats.total_reports || reports.length}
            </span>
          </div>
          <div className="bg-dark-bg/90 border border-dark-border rounded-xl p-3 text-center min-w-[105px]">
            <span className="text-blue-300 block text-[10px] font-bold uppercase tracking-wider">Submitted</span>
            <span className="font-extrabold text-blue-200 text-lg sm:text-xl">
              {summaryStats.submitted || 0}
            </span>
          </div>
          <div className="bg-dark-bg/90 border border-dark-border rounded-xl p-3 text-center min-w-[105px]">
            <span className="text-amber-300 block text-[10px] font-bold uppercase tracking-wider">In Progress</span>
            <span className="font-extrabold text-amber-200 text-lg sm:text-xl">
              {summaryStats.investigating || 0}
            </span>
          </div>
          <div className="bg-dark-bg/90 border border-dark-border rounded-xl p-3 text-center min-w-[105px]">
            <span className="text-emerald-300 block text-[10px] font-bold uppercase tracking-wider">Verified/Done</span>
            <span className="font-extrabold text-emerald-200 text-lg sm:text-xl">
              {(summaryStats.verified || 0) + (summaryStats.resolved || 0)}
            </span>
          </div>
        </div>
      </div>

      {/* Alerts */}
      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className="p-3.5 bg-brand-900/60 border border-brand-500/50 rounded-xl text-[#9DC4B5] text-xs font-semibold flex items-center justify-between shadow-lg"
        >
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-brand-400 shrink-0" aria-hidden="true" />
            <span>{feedback}</span>
          </div>
          <button type="button" aria-label="Dismiss notification" onClick={() => setFeedback(null)} className="text-white hover:text-brand-300 text-xs cursor-pointer">✕</button>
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

      {/* Main Grid: Submission Form & Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 1 Col: Citizen Submission Form */}
        <div className="bg-dark-surface border border-dark-border rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-dark-border/60 pb-3">
            <div className="flex items-center gap-2">
              <Upload className="w-5 h-5 text-brand-400" />
              <h2 className="text-base font-bold text-white">Report Pollution Incident</h2>
            </div>
            <span className="text-[10px] font-mono text-[#9DC4B5] bg-brand-500/10 px-2 py-0.5 rounded border border-brand-500/20">
              AI Vision Enabled
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
            <div>
              <label htmlFor="report-incident-type" className="text-white block mb-1 font-semibold">Incident Classification</label>
              <select
                id="report-incident-type"
                value={incidentType}
                onChange={(e) => setIncidentType(e.target.value)}
                className="w-full bg-dark-bg border border-dark-border rounded-xl p-2.5 text-white font-medium focus:outline-none focus:border-brand-500"
              >
                <option value="Construction Dust">Construction Dust Plume</option>
                <option value="Garbage Burning">Open Garbage / Biomass Burning</option>
                <option value="Industrial Smoke">Dense Industrial Chimney Smoke</option>
                <option value="Traffic Congestion">Fugitive Road Dust &amp; Exhaust</option>
                <option value="Other">Other Suspected Emission</option>
              </select>
            </div>

            <div>
              <label htmlFor="report-location-name" className="text-white block mb-1 font-semibold flex items-center justify-between">
                <span>Location Name</span>
                <button
                  type="button"
                  onClick={handleUseCityCoords}
                  className="text-[10px] text-[#9DC4B5] hover:text-white transition-colors"
                >
                  Reset to {selectedCity}
                </button>
              </label>
              <input
                id="report-location-name"
                type="text"
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder="e.g. Near Industrial Bypass / Ring Road"
                className="w-full bg-dark-bg border border-dark-border rounded-xl p-2.5 text-white focus:outline-none focus:border-brand-500"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="report-lat" className="text-white block mb-1 font-semibold">Latitude</label>
                <input
                  id="report-lat"
                  type="number"
                  step="0.0001"
                  value={lat}
                  onChange={(e) => setLat(Number(e.target.value))}
                  className="w-full bg-dark-bg border border-dark-border rounded-xl p-2.5 text-white focus:outline-none focus:border-brand-500 font-mono text-sm"
                  required
                />
              </div>
              <div>
                <label htmlFor="report-lon" className="text-white block mb-1 font-semibold">Longitude</label>
                <input
                  id="report-lon"
                  type="number"
                  step="0.0001"
                  value={lon}
                  onChange={(e) => setLon(Number(e.target.value))}
                  className="w-full bg-dark-bg border border-dark-border rounded-xl p-2.5 text-white focus:outline-none focus:border-brand-500 font-mono text-sm"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="report-reporter-name" className="text-white block mb-1 font-semibold">Reporter Name</label>
              <input
                id="report-reporter-name"
                type="text"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                placeholder="Your Name or Anonymous Citizen"
                className="w-full bg-dark-bg border border-dark-border rounded-xl p-2.5 text-white focus:outline-none focus:border-brand-500"
              />
            </div>

            <div>
              <label htmlFor="report-description" className="text-white block mb-1 font-semibold">Incident Description</label>
              <textarea
                id="report-description"
                rows="3"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe smoke color, odor, active machinery, or persistent emission..."
                className="w-full bg-dark-bg border border-dark-border rounded-xl p-2.5 text-white focus:outline-none focus:border-brand-500"
                required
              />
            </div>

            <div>
              <label htmlFor="report-evidence-file" className="text-white block mb-1 font-semibold flex items-center justify-between">
                <span>Photograph Evidence</span>
                <span className="text-[10px] text-[#9DC4B5] font-mono">CV Scanner</span>
              </label>
              <input
                id="report-evidence-file"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="w-full text-xs text-[#e5f3ed] file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-brand-500 file:text-white hover:file:bg-brand-400 cursor-pointer"
              />

              {previewUrl && (
                <div className="mt-2 p-2 bg-dark-bg rounded-xl border border-dark-border flex items-center gap-3">
                  <img src={previewUrl} alt="Evidence Preview" className="w-14 h-14 object-cover rounded-lg border border-dark-border" />
                  <div className="text-[11px] space-y-0.5">
                    <span className="font-bold text-white block">Image Staged for AI Scanning</span>
                    <span className="text-[10px] text-[#9DC4B5]">Will verify contrast, smoke plume &amp; chromaticity</span>
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-brand-500 hover:bg-brand-400 disabled:opacity-50 font-bold text-white transition-all flex items-center justify-center gap-2 shadow-lg shadow-brand-500/20 cursor-pointer"
            >
              {submitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Analyzing with AI Vision...</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  <span>Submit Incident Report</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right 2 Cols: Incident Feed & Priority Triage */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-dark-border/60 pb-3">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-brand-400" />
                Community Incident Feed &amp; Priority Triage
              </h2>
              <p className="text-xs text-[#e5f3ed]">
                Verified citizen reports ranked by AI severity and local atmospheric exposure priority
              </p>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                aria-label="Search community reports by location or keyword"
                placeholder="Search location or text..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-dark-bg border border-dark-border text-xs rounded-xl px-3 py-1.5 text-white focus:outline-none focus:border-brand-500 w-36 sm:w-44"
              />

              <select
                aria-label="Filter by incident classification"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="bg-dark-bg border border-dark-border text-xs rounded-xl px-2.5 py-1.5 text-white font-medium focus:outline-none focus:border-brand-500 cursor-pointer"
              >
                <option value="ALL">All Incidents</option>
                <option value="Construction Dust">Construction Dust</option>
                <option value="Garbage Burning">Garbage Burning</option>
                <option value="Industrial Smoke">Industrial Smoke</option>
                <option value="Traffic Congestion">Traffic Exhaust</option>
              </select>

              <select
                aria-label="Filter by triage status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-dark-bg border border-dark-border text-xs rounded-xl px-2.5 py-1.5 text-white font-medium focus:outline-none focus:border-brand-500 cursor-pointer"
              >
                <option value="">All Statuses</option>
                <option value="SUBMITTED">Submitted</option>
                <option value="INVESTIGATING">Investigating</option>
                <option value="VERIFIED">Verified</option>
                <option value="RESOLVED">Resolved</option>
              </select>

              <button
                type="button"
                aria-label="Refresh incident feed"
                onClick={fetchReportsAndSummary}
                className="p-1.5 rounded-xl bg-dark-bg border border-dark-border text-white hover:text-[#9DC4B5] transition-colors cursor-pointer"
                title="Refresh feed"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              </button>
            </div>
          </div>

          {filteredReports.length === 0 ? (
            <div className="py-16 text-center space-y-3 bg-dark-surface rounded-2xl border border-dashed border-dark-border">
              <Users className="w-12 h-12 text-brand-400 mx-auto opacity-60" aria-hidden="true" />
              <h3 className="text-sm font-bold text-white">No Incident Reports Match Current Filter</h3>
              <p className="text-xs text-[#e5f3ed] max-w-md mx-auto">
                No active complaints match "{searchQuery || statusFilter || typeFilter}". Adjust filters or report an incident above.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredReports.map((r) => (
                <div key={r.id} className="bg-dark-surface border border-dark-border rounded-2xl p-4 sm:p-5 shadow-xl space-y-3.5 hover:border-brand-500/40 transition-all">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-dark-border/60 pb-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-dark-bg border border-dark-border">
                          {getIncidentIcon(r.incident_type)}
                        </div>
                        <span className="text-sm sm:text-base font-extrabold text-white">
                          {r.incident_type}
                        </span>
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-brand-500/10 text-[#9DC4B5] border border-brand-500/30">
                          Priority #{r.priority || 3}
                        </span>
                        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                          r.severity === 'CRITICAL' || r.severity === 'HIGH'
                            ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                            : 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40'
                        }`}>
                          {r.severity || 'MEDIUM'} SEVERITY
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#e5f3ed] pt-0.5">
                        <span className="flex items-center gap-1 font-medium text-white">
                          <MapPin className="w-3.5 h-3.5 text-brand-400" />
                          {r.location_name}
                        </span>
                        <span>•</span>
                        <span className="font-mono text-[#9DC4B5]">({r.latitude.toFixed(3)}, {r.longitude.toFixed(3)})</span>
                        <span>•</span>
                        <span>Reported by <strong className="text-white">{r.reporter_name}</strong></span>
                        <span>•</span>
                        <span className="text-[11px] text-[#e5f3ed]/80">{formatDate(r.created_at)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
                      {getStatusBadge(r.status)}

                      {/* Administrative Status Switcher */}
                      <select
                        aria-label={`Update status for report ${r.id}`}
                        value={r.status}
                        onChange={(e) => handleStatusChange(r.id, e.target.value)}
                        className="bg-dark-bg border border-dark-border text-[11px] rounded-lg px-2 py-1 text-white font-semibold focus:outline-none focus:border-brand-500 cursor-pointer"
                        title="Update report status"
                      >
                        <option value="SUBMITTED">Submitted</option>
                        <option value="INVESTIGATING">Investigating</option>
                        <option value="VERIFIED">Verified</option>
                        <option value="RESOLVED">Resolved</option>
                      </select>

                      <button
                        onClick={() => handleDeleteReport(r.id)}
                        disabled={deletingId === r.id}
                        className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 transition-colors cursor-pointer"
                        title="Delete report"
                      >
                        {deletingId === r.id ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-[#e5f3ed] leading-relaxed">
                    {r.description}
                  </p>

                  {/* AI Vision Verification Card */}
                  <div className="bg-dark-bg/90 border border-brand-500/30 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5">
                      <Sparkles className="w-5 h-5 text-brand-400 shrink-0" />
                      <div>
                        <span className="text-[#9DC4B5] text-[10px] uppercase font-mono font-bold block">
                          Computer Vision Automated Classification
                        </span>
                        <span className="font-bold text-white text-xs">
                          {r.ai_classification || 'Biomass Burning / Dust Plume Detected'}
                        </span>
                      </div>
                    </div>

                    {r.ai_confidence && (
                      <span className="text-xs font-mono font-extrabold text-brand-300 px-2 py-0.5 rounded bg-brand-500/10 border border-brand-500/20 shrink-0">
                        {Math.round(r.ai_confidence * 100)}% Confidence
                      </span>
                    )}
                  </div>

                  {r.admin_notes && (
                    <div className="text-xs text-[#e5f3ed] bg-dark-bg/50 p-2.5 rounded-xl border border-dark-border/60">
                      <strong className="text-white">Action Officer Dispatch Note: </strong>
                      {r.admin_notes}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
