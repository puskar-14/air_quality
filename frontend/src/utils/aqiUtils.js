/**
 * Pure environmental utility functions shared across Personal Exposure,
 * AQI Badges, and Ventilation Advisories.
 */

export const BREATHING_RATES = {
  Walking: 1.6,
  Jogging: 3.0,
  Cycling: 2.6,
  Commuting: 1.2,
  'Indoor Work': 0.8,
};

/**
 * Compute estimated inhaled particulate dose proxy (µg) and risk tier.
 */
export function calculateExposureDose(activityType, durationMinutes, pm25) {
  const rate = BREATHING_RATES[activityType] ?? 1.5;
  const safeMinutes = Math.max(0, Number(durationMinutes) || 0);
  const safePm25 = Math.max(0, Number(pm25) || 0);
  const dose = Math.round(safePm25 * (safeMinutes / 60.0) * rate * 10) / 10;

  let risk = 'LOW';
  let riskColor = 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
  if (dose >= 120) {
    risk = 'HIGH';
    riskColor = 'text-rose-400 bg-rose-500/10 border-rose-500/30';
  } else if (dose >= 70) {
    risk = 'ELEVATED';
    riskColor = 'text-amber-400 bg-amber-500/10 border-amber-500/30';
  } else if (dose >= 40) {
    risk = 'MODERATE';
    riskColor = 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30';
  }
  return { dose, rate, risk, riskColor };
}

/**
 * Derive standard Indian CPCB AQI category label from numeric AQI.
 */
export function getCpcbAqiCategory(aqi) {
  const val = Number(aqi);
  if (Number.isNaN(val)) return 'Moderate';
  if (val <= 50) return 'Good';
  if (val <= 100) return 'Satisfactory';
  if (val <= 200) return 'Moderate';
  if (val <= 300) return 'Poor';
  if (val <= 400) return 'Very Poor';
  return 'Severe';
}
