'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { api } from '../../../lib/api';
import ProtectedRoute from '../../../components/ProtectedRoute';
import { useAuth } from '../../../hooks/useAuth';
import MapViewer from '../../../components/MapViewer';
import {
  ShieldAlert, AlertTriangle, Truck, Package, Activity, RefreshCw,
  CheckCircle2, Clock, MapPin, Zap, ChevronRight, Navigation, ShieldCheck,
  Radio, Check, Eye, Printer
} from 'lucide-react';
import IncidentPrintDocument from '../../../components/IncidentPrintDocument';

const SEVERITY_STYLE: Record<string, string> = {
  Critical: 'bg-red-50 border-red-200 text-red-700',
  High: 'bg-amber-50 border-amber-200 text-amber-700',
  Medium: 'bg-blue-50 border-blue-200 text-blue-700',
  Low: 'bg-emerald-50 border-emerald-200 text-emerald-700',
};

const STATUS_DOT: Record<string, string> = {
  REPORTED: 'bg-amber-500',
  VERIFICATION_PENDING: 'bg-blue-500',
  VERIFIED: 'bg-emerald-500',
  RESPONSE_ASSIGNED: 'bg-cyan-500',
  IN_PROGRESS: 'bg-purple-500',
  PARTIALLY_RESTORED: 'bg-indigo-500',
  RESTORED: 'bg-green-500',
  CLOSED: 'bg-slate-400',
};

function ControlRoomContent() {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [printIncident, setPrintIncident] = useState<any>(null);

  const fetchAll = useCallback(async () => {
    setRefreshing(true);
    try {
      const [statsRes, incRes, vehRes, alertRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/incidents/'),
        api.get('/vehicles/'),
        api.get('/alerts/'),
      ]);
      setStats(statsRes.data);
      setIncidents(incRes.data.slice(0, 10));
      setVehicles(vehRes.data);
      setAlerts(alertRes.data.filter((a: any) => a.is_active).slice(0, 6));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
    const interval = setInterval(fetchAll, 15000);
    return () => clearInterval(interval);
  }, [fetchAll]);

  const handleVerify = async (id: string) => {
    try {
      await api.put(`/incidents/${id}/status`, { new_status: 'VERIFIED', notes: 'Verified by Control Room Officer' });
      fetchAll();
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-80 space-x-3 text-cyan-600 font-mono text-xs">
        <RefreshCw className="w-6 h-6 animate-spin" />
        <span>Loading Control Room Operational Feed...</span>
      </div>
    );
  }

  const kpis = stats ? [
    { label: 'Active Incidents', value: stats.active_incidents_count, icon: ShieldAlert, color: 'text-red-400', iconBg: 'bg-red-500/20 border-red-500/30' },
    { label: 'Active Vehicles', value: stats.active_vehicles_count, icon: Truck, color: 'text-cyan-400', iconBg: 'bg-cyan-500/20 border-cyan-500/30' },
    { label: 'Blocked Corridors', value: stats.blocked_routes_count, icon: Navigation, color: 'text-amber-400', iconBg: 'bg-amber-500/20 border-amber-500/30' },
    { label: 'Delayed Cargo Runs', value: stats.delayed_shipments_count, icon: Package, color: 'text-purple-400', iconBg: 'bg-purple-500/20 border-purple-500/30' },
  ] : [];

  return (
    <div className="space-y-6 pb-12 text-slate-100 font-sans">

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-[#0B1728]/90 border border-white/10 shadow-2xl">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
              <Activity className="w-4 h-4 text-cyan-400" />
            </div>
            <h1 className="text-xl font-black text-white tracking-tight">Emergency Command Control Center</h1>
            <span className="flex items-center gap-1 text-[10px] font-bold font-mono text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 rounded-full ml-1">
              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
              LIVE TELEMETRY
            </span>
          </div>
          <p className="text-xs text-slate-400 font-medium">
            Welcome, {user?.full_name} · Real-time disaster response, multi-agent corridor dispatch, and inter-agency coordination.
          </p>
        </div>

        <button
          onClick={fetchAll}
          disabled={refreshing}
          className="flex items-center gap-2 bg-[#0D1828] border border-white/10 hover:bg-[#12223a] px-5 py-3 rounded-xl text-sm font-bold uppercase tracking-wider text-slate-200 transition-all shadow-md cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-cyan-400' : ''}`} />
          <span>Refresh Grid</span>
        </button>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <div key={k.label} className="p-5 rounded-2xl bg-[#0B1728]/90 border border-white/10 shadow-xl backdrop-blur-md">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">{k.label}</span>
              <div className={`w-8 h-8 rounded-lg ${k.iconBg} border flex items-center justify-center`}>
                <k.icon className={`w-4 h-4 ${k.color}`} />
              </div>
            </div>
            <p className="text-3xl font-black text-white font-mono">{k.value}</p>
          </div>
        ))}
      </div>

      {/* Main Grid: GIS Command Map & Active Incidents Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* GIS Map (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-[#0B1728]/90 border border-white/10 rounded-2xl overflow-hidden shadow-xl">
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-cyan-400" />
                <h3 className="text-xs font-bold text-white uppercase font-mono tracking-wider">
                  Northeast Geospatial Grid Map
                </h3>
              </div>
              <span className="text-[10px] font-mono text-slate-400">MapLibre GL Terrain Engine</span>
            </div>
            <MapViewer height={420} interactive={true} defaultView="standard" />
          </div>
        </div>

        {/* Active Incidents Queue (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-5 bg-[#0B1728]/90 border border-white/10 rounded-2xl shadow-xl flex flex-col justify-between h-full">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xs font-bold text-white uppercase font-mono tracking-wider">
                  Incident Verification Queue ({incidents.length})
                </h3>
                <span className="text-[10px] font-mono text-cyan-400 font-bold">Auto-prioritized</span>
              </div>

              <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1 scrollbar-thin">
                {incidents.map((inc) => (
                  <div
                    key={inc.id}
                    className="p-3.5 rounded-xl bg-[#07111F]/80 border border-white/10 hover:border-cyan-500/40 transition-all space-y-2"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${STATUS_DOT[inc.status] || 'bg-slate-400'}`} />
                        <span className="text-xs font-bold text-white uppercase font-mono">{inc.incident_type}</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase border ${
                        inc.severity === 'Critical' ? 'bg-red-500/20 text-red-400 border-red-500/30' :
                        inc.severity === 'High' ? 'bg-amber-500/20 text-amber-400 border-amber-500/30' :
                        inc.severity === 'Medium' ? 'bg-blue-500/20 text-blue-400 border-blue-500/30' :
                        'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                      }`}>
                        {inc.severity}
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed font-medium">
                      {inc.description}
                    </p>

                    <div className="flex items-center justify-between pt-2 border-t border-white/10 text-[10px] font-mono text-slate-400">
                      <div className="flex items-center gap-2">
                        <span>STATUS: <strong className="text-slate-200">{inc.status}</strong></span>
                        <button
                          type="button"
                          onClick={() => {
                            setPrintIncident(inc);
                            setTimeout(() => window.print(), 50);
                          }}
                          className="p-1 text-slate-400 hover:text-cyan-400 hover:bg-white/10 rounded transition-colors cursor-pointer"
                          title="Print Incident Report"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {inc.status === 'REPORTED' && (
                        <button
                          onClick={() => handleVerify(inc.id)}
                          className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 shadow-md"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Verify</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Print Document Layer */}
      <IncidentPrintDocument report={printIncident} />
    </div>
  );
}

export default function ControlRoomPage() {
  return (
    <ProtectedRoute allowedRoles={['Control Room Officer', 'Admin']}>
      <ControlRoomContent />
    </ProtectedRoute>
  );
}