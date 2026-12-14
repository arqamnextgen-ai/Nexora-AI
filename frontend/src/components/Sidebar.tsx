'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Map, Route, Truck, AlertTriangle, FileText,
  Package, MessageSquareCode, LogOut, Wifi, WifiOff, Bell,
  BarChart2, Users, Settings, Shield, ChevronRight,
  ClipboardList, Tag, Activity, Beaker
} from 'lucide-react';
import { useOfflineSync } from '../hooks/useOfflineSync';
import { useAuth } from '../hooks/useAuth';
import { getDashboardRoute, getRoleBadgeClass } from '../lib/roleRouter';
import { NexoraIcon } from './NexoraLogo';

interface SidebarProps {
  onOpenAssistant: () => void;
}

type NavItem = { name: string; path: string; icon: React.ElementType };
type NavGroup = { label: string; items: NavItem[] };

const NAV_CONFIG: Record<string, NavGroup[]> = {
  'Admin': [
    {
      label: 'System Governance',
      items: [
        { name: 'Admin Dashboard', path: '/dashboard/admin', icon: LayoutDashboard },
        { name: 'User Management', path: '/dashboard/admin', icon: Users },
        { name: 'Citizen Complaints', path: '/dashboard/user', icon: Tag },
      ],
    },
    {
      label: 'Regional Operations',
      items: [
        { name: 'Emergency Command', path: '/emergency', icon: AlertTriangle },
        { name: 'GIS Command Map', path: '/map', icon: Map },
        { name: 'Route Intelligence', path: '/routes', icon: Route },
        { name: 'Fleet & Tracking', path: '/tracking', icon: Truck },
        { name: 'Supply Chain', path: '/shipments', icon: Package },
        { name: 'Field Reports', path: '/reporting', icon: FileText },
      ],
    },
  ],
  'Control Room Officer': [
    {
      label: 'Incident Command',
      items: [
        { name: 'Control Room Hub', path: '/dashboard/control-room', icon: Activity },
        { name: 'Active Incidents', path: '/emergency', icon: AlertTriangle },
        { name: 'GIS Live Map', path: '/map', icon: Map },
      ],
    },
    {
      label: 'Logistics Intelligence',
      items: [
        { name: 'Route Solvers', path: '/routes', icon: Route },
        { name: 'Vehicle Tracking', path: '/tracking', icon: Truck },
        { name: 'Shipment Priority', path: '/shipments', icon: Package },
      ],
    },
    {
      label: 'Public Feedback',
      items: [
        { name: 'Citizen Reports', path: '/dashboard/user', icon: Tag },
      ],
    },
  ],
  'Field Officer': [
    {
      label: 'Field Operations',
      items: [
        { name: 'Field Assessment', path: '/dashboard/field', icon: ClipboardList },
        { name: 'Submit Ground Report', path: '/reporting', icon: FileText },
        { name: 'Corridor Incidents', path: '/emergency', icon: AlertTriangle },
      ],
    },
    {
      label: 'Awareness',
      items: [
        { name: 'GIS Map', path: '/map', icon: Map },
        { name: 'Fleet Vectors', path: '/tracking', icon: Truck },
      ],
    },
  ],
  'Logistics Operator': [
    {
      label: 'Fleet Operations',
      items: [
        { name: 'Logistics HQ & Tracking', path: '/dashboard/logistics', icon: Package },
        { name: 'Live GPS Fleet', path: '/tracking', icon: Truck },
        { name: 'Route Planning', path: '/routes', icon: Route },
        { name: 'Shipments', path: '/shipments', icon: Package },
      ],
    },
    {
      label: 'Situational Awareness',
      items: [
        { name: 'GIS Road Map', path: '/map', icon: Map },
        { name: 'Corridor Alerts', path: '/emergency', icon: AlertTriangle },
      ],
    },
  ],
  'User': [
    {
      label: 'Citizen Portal',
      items: [
        { name: 'My Dashboard', path: '/dashboard/user', icon: LayoutDashboard },
        { name: 'Report Road Hazard', path: '/dashboard/user', icon: Tag },
        { name: 'Highway Alerts', path: '/dashboard/user', icon: Bell },
      ],
    },
  ],
};

export default function Sidebar({ onOpenAssistant }: SidebarProps) {
  const pathname = usePathname();
  const { isOnline, queueCount } = useOfflineSync();
  const { user, logout } = useAuth();

  if (pathname === '/login' || pathname === '/register' || pathname === '/') return null;

  const role = user?.role || 'Control Room Officer';
  const navGroups = NAV_CONFIG[role] || NAV_CONFIG['Control Room Officer'];

  return (
    <aside
      className="w-64 flex-shrink-0 flex flex-col h-screen sticky top-0 z-20 select-none relative overflow-hidden animate-sidebar-enter"
      style={{
        borderRight: '1px solid rgba(255,255,255,0.08)',
        boxShadow: '4px 0 24px rgba(0,0,0,0.5)',
      }}
    >
      {/* Sidebar Mountain & Winding Highway Background Layer (No Blur, High Clarity) */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden select-none">
        <div
          className="absolute inset-0 bg-cover bg-no-repeat opacity-80 brightness-90"
          style={{
            backgroundImage: `url('/images/dashboard-mountain-bg.jpg')`,
            backgroundPosition: 'left 15% center',
          }}
        />
        {/* Subtle dark gradient overlay without blur for crisp image visibility & clear text */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#07111F]/80 via-[#07111F]/60 to-[#07111F]/85" />
      </div>

      {/* Brand Header */}
      <div
        className="h-16 flex items-center px-5 flex-shrink-0 relative z-10 bg-[#07111F]/60"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}
      >
        <Link href="/dashboard" className="flex items-center gap-3 flex-1 group">
          <NexoraIcon className="w-8 h-8 flex-shrink-0 group-hover:scale-105 transition-transform drop-shadow" />
          <div className="min-w-0">
            <span className="block font-black tracking-widest text-white text-base leading-none drop-shadow-sm">NEXORA</span>
            <span className="block text-[9px] font-mono text-emerald-400 tracking-widest uppercase leading-tight mt-0.5 font-bold">
              NER Logistics Intel
            </span>
          </div>
        </Link>
      </div>

      {/* Network Status Pill */}
      <div className="mx-4 mt-3 flex-shrink-0 relative z-10">
        <div className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[11px] font-bold font-mono uppercase tracking-wider transition-all backdrop-blur-none ${
          isOnline
            ? 'bg-[#07111F]/85 border border-emerald-500/40 text-emerald-400 shadow-sm'
            : 'bg-[#07111F]/85 border border-amber-500/40 text-amber-400 shadow-sm'
        }`}>
          <div className="flex items-center gap-2">
            <div className="relative flex items-center justify-center">
              {isOnline
                ? <Wifi className="w-4 h-4 text-emerald-400" />
                : <WifiOff className="w-4 h-4 text-amber-400" />
              }
              <span className={`absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full live-status-dot ${
                isOnline ? 'bg-emerald-400' : 'bg-amber-400'
              }`} />
            </div>
            <span className="text-white font-semibold">{isOnline ? 'System Online' : 'Offline Engine'}</span>
          </div>
          {queueCount > 0 && (
            <span className="text-[10px] bg-amber-400/20 text-amber-300 border border-amber-400/40 px-2 py-0.5 rounded-full font-bold animate-pulse">
              {queueCount} Q
            </span>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-5 scrollbar-thin relative z-10">
        {navGroups.map((group) => (
          <div key={group.label}>
            <p
              className="px-3 text-[10px] font-mono font-bold uppercase tracking-wider mb-1.5 text-slate-300 drop-shadow-sm"
            >
              {group.label}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const isActive = pathname === item.path || (item.path !== '/dashboard/admin' && pathname.startsWith(item.path + '/'));
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name + item.path}
                    href={item.path}
                    className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition-all duration-200 cursor-pointer shadow-sm group hover:translate-x-1"
                    style={isActive ? {
                      background: 'rgba(16, 185, 129, 0.25)',
                      border: '1px solid rgba(16, 185, 129, 0.50)',
                      color: '#34D399',
                      fontWeight: 700,
                    } : {
                      background: 'rgba(7, 17, 31, 0.55)',
                      color: '#F1F5F9',
                      border: '1px solid rgba(255,255,255,0.06)',
                    }}
                  >
                    <Icon
                      className={`w-4 h-4 flex-shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                        isActive ? 'text-emerald-400' : 'text-slate-300'
                      }`}
                    />
                    <span className="truncate">{item.name}</span>
                    {isActive && (
                      <ChevronRight className="w-3.5 h-3.5 ml-auto text-emerald-400 opacity-90 transition-transform group-hover:translate-x-0.5" />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* AI Decision Copilot */}
      <div
        className="px-3 py-2.5 flex-shrink-0 relative z-10"
        style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}
      >
        <button
          onClick={onOpenAssistant}
          className="w-full h-11 flex items-center justify-between font-bold py-2 px-4 rounded-xl transition-all text-xs tracking-wider uppercase cursor-pointer text-white"
          style={{
            background: 'linear-gradient(135deg, #0B8F78 0%, #10B981 60%, #00E5FF 100%)',
            boxShadow: '0 4px 14px rgba(11, 143, 120, 0.4)',
          }}
        >
          <div className="flex items-center gap-2">
            <MessageSquareCode className="w-4 h-4 flex-shrink-0" />
            <span>Decision Copilot</span>
          </div>
          <span className="flex items-center gap-1 text-[10px] font-mono font-bold bg-black/20 px-2 py-0.5 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            LIVE
          </span>
        </button>
      </div>

      {/* User Profile Footer */}
      {user && (
        <div
          className="p-3.5 space-y-2 flex-shrink-0 relative z-10 bg-[#07111F]/70"
          style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-300 font-black text-sm flex-shrink-0">
              {user.full_name.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-white truncate drop-shadow-sm">{user.full_name}</p>
              <span className="text-[9px] font-mono tracking-wide uppercase font-bold px-2 py-0.5 rounded-md border inline-block mt-0.5 bg-purple-500/20 border-purple-500/40 text-purple-300">
                {role}
              </span>
            </div>
            <button
              onClick={logout}
              className="p-2 rounded-xl text-slate-400 hover:text-red-400 hover:bg-red-500/20 transition-all flex-shrink-0 cursor-pointer"
              title="Log Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
