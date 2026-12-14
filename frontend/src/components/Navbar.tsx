'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Bell, Globe, RefreshCw, ChevronRight, AlertCircle, Mic, Sparkles } from 'lucide-react';
import { api } from '../lib/api';

const breadcrumbMap: Record<string, string[]> = {
  '/dashboard': ['Dashboard'],
  '/dashboard/admin': ['Admin', 'System Dashboard'],
  '/dashboard/control-room': ['Control Room', 'Emergency Command'],
  '/dashboard/field': ['Field Ops', 'My Dashboard'],
  '/dashboard/logistics': ['Logistics', 'Supply Command'],
  '/dashboard/user': ['Citizen', 'My Portal'],
  '/emergency': ['Operations', 'Incidents'],
  '/map': ['Operations', 'Map & GIS'],
  '/routes': ['Operations', 'Routes'],
  '/tracking': ['Operations', 'Vehicles'],
  '/shipments': ['Operations', 'Shipments'],
  '/reporting': ['Operations', 'Field Reports'],
  '/analytics': ['Intelligence', 'Analytics'],
  '/settings': ['Admin', 'Settings'],
};

interface NavbarProps {
  onOpenAssistant?: () => void;
}

export default function Navbar({ onOpenAssistant }: NavbarProps) {

  const pathname = usePathname();
  const [time, setTime] = useState<string>('');
  const [date, setDate] = useState<string>('');
  const [activeAlerts, setActiveAlerts] = useState<number>(0);
  const [language, setLanguage] = useState<string>('en');
  const [showAlertPanel, setShowAlertPanel] = useState(false);

  // Live clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(
        now.toLocaleTimeString('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour12: false,
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
      setDate(
        now.toLocaleDateString('en-IN', {
          timeZone: 'Asia/Kolkata',
          weekday: 'short',
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch active critical alerts
  useEffect(() => {
    if (pathname === '/login' || pathname === '/register' || pathname === '/') return;
    const fetchAlerts = async () => {
      try {
        const res = await api.get('/alerts/');
        if (Array.isArray(res.data)) {
          setActiveAlerts(res.data.filter((a: any) => a.severity === 'Critical' && a.is_active).length);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 20000);
    return () => clearInterval(interval);
  }, [pathname]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedLang = localStorage.getItem('nexora_lang') || 'en';
      setLanguage(savedLang);
    }
  }, []);

  const handleLanguageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newLang = e.target.value;
    setLanguage(newLang);
    localStorage.setItem('nexora_lang', newLang);
    window.location.reload();
  };

  if (pathname === '/login' || pathname === '/register' || pathname === '/') return null;

  const crumbs = breadcrumbMap[pathname] || [pathname.replace('/', '').toUpperCase()];

  return (
    <header
      className="h-14 flex items-center justify-between px-6 z-10 sticky top-0 flex-shrink-0 animate-header-enter"
      style={{
        background: 'rgba(7, 17, 31, 0.90)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(255,255,255,0.07)',
        boxShadow: '0 4px 24px rgba(0,0,0,0.4)',
      }}
    >

      {/* Left — Breadcrumb */}
      <div className="flex items-center gap-3">
        <nav className="flex items-center gap-1.5 text-xs">
          <span className="text-slate-500 font-medium">NEXORA</span>
          {crumbs.map((crumb, i) => (
            <React.Fragment key={i}>
              <ChevronRight
                style={{ width: '12px', height: '12px' }}
                className="text-slate-600"
              />
              <span className={i === crumbs.length - 1 ? 'font-bold text-slate-200' : 'text-slate-500'}>
                {crumb}
              </span>
            </React.Fragment>
          ))}
        </nav>

        {/* Critical Alert Badge */}
        {activeAlerts > 0 && (
          <div className="flex items-center gap-1.5 bg-red-500/15 text-red-400 border border-red-500/30 px-2.5 py-1 rounded-full text-[10px] font-bold font-mono animate-pulse">
            <AlertCircle style={{ width: '10px', height: '10px' }} />
            <span>{activeAlerts} CRITICAL</span>
          </div>
        )}
      </div>

      {/* Right — Controls */}
      <div className="flex items-center gap-4">

        {/* Date/Time */}
        <div className="hidden md:flex flex-col items-end">
          <span className="text-xs font-bold text-slate-200 font-mono tracking-wide">{time}</span>
          <span className="text-[9px] text-slate-500 font-mono tracking-wide">{date} • IST</span>
        </div>

        {/* Divider */}
        <div className="h-6 w-px bg-white/10" />

        {/* Language Selector */}
        <div className="flex items-center gap-1.5">
          <Globe style={{ width: '14px', height: '14px' }} className="text-slate-500" />
          <select
            value={language}
            onChange={handleLanguageChange}
            className="bg-transparent border-none text-xs text-slate-400 font-medium focus:outline-none cursor-pointer pr-1"
          >
            <option value="en" className="bg-[#07111F]">EN</option>
            <option value="hi" className="bg-[#07111F]">हि</option>
            <option value="as" className="bg-[#07111F]">অস</option>
          </select>
        </div>

        {/* Divider */}
        <div className="h-6 w-px bg-white/10" />

        {/* Notification Bell */}
        <button
          onClick={() => setShowAlertPanel(!showAlertPanel)}
          className="relative p-2 rounded-lg hover:bg-white/10 text-slate-500 hover:text-slate-200 transition-all"
          title="Notifications"
        >
          <Bell style={{ width: '16px', height: '16px' }} />
          {activeAlerts > 0 && (
            <>
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full animate-ping" />
            </>
          )}
        </button>

        {/* AI Voice Assistant Quick Launcher */}
        <button
          onClick={onOpenAssistant}
          className="flex items-center gap-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-3 py-1.5 rounded-xl text-xs font-bold font-mono tracking-wide transition-all shadow-sm cursor-pointer"
          title="Open AI Voice Assistant & Decision Copilot"
        >
          <Mic className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
          <span className="hidden sm:inline">VOICE INTEL</span>
        </button>

        {/* Refresh button */}
        <button
          onClick={() => window.location.reload()}
          className="p-2 rounded-lg hover:bg-white/10 text-slate-500 hover:text-emerald-400 transition-all"
          title="Refresh"
        >
          <RefreshCw style={{ width: '14px', height: '14px' }} />
        </button>
      </div>
    </header>
  );
}
