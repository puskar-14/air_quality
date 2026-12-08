import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import ErrorBoundary from './components/ErrorBoundary';

// Lazy-loaded Route Pages (Code Splitting for fast initial load)
const LandingPage = lazy(() => import('./pages/LandingPage'));
const OverviewPage = lazy(() => import('./pages/OverviewPage'));
const DigitalTwinPage = lazy(() => import('./pages/DigitalTwinPage'));
const LiveAqiPage = lazy(() => import('./pages/LiveAqiPage'));
const ForecastPage = lazy(() => import('./pages/ForecastPage'));
const SourceAttributionPage = lazy(() => import('./pages/SourceAttributionPage'));
const SmartRoutesPage = lazy(() => import('./pages/SmartRoutesPage'));
const PersonalExposurePage = lazy(() => import('./pages/PersonalExposurePage'));
const EquityPage = lazy(() => import('./pages/EquityPage'));
const AnomalyPage = lazy(() => import('./pages/AnomalyPage'));
const CommunityReportsPage = lazy(() => import('./pages/CommunityReportsPage'));
const ScenarioSimulatorPage = lazy(() => import('./pages/ScenarioSimulatorPage'));
const AirSenseChatPage = lazy(() => import('./pages/AirSenseChatPage'));
const PlannerPage = lazy(() => import('./pages/PlannerPage'));
const SensitiveLocationsPage = lazy(() => import('./pages/SensitiveLocationsPage'));
const IndoorOutdoorPage = lazy(() => import('./pages/IndoorOutdoorPage'));

function PageLoader() {
  return (
    <div role="status" aria-live="polite" className="flex items-center justify-center h-80">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-[#9DC4B5] border-t-transparent rounded-full animate-spin" />
        <span className="text-xs text-[#e5f3ed]">Loading environmental module...</span>
      </div>
    </div>
  );
}

function AppLayout({ children }) {
  const location = useLocation();
  const isLanding = location.pathname === '/';

  const skipLink = (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[3000] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-brand-600 focus:text-white focus:font-bold focus:text-xs focus:shadow-xl"
    >
      Skip to main content
    </a>
  );

  if (isLanding) {
    return (
      <>
        {skipLink}
        <main id="main-content" tabIndex={-1}>{children}</main>
      </>
    );
  }

  return (
    <div className="min-h-screen bg-dark-bg text-white flex flex-col">
      {skipLink}
      <Navbar />
      <div className="flex-1 flex max-w-[1600px] w-full mx-auto">
        <Sidebar />
        <main id="main-content" tabIndex={-1} className="flex-1 p-6 overflow-y-auto focus:outline-none">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppLayout>
          <ErrorBoundary>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/overview" element={<OverviewPage />} />
                <Route path="/digital-twin" element={<DigitalTwinPage />} />
                <Route path="/live-aqi" element={<LiveAqiPage />} />
                <Route path="/forecast" element={<ForecastPage />} />
                <Route path="/source-attribution" element={<SourceAttributionPage />} />
                <Route path="/smart-routes" element={<SmartRoutesPage />} />
                <Route path="/personal-exposure" element={<PersonalExposurePage />} />
                <Route path="/equity" element={<EquityPage />} />
                <Route path="/anomalies" element={<AnomalyPage />} />
                <Route path="/community" element={<CommunityReportsPage />} />
                <Route path="/scenario-simulator" element={<ScenarioSimulatorPage />} />
                <Route path="/chat" element={<AirSenseChatPage />} />
                <Route path="/planner" element={<PlannerPage />} />
                <Route path="/sensitive-locations" element={<SensitiveLocationsPage />} />
                <Route path="/indoor-outdoor" element={<IndoorOutdoorPage />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </AppLayout>
      </BrowserRouter>
    </AppProvider>
  );
}
