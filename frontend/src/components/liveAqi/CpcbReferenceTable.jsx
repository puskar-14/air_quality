import React from 'react';
import { Info } from 'lucide-react';

const CPCB_ROWS = [
  ['0 - 50', 'text-emerald-400', 'Good', 'text-emerald-300', '0 - 30 µg/m³', '0 - 50 µg/m³', '0 - 40 µg/m³', 'Minimal health impact.'],
  ['51 - 100', 'text-lime-400', 'Satisfactory', 'text-lime-300', '31 - 60 µg/m³', '51 - 100 µg/m³', '41 - 80 µg/m³', 'Minor breathing discomfort to sensitive people.'],
  ['101 - 200', 'text-amber-400', 'Moderate', 'text-amber-300', '61 - 90 µg/m³', '101 - 250 µg/m³', '81 - 180 µg/m³', 'Discomfort to people with lungs, asthma and heart diseases.'],
  ['201 - 300', 'text-orange-400', 'Poor', 'text-orange-300', '91 - 120 µg/m³', '251 - 350 µg/m³', '181 - 280 µg/m³', 'Breathing discomfort to most people on prolonged exposure.'],
  ['301 - 400', 'text-rose-400', 'Very Poor', 'text-rose-300', '121 - 250 µg/m³', '351 - 430 µg/m³', '281 - 400 µg/m³', 'Respiratory illness on prolonged exposure.'],
  ['401 - 500', 'text-purple-400', 'Severe', 'text-purple-300', '250+ µg/m³', '430+ µg/m³', '400+ µg/m³', 'Affects healthy people and seriously impacts those with existing diseases.'],
];

export default function CpcbReferenceTable() {
  return (
    <div className="bg-dark-surface/90 border border-dark-border rounded-xl p-5 shadow-lg">
      <h2 className="text-base font-bold text-white mb-3 flex items-center gap-2">
        <Info className="w-4 h-4 text-brand-400" aria-hidden="true" />
        CPCB National Air Quality Index (NAQI) Breakpoint Standards
      </h2>
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-dark-bg text-white font-mono uppercase border-b border-dark-border">
            <tr>
              <th className="py-2.5 px-3">AQI Range</th>
              <th className="py-2.5 px-3">Category</th>
              <th className="py-2.5 px-3">PM2.5 (24-hr)</th>
              <th className="py-2.5 px-3">PM10 (24-hr)</th>
              <th className="py-2.5 px-3">NO2 (24-hr)</th>
              <th className="py-2.5 px-3">Health Impact Description</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-dark-border/60 font-mono text-white">
            {CPCB_ROWS.map(([range, rCls, cat, cCls, pm25, pm10, no2, impact]) => (
              <tr key={range} className="hover:bg-dark-hover/30">
                <td className={`py-2 px-3 font-bold ${rCls}`}>{range}</td>
                <td className={`py-2 px-3 ${cCls}`}>{cat}</td>
                <td className="py-2 px-3">{pm25}</td>
                <td className="py-2 px-3">{pm10}</td>
                <td className="py-2 px-3">{no2}</td>
                <td className="py-2 px-3 font-sans text-white/90">{impact}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
