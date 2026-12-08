import React from 'react';
import { Upload, RefreshCw } from 'lucide-react';

export default function ReportSubmitForm({
  selectedCity,
  incidentType,
  setIncidentType,
  locationName,
  setLocationName,
  lat,
  setLat,
  lon,
  setLon,
  reporterName,
  setReporterName,
  description,
  setDescription,
  previewUrl,
  submitting,
  handleUseCityCoords,
  handleFileChange,
  handleSubmit,
}) {
  return (
    <div className="bg-dark-surface border border-dark-border rounded-2xl p-5 shadow-xl space-y-4">
      <div className="flex items-center justify-between border-b border-dark-border/60 pb-3">
        <div className="flex items-center gap-2">
          <Upload className="w-5 h-5 text-brand-400" aria-hidden="true" />
          <h2 className="text-base font-bold text-white">Report Pollution Incident</h2>
        </div>
        <span className="text-[10px] font-mono text-[#9DC4B5] bg-brand-500/10 px-2 py-0.5 rounded border border-brand-500/20">AI Vision Enabled</span>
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
          <div className="text-white mb-1 font-semibold flex items-center justify-between">
            <label htmlFor="report-location-name">Location Name</label>
            <button type="button" onClick={handleUseCityCoords} className="text-[10px] text-[#9DC4B5] hover:text-white transition-colors">
              Reset to {selectedCity}
            </button>
          </div>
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
          <div className="text-white mb-1 font-semibold flex items-center justify-between">
            <label htmlFor="report-evidence-file">Photograph Evidence</label>
            <span className="text-[10px] text-[#9DC4B5] font-mono">CV Scanner</span>
          </div>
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
          {submitting ? <><RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" /><span>Analyzing with AI Vision...</span></> : <><Upload className="w-4 h-4" aria-hidden="true" /><span>Submit Incident Report</span></>}
        </button>
      </form>
    </div>
  );
}
