import React from 'react';

export const getCategoryStyles = (category) => {
  const cat = (category || '').toLowerCase();
  if (cat.includes('good')) {
    return { bg: 'bg-emerald-500/15', text: 'text-emerald-400', border: 'border-emerald-500/30', dot: 'bg-emerald-400' };
  } else if (cat.includes('satisfactory')) {
    return { bg: 'bg-lime-500/15', text: 'text-lime-400', border: 'border-lime-500/30', dot: 'bg-lime-400' };
  } else if (cat.includes('moderate')) {
    return { bg: 'bg-amber-500/15', text: 'text-amber-400', border: 'border-amber-500/30', dot: 'bg-amber-400' };
  } else if (cat.includes('poor') && !cat.includes('very')) {
    return { bg: 'bg-orange-500/15', text: 'text-orange-400', border: 'border-orange-500/30', dot: 'bg-orange-400' };
  } else if (cat.includes('very poor')) {
    return { bg: 'bg-red-500/15', text: 'text-red-400', border: 'border-red-500/30', dot: 'bg-red-400' };
  } else {
    return { bg: 'bg-purple-900/20', text: 'text-purple-300', border: 'border-purple-600/40', dot: 'bg-purple-400' };
  }
};

export default function AQIBadge({ aqi, category, size = 'md', showCategory = true }) {
  const styles = getCategoryStyles(category);
  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-sm px-2.5 py-1',
    lg: 'text-lg px-4 py-2 font-bold',
    xl: 'text-3xl px-6 py-3 font-extrabold',
  }[size] || 'text-sm px-2.5 py-1';

  return (
    <div className={`inline-flex items-center gap-2 rounded-lg border font-mono ${styles.bg} ${styles.text} ${styles.border} ${sizeClasses}`}>
      <span className={`w-2 h-2 rounded-full animate-pulse ${styles.dot}`} />
      <span>{aqi !== undefined && aqi !== null ? Math.round(aqi) : '--'} AQI</span>
      {showCategory && category && (
        <span className="font-sans font-medium text-xs opacity-90 border-l border-white/20 pl-2">
          {category}
        </span>
      )}
    </div>
  );
}
