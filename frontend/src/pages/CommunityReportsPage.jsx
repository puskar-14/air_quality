import React, { useState, useEffect, useMemo } from 'react';
import { Users, MapPin, Sparkles, AlertTriangle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCommunityReports, getReportsSummary, submitCommunityReport, updateReportStatus, deleteCommunityReport } from '../api/client';
import ReportSubmitForm from '../components/community/ReportSubmitForm';
import CommunityFeedList from '../components/community/CommunityFeedList';

export default function CommunityReportsPage() {
  const { selectedCity, cities, lastRefreshed } = useApp();
  const [reports, setReports] = useState([]);
  const [summaryStats, setSummaryStats] = useState({ total_reports: 0, submitted: 0, investigating: 0, verified: 0, resolved: 0 });
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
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

  useEffect(() => {
    setLocationName(`${selectedCity} Central Corridor`);
    const activeCityObj = (cities || []).find((c) => c.name.toLowerCase() === selectedCity.toLowerCase());
    if (activeCityObj) {
      setLat(Number(activeCityObj.lat.toFixed(4)));
      setLon(Number(activeCityObj.lon.toFixed(4)));
    }
  }, [selectedCity, cities]);

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setSelectedFile(file || null);
    setPreviewUrl(file ? URL.createObjectURL(file) : null);
  };

  const fetchReportsAndSummary = async () => {
    setLoading(true);
    try {
      const [reportsRes, summaryRes] = await Promise.all([
        getCommunityReports(statusFilter),
        getReportsSummary().catch(() => ({ data: null })),
      ]);
      setReports(reportsRes.data || []);
      if (summaryRes.data) setSummaryStats(summaryRes.data);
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
    if (selectedFile) formData.append('file', selectedFile);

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

  const handleUseCityCoords = () => {
    const activeCityObj = (cities || []).find((c) => c.name.toLowerCase() === selectedCity.toLowerCase());
    if (activeCityObj) {
      setLat(Number(activeCityObj.lat.toFixed(4)));
      setLon(Number(activeCityObj.lon.toFixed(4)));
      setLocationName(`${selectedCity} Center`);
    }
  };

  const filteredReports = useMemo(
    () =>
      reports.filter((r) => {
        const matchesType = typeFilter === 'ALL' || r.incident_type.toLowerCase() === typeFilter.toLowerCase();
        const q = searchQuery.toLowerCase();
        const matchesSearch = !searchQuery.trim()
          || r.location_name?.toLowerCase().includes(q)
          || r.description?.toLowerCase().includes(q)
          || r.reporter_name?.toLowerCase().includes(q)
          || r.incident_type?.toLowerCase().includes(q);
        return matchesType && matchesSearch;
      }),
    [reports, typeFilter, searchQuery]
  );

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto text-white">
      <div className="bg-dark-surface border border-dark-border rounded-2xl p-5 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-5 backdrop-blur-md">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-brand-500/20 text-[#9DC4B5] border border-brand-500/30 font-bold uppercase tracking-wider">Citizen Science &amp; AI Evidence Triage</span>
            <span className="text-[11px] text-[#e5f3ed] font-medium flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-brand-400" aria-hidden="true" /> {selectedCity}</span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Users className="w-7 h-7 text-brand-400" aria-hidden="true" /> Community Air Quality Network &amp; Incident Verification
          </h1>
          <p className="text-xs text-[#e5f3ed] mt-1.5 max-w-2xl leading-relaxed">
            Crowdsourced pollution incident reporting with automated Computer Vision photographic verification and rapid municipal triage dispatch.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
          {[
            ['Total Reports', summaryStats.total_reports || reports.length, 'text-[#9DC4B5]', 'text-white'],
            ['Submitted', summaryStats.submitted || 0, 'text-blue-300', 'text-blue-200'],
            ['In Progress', summaryStats.investigating || 0, 'text-amber-300', 'text-amber-200'],
            ['Verified/Done', (summaryStats.verified || 0) + (summaryStats.resolved || 0), 'text-emerald-300', 'text-emerald-200'],
          ].map(([label, val, lblCls, valCls]) => (
            <div key={label} className="bg-dark-bg/90 border border-dark-border rounded-xl p-3 text-center min-w-[105px]">
              <span className={`${lblCls} block text-[10px] font-bold uppercase tracking-wider`}>{label}</span>
              <span className={`font-extrabold ${valCls} text-lg sm:text-xl`}>{val}</span>
            </div>
          ))}
        </div>
      </div>

      {feedback && (
        <div role="status" aria-live="polite" className="p-3.5 bg-brand-900/60 border border-brand-500/50 rounded-xl text-[#9DC4B5] text-xs font-semibold flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2"><Sparkles className="w-4 h-4 text-brand-400 shrink-0" aria-hidden="true" /><span>{feedback}</span></div>
          <button type="button" aria-label="Dismiss notification" onClick={() => setFeedback(null)} className="text-white hover:text-brand-300 text-xs cursor-pointer">✕</button>
        </div>
      )}

      {errorMessage && (
        <div role="alert" className="p-3.5 bg-rose-950/60 border border-rose-500/50 rounded-xl text-rose-200 text-xs font-semibold flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" /><span>{errorMessage}</span></div>
          <button type="button" aria-label="Dismiss error" onClick={() => setErrorMessage(null)} className="text-rose-400 hover:text-white text-xs cursor-pointer">✕</button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <ReportSubmitForm
          selectedCity={selectedCity} incidentType={incidentType} setIncidentType={setIncidentType}
          locationName={locationName} setLocationName={setLocationName} lat={lat} setLat={setLat}
          lon={lon} setLon={setLon} reporterName={reporterName} setReporterName={setReporterName}
          description={description} setDescription={setDescription} previewUrl={previewUrl}
          submitting={submitting} handleUseCityCoords={handleUseCityCoords}
          handleFileChange={handleFileChange} handleSubmit={handleSubmit}
        />
        <CommunityFeedList
          filteredReports={filteredReports} searchQuery={searchQuery} setSearchQuery={setSearchQuery}
          typeFilter={typeFilter} setTypeFilter={setTypeFilter} statusFilter={statusFilter}
          setStatusFilter={setStatusFilter} loading={loading} deletingId={deletingId}
          fetchReportsAndSummary={fetchReportsAndSummary} handleStatusChange={handleStatusChange}
          handleDeleteReport={handleDeleteReport}
        />
      </div>
    </div>
  );
}
