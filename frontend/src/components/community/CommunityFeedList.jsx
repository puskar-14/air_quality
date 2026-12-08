import React from 'react';
import { FileText, RefreshCw, Users, MapPin, Trash2, Sparkles, Flame, Factory, Truck, HardHat } from 'lucide-react';
import { formatIndianDateTime } from '../../utils/formatters';

function getIncidentIcon(type) {
  const t = (type || '').toLowerCase();
  if (t.includes('garbage') || t.includes('biomass') || t.includes('burn')) return <Flame className="w-4 h-4 text-rose-400" aria-hidden="true" />;
  if (t.includes('indust') || t.includes('smoke') || t.includes('chimney')) return <Factory className="w-4 h-4 text-purple-400" aria-hidden="true" />;
  if (t.includes('traffic') || t.includes('exhaust') || t.includes('road')) return <Truck className="w-4 h-4 text-amber-400" aria-hidden="true" />;
  return <HardHat className="w-4 h-4 text-yellow-400" aria-hidden="true" />;
}

function getStatusBadge(status) {
  const s = (status || '').toUpperCase();
  const styles = {
    VERIFIED: ['bg-rose-500/20 text-rose-300 border-rose-500/40', 'VERIFIED VIOLATION'],
    INVESTIGATING: ['bg-amber-500/20 text-amber-300 border-amber-500/40', 'INVESTIGATING'],
    RESOLVED: ['bg-emerald-500/20 text-emerald-300 border-emerald-500/40', 'RESOLVED'],
    SUBMITTED: ['bg-blue-500/20 text-blue-300 border-blue-500/40', 'SUBMITTED'],
  };
  const [cls, label] = styles[s] || styles.SUBMITTED;
  return <span className={`px-2.5 py-0.5 rounded text-[11px] font-bold border ${cls}`}>{label}</span>;
}

export default function CommunityFeedList({
  filteredReports,
  searchQuery,
  setSearchQuery,
  typeFilter,
  setTypeFilter,
  statusFilter,
  setStatusFilter,
  loading,
  deletingId,
  fetchReportsAndSummary,
  handleStatusChange,
  handleDeleteReport,
}) {
  return (
    <div className="lg:col-span-2 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-dark-border/60 pb-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-brand-400" aria-hidden="true" /> Community Incident Feed &amp; Priority Triage
          </h2>
          <p className="text-xs text-[#e5f3ed]">Verified citizen reports ranked by AI severity and local atmospheric exposure priority</p>
        </div>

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
            No active complaints match &ldquo;{searchQuery || statusFilter || typeFilter}&rdquo;. Adjust filters or report an incident.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredReports.map((r) => (
            <div key={r.id} className="bg-dark-surface border border-dark-border rounded-2xl p-4 sm:p-5 shadow-xl space-y-3.5 hover:border-brand-500/40 transition-all">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-dark-border/60 pb-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-dark-bg border border-dark-border">{getIncidentIcon(r.incident_type)}</div>
                    <span className="text-sm sm:text-base font-extrabold text-white">{r.incident_type}</span>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-brand-500/10 text-[#9DC4B5] border border-brand-500/30">Priority #{r.priority || 3}</span>
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                      r.severity === 'CRITICAL' || r.severity === 'HIGH' ? 'bg-rose-500/20 text-rose-300 border-rose-500/40' : 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40'
                    }`}>
                      {r.severity || 'MEDIUM'} SEVERITY
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#e5f3ed] pt-0.5">
                    <span className="flex items-center gap-1 font-medium text-white"><MapPin className="w-3.5 h-3.5 text-brand-400" aria-hidden="true" /> {r.location_name}</span>
                    <span>•</span>
                    <span className="font-mono text-[#9DC4B5]">({r.latitude.toFixed(3)}, {r.longitude.toFixed(3)})</span>
                    <span>•</span>
                    <span>Reported by <strong className="text-white">{r.reporter_name}</strong></span>
                    <span>•</span>
                    <span className="text-[11px] text-[#e5f3ed]/80">{formatIndianDateTime(r.created_at, true)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
                  {getStatusBadge(r.status)}
                  <select
                    aria-label={`Update status for report ${r.id}`}
                    value={r.status}
                    onChange={(e) => handleStatusChange(r.id, e.target.value)}
                    className="bg-dark-bg border border-dark-border text-[11px] rounded-lg px-2 py-1 text-white font-semibold focus:outline-none focus:border-brand-500 cursor-pointer"
                  >
                    <option value="SUBMITTED">Submitted</option>
                    <option value="INVESTIGATING">Investigating</option>
                    <option value="VERIFIED">Verified</option>
                    <option value="RESOLVED">Resolved</option>
                  </select>
                  <button
                    type="button"
                    aria-label={`Delete report ${r.id}`}
                    onClick={() => handleDeleteReport(r.id)}
                    disabled={deletingId === r.id}
                    className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 transition-colors cursor-pointer"
                    title="Delete report"
                  >
                    {deletingId === r.id ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <p className="text-xs text-[#e5f3ed] leading-relaxed">{r.description}</p>

              <div className="bg-dark-bg/90 border border-brand-500/30 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <Sparkles className="w-5 h-5 text-brand-400 shrink-0" aria-hidden="true" />
                  <div>
                    <span className="text-[#9DC4B5] text-[10px] uppercase font-mono font-bold block">Computer Vision Automated Classification</span>
                    <span className="font-bold text-white text-xs">{r.ai_classification || 'Biomass Burning / Dust Plume Detected'}</span>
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
  );
}
