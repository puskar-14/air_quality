import React from 'react';
import { ShieldCheck, ShieldAlert, AlertTriangle } from 'lucide-react';

export default function ConfidencePill({ level = 'HIGH', description }) {
  const lvl = (level || '').toUpperCase();
  
  if (lvl.includes('HIGH')) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-cyan-950/60 text-cyan-400 border border-cyan-800/40" title={description || 'Continuous CAAQMS reference-grade telemetry'}>
        <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
        HIGH CONFIDENCE
      </span>
    );
  } else if (lvl.includes('MED')) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-950/60 text-amber-400 border border-amber-800/40" title={description || 'Spatial interpolation & proximity proxy'}>
        <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
        MEDIUM CONFIDENCE
      </span>
    );
  } else {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-950/60 text-rose-400 border border-rose-800/40" title={description || 'Extrapolated / high model variance'}>
        <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
        LOW CONFIDENCE
      </span>
    );
  }
}
