import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Radio,
  Layers,
  TrendingUp,
  Cpu,
  AlertOctagon,
  Navigation,
  User,
  Scale,
  Sparkles,
  Users,
  Sliders,
  Calendar,
  Building2,
  Home
} from 'lucide-react';

const navItems = [
  { path: '/overview', label: 'Overview', icon: LayoutDashboard },
  { path: '/digital-twin', label: 'Urban Digital Twin', icon: Layers, highlight: true },
  { path: '/live-aqi', label: 'Live AQI & Stations', icon: Radio },
  { path: '/forecast', label: 'Pollution Forecast', icon: TrendingUp },
  { path: '/source-attribution', label: 'Source Attribution', icon: Cpu },
  { path: '/smart-routes', label: 'Smart Routes', icon: Navigation },
  { path: '/personal-exposure', label: 'Personal Exposure', icon: User },
  { path: '/equity', label: 'Air Quality Equity', icon: Scale },
  { path: '/anomalies', label: 'Anomaly Detection', icon: AlertOctagon },
  { path: '/chat', label: 'AirSense AI', icon: Sparkles },
  { path: '/scenario-simulator', label: 'What-If Simulator', icon: Sliders },
  { path: '/community', label: 'Community Reports', icon: Users },
  { path: '/planner', label: 'Activity Planner', icon: Calendar },
  { path: '/sensitive-locations', label: 'Sensitive Locations', icon: Building2 },
  { path: '/indoor-outdoor', label: 'Indoor vs Outdoor', icon: Home },
];

export default function Sidebar() {
  return (
    <aside aria-label="Module sidebar" className="w-64 bg-dark-bg/95 border-r border-dark-border h-[calc(100vh-65px)] sticky top-[65px] flex flex-col justify-between p-4 overflow-y-auto">
      <nav aria-label="Primary navigation" className="space-y-1">
        <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-white">
          Core Intelligence
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-brand-500/40 text-white border border-brand-400/60 shadow-sm font-bold'
                    : 'text-white/90 hover:text-white hover:bg-dark-surface'
                } ${item.highlight ? 'relative font-semibold' : ''}`
              }
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
              {item.highlight && (
                <span aria-hidden="true" className="ml-auto w-2 h-2 rounded-full bg-[#9DC4B5] animate-ping" />
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer System Info */}
      <div className="pt-4 border-t border-dark-border/80 text-[11px] text-white/85 space-y-1 px-2">
        <div className="flex items-center justify-between">
          <span>Engine Status</span>
          <span className="text-emerald-400 font-mono font-medium flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> ONLINE
          </span>
        </div>
        <div className="text-[10px] text-white/70">
          Kharagpur Digital Twin v1.4
        </div>
      </div>
    </aside>
  );
}
