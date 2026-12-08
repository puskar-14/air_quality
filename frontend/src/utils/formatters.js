/**
 * Shared date/time formatting helpers across exposure logs and community triage feeds.
 */

export function formatIndianDateTime(dateStr, includeYear = false) {
  if (!dateStr) return 'Recent';
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return String(dateStr);
    const options = {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    };
    if (includeYear) options.year = 'numeric';
    return d.toLocaleDateString('en-IN', options);
  } catch {
    return String(dateStr);
  }
}
