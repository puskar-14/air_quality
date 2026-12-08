import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { calculateExposureDose, getCpcbAqiCategory } from '../src/utils/aqiUtils.js';
import { formatIndianDateTime } from '../src/utils/formatters.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '..');

function readFrontendFile(relPath) {
  return fs.readFileSync(path.join(frontendRoot, relPath), 'utf8');
}

test('App.jsx implements lazy route code splitting, ErrorBoundary, and skip-to-content link', () => {
  const appSrc = readFrontendFile('src/App.jsx');
  assert.match(appSrc, /lazy\(\(\)\s*=>\s*import\(['"]\.\/pages\/DigitalTwinPage['"]\)\)/);
  assert.match(appSrc, /<Suspense\s+fallback=/);
  assert.match(appSrc, /<ErrorBoundary>/);
  assert.match(appSrc, /href="#main-content"/);
  assert.match(appSrc, /id="main-content"/);
});

test('Navbar.jsx provides accessible landmarks, combobox/listbox roles, and button options', () => {
  const navSrc = readFrontendFile('src/components/Navbar.jsx');
  assert.match(navSrc, /role="search"/);
  assert.match(navSrc, /role="combobox"/);
  assert.match(navSrc, /role="listbox"/);
  assert.match(navSrc, /role="option"/);
  assert.match(navSrc, /aria-label="Filter by state"/);
  assert.match(navSrc, /aria-label="Select active city"/);
  assert.match(navSrc, /aria-label="Refresh real-time telemetry"/);
});

test('AirSenseChatPage.jsx provides accessible dialog modal, live log region, and Escape handler', () => {
  const chatSrc = readFrontendFile('src/pages/AirSenseChatPage.jsx');
  assert.match(chatSrc, /role="log"/);
  assert.match(chatSrc, /aria-live="polite"/);
  assert.match(chatSrc, /role="dialog"/);
  assert.match(chatSrc, /aria-modal="true"/);
  assert.match(chatSrc, /e\.key === 'Escape'/);
});

test('All API client exports match backend endpoints and pass city context cleanly', () => {
  const clientSrc = readFrontendFile('src/api/client.js');
  for (const fnName of [
    'getDashboardStats',
    'getLiveAqi',
    'getSupportedCities',
    'getExposureSummary',
    'recordExposure',
    'deleteExposureRecord',
    'getCommunityReports',
    'getReportsSummary',
    'submitCommunityReport',
    'deleteCommunityReport',
    'getIndoorStatus',
    'recordIndoorReading',
    'sendChatMessage',
    'getLlmStatus',
    'saveLlmKey',
    'planOutdoorActivity',
    'planOutdoorEvent',
  ]) {
    assert.ok(clientSrc.includes(`export const ${fnName}`), `Missing API export: ${fnName}`);
  }
  assert.match(clientSrc, /getIndoorStatus = \(city = 'Kharagpur'\)/);
});

test('SensitiveLocationsPage uses current_category rather than undefined category_text', () => {
  const sensSrc = readFrontendFile('src/pages/SensitiveLocationsPage.jsx');
  assert.doesNotMatch(sensSrc, /category_text/);
  assert.match(sensSrc, /loc\.current_category/);
});

test('vite.config.js defines manualChunks for chunk size optimization', () => {
  const viteSrc = readFrontendFile('vite.config.js');
  assert.match(viteSrc, /manualChunks/);
  assert.match(viteSrc, /react-vendor/);
  assert.match(viteSrc, /leaflet-vendor/);
  assert.match(viteSrc, /charts-vendor/);
});

test('calculateExposureDose computes inhaled dose and risk level accurately', () => {
  const walk = calculateExposureDose('Walking', 30, 50);
  assert.equal(walk.dose, 40);
  assert.equal(walk.rate, 1.6);
  assert.equal(walk.risk, 'MODERATE');

  const jog = calculateExposureDose('Jogging', 60, 60);
  assert.equal(jog.dose, 180);
  assert.equal(jog.risk, 'HIGH');

  const zero = calculateExposureDose('Walking', -10, -5);
  assert.equal(zero.dose, 0);
  assert.equal(zero.risk, 'LOW');
});

test('getCpcbAqiCategory maps all CPCB National AQI breakpoints correctly', () => {
  assert.equal(getCpcbAqiCategory(35), 'Good');
  assert.equal(getCpcbAqiCategory(85), 'Satisfactory');
  assert.equal(getCpcbAqiCategory(150), 'Moderate');
  assert.equal(getCpcbAqiCategory(240), 'Poor');
  assert.equal(getCpcbAqiCategory(360), 'Very Poor');
  assert.equal(getCpcbAqiCategory(450), 'Severe');
});

test('formatIndianDateTime formats valid timestamps and handles missing or invalid inputs', () => {
  assert.equal(formatIndianDateTime(null), 'Recent');
  assert.equal(formatIndianDateTime(''), 'Recent');
  assert.equal(formatIndianDateTime('not-a-date'), 'not-a-date');
  const formatted = formatIndianDateTime('2026-12-08T10:30:00Z');
  assert.equal(typeof formatted, 'string');
  assert.ok(formatted.length > 5 && formatted !== 'Recent');
  const withYear = formatIndianDateTime('2026-12-08T10:30:00Z', true);
  assert.match(withYear, /2026/);
});

test('Shared useLocationSearch hook and session-scoped LLM keys are wired properly', () => {
  const navSrc = readFrontendFile('src/components/Navbar.jsx');
  const liveSrc = readFrontendFile('src/pages/LiveAqiPage.jsx');
  const chatSrc = readFrontendFile('src/pages/AirSenseChatPage.jsx');
  assert.match(navSrc, /useLocationSearch/);
  assert.match(liveSrc, /useLocationSearch/);
  assert.match(chatSrc, /sessionStorage\.setItem\(['"]urbanair_llm_key['"]/);
  assert.match(chatSrc, /htmlFor="llm-api-key-input"/);
});
