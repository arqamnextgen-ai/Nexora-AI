'use client';

import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { Incident, Alert, ResponseTask } from '../../lib/types';
import MapViewer from '../../components/MapViewer';
import {
  ShieldAlert,
  ShieldCheck,
  MapPin,
  Truck,
  AlertTriangle,
  AlertOctagon,
  CheckCircle2,
  Clock,
  Activity,
  FileCheck,
  ChevronRight,
  RefreshCw,
  Circle,
  CheckCircle,
  X,
  Calendar,
  User,
  Hash,
} from 'lucide-react';

const STATUS_STEPS = [
  { key: 'REPORTED', label: 'Reported', shortLabel: 'Reported' },
  { key: 'VERIFICATION_PENDING', label: 'Verification Pending', shortLabel: 'Pending' },
  { key: 'VERIFIED', label: 'Verified', shortLabel: 'Verified' },
  { key: 'RESPONSE_ASSIGNED', label: 'Response Assigned', shortLabel: 'Assigned' },
  { key: 'IN_PROGRESS', label: 'In Progress', shortLabel: 'In Progress' },
  { key: 'PARTIALLY_RESTORED', label: 'Partially Restored', shortLabel: 'Partial' },
  { key: 'RESTORED', label: 'Restored', shortLabel: 'Restored' },
  { key: 'CLOSED', label: 'Closed', shortLabel: 'Closed' },
];

export default function EmergencyPage() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [actionMessage, setActionMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchEmergencyData = async () => {
    setRefreshing(true);
    try {
      const incRes = await api.get('/incidents');
      const alertRes = await api.get('/alerts');
      setIncidents(incRes.data);
      setAlerts(alertRes.data);
      if (incRes.data.length > 0 && !selectedIncident) {
        setSelectedIncident(incRes.data[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchEmergencyData();
    const interval = setInterval(fetchEmergencyData, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleUpdateStatus = async (incidentId: string, newStatus: string) => {
    try {
      setActionMessage({ text: `Transitioning status to ${newStatus}...`, type: 'success' });
      await api.put(`/incidents/${incidentId}/status`, {
        new_status: newStatus,
        notes: `Status updated to ${newStatus} by Control Room Officer.`,
      });
      setActionMessage({ text: `Status updated to ${newStatus} successfully.`, type: 'success' });
      await fetchEmergencyData();
      const updated = incidents.find((i) => i.id === incidentId);
      if (updated) setSelectedIncident({ ...updated, status: newStatus });
    } catch (err: any) {
      setActionMessage({ text: err.response?.data?.detail || 'Failed to update status.', type: 'error' });
    }
  };

  const handleApproveTask = async (taskId: string, approved: boolean) => {
    try {
      await api.put(`/incidents/tasks/${taskId}/approve`, {
        approved,
        notes: approved ? 'Approved by Control Room Officer.' : 'Rejected.',
      });
      setActionMessage({ text: approved ? 'Task approved and dispatched.' : 'Task rejected.', type: 'success' });
      await fetchEmergencyData();
      if (selectedIncident) {
        const incRes = await api.get('/incidents');
        const refreshed = incRes.data.find((i: any) => i.id === selectedIncident.id);
        if (refreshed) setSelectedIncident(refreshed);
      }
    } catch {
      setActionMessage({ text: 'Task approval failed.', type: 'error' });
    }
  };

  const getSeverityStyle = (severity: string) => {
    if (severity === 'Critical') return { badge: 'badge-critical', dot: 'bg-red-500' };
    if (severity === 'High') return { badge: 'badge-warning', dot: 'bg-orange-500' };
    if (severity === 'Medium') return { badge: 'badge-info', dot: 'bg-blue-500' };
    return { badge: 'badge-success', dot: 'bg-emerald-500' };
  };

  const getStatusIndex = (status: string) =>
    STATUS_STEPS.findIndex((s) => s.key === status);

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center gap-3">
        <RefreshCw className="w-5 h-5 animate-spin text-emerald-600" />
        <span className="text-sm text-slate-500">Loading incident registry...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10 text-slate-100 font-sans">

      {/* Header */}
      <div className="flex items-start justify-between p-5 rounded-2xl bg-[#0B1728]/90 border border-white/10 shadow-2xl">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <AlertOctagon className="w-5 h-5 text-red-400" />
            <h1 className="text-xl font-extrabold text-white tracking-tight">Incident Control Console</h1>
          </div>
          <p className="text-xs text-slate-400 font-medium">
            Multi-agent lifecycle: REPORTED → VERIFIED → RESPONSE ASSIGNED → RESTORED. AI recommends — human decides.
          </p>
        </div>
        <button
          onClick={fetchEmergencyData}
          disabled={refreshing}
          className="flex items-center gap-2 bg-[#0D1828] border border-white/10 hover:bg-[#12223a] text-slate-200 text-xs font-semibold px-4 py-2.5 rounded-xl shadow-md transition-all cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-emerald-400' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Action Toast */}
      {actionMessage && (
        <div className={`flex items-center justify-between p-3.5 rounded-xl border text-xs font-semibold ${
          actionMessage.type === 'success'
            ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
            : 'bg-red-500/15 border-red-500/30 text-red-300'
        }`}>
          <div className="flex items-center gap-2">
            {actionMessage.type === 'success'
              ? <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              : <AlertTriangle className="w-4 h-4 text-red-400" />
            }
            <span>{actionMessage.text}</span>
          </div>
          <button onClick={() => setActionMessage(null)} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Incident List */}
        <div className="p-0 rounded-2xl bg-[#0B1728]/90 border border-white/10 shadow-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <h2 className="text-sm font-bold text-white">Active Registry</h2>
            </div>
            <span className="text-[10px] bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 font-bold font-mono px-2.5 py-0.5 rounded-full">
              {incidents.length}
            </span>
          </div>

          <div className="overflow-y-auto max-h-[580px]">
            {incidents.length > 0 ? (
              incidents.map((inc) => {
                const isActive = selectedIncident?.id === inc.id;
                const sev = getSeverityStyle(inc.severity);
                return (
                  <button
                    key={inc.id}
                    onClick={() => setSelectedIncident(inc)}
                    className={`w-full text-left px-5 py-4 border-b border-white/5 transition-all cursor-pointer ${
                      isActive
                        ? 'bg-emerald-500/15 border-l-4 border-l-emerald-400'
                        : 'hover:bg-white/5 border-l-4 border-l-transparent'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${sev.dot}`} />
                        <span className="text-xs font-bold text-white capitalize truncate">
                          {inc.incident_type}
                        </span>
                      </div>
                      <span className={`nexora-badge flex-shrink-0 ${sev.badge}`}>{inc.severity}</span>
                    </div>
                    <p className="text-[11px] text-slate-300 line-clamp-2 leading-relaxed pl-4 font-medium">{inc.description}</p>
                    <div className="flex items-center justify-between mt-2 pl-4">
                      <span className="text-[9px] font-mono text-emerald-400 font-bold uppercase">{inc.status.replace(/_/g, ' ')}</span>
                      <span className="text-[9px] text-slate-400 font-mono">
                        {new Date(inc.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                <ShieldCheck className="w-10 h-10 text-emerald-400 mb-3" />
                <p className="text-xs font-mono">No active incidents.</p>
              </div>
            )}
          </div>
        </div>

        {/* Incident Detail Panel */}
        <div className="lg:col-span-2 space-y-5">
          {selectedIncident ? (
            <>
              {/* Incident Header Card */}
              <div className="p-5 rounded-2xl bg-[#0B1728]/90 border border-white/10 shadow-2xl">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="flex items-center gap-2.5 mb-1">
                      <h2 className="text-base font-extrabold text-white capitalize">{selectedIncident.incident_type} Incident</h2>
                      <span className={`nexora-badge ${getSeverityStyle(selectedIncident.severity).badge}`}>
                        {selectedIncident.severity}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed font-medium">{selectedIncident.description}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="bg-[#07111F] rounded-xl p-3 border border-white/10">
                    <p className="text-[9px] font-mono text-slate-400 uppercase font-bold mb-1">Incident ID</p>
                    <p className="text-xs font-bold text-cyan-400 font-mono">{selectedIncident.id.slice(0, 8)}...</p>
                  </div>
                  <div className="bg-[#07111F] rounded-xl p-3 border border-white/10">
                    <p className="text-[9px] font-mono text-slate-400 uppercase font-bold mb-1">Reported</p>
                    <p className="text-xs font-bold text-slate-200">
                      {new Date(selectedIncident.created_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <div className="bg-[#07111F] rounded-xl p-3 border border-white/10">
                    <p className="text-[9px] font-mono text-slate-400 uppercase font-bold mb-1">Location</p>
                    <p className="text-xs font-bold text-slate-200 font-mono">
                      {selectedIncident.latitude?.toFixed(3)}, {selectedIncident.longitude?.toFixed(3)}
                    </p>
                  </div>
                  <div className="bg-amber-500/10 rounded-xl p-3 border border-amber-500/20">
                    <p className="text-[9px] font-mono text-amber-400 uppercase font-bold mb-1">Est. Resolution</p>
                    <p className="text-xs font-bold text-amber-300">
                      {selectedIncident.est_resolution_min_hours || 4}–{selectedIncident.est_resolution_max_hours || 8} hrs
                    </p>
                  </div>
                </div>

                {/* Real GIS Incident Map Location */}
                <div className="mt-4 pt-3 border-t border-white/10">
                  <p className="text-[10px] font-mono text-slate-400 uppercase font-bold mb-2">Live Geographical Position:</p>
                  <div className="map-container-wrapper rounded-xl overflow-hidden border border-white/10" style={{ height: '300px' }}>
                    <MapViewer interactive={true} />
                  </div>
                </div>
              </div>

              {/* Timeline */}
              <div className="p-5 rounded-2xl bg-[#0B1728]/90 border border-white/10 shadow-2xl">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4">Incident Lifecycle</h3>
                <div className="overflow-x-auto no-scrollbar">
                  <div className="flex items-center gap-0 min-w-max">
                    {STATUS_STEPS.map((step, idx) => {
                      const currentIdx = getStatusIndex(selectedIncident.status);
                      const isDone = idx <= currentIdx;
                      const isCurrent = idx === currentIdx;
                      const isLast = idx === STATUS_STEPS.length - 1;
                      return (
                        <React.Fragment key={step.key}>
                          <div className="flex flex-col items-center gap-1.5">
                            <div className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition-all ${
                              isCurrent
                                ? 'bg-emerald-500 border-emerald-400 shadow-lg'
                                : isDone
                                ? 'bg-emerald-500/20 border-emerald-400'
                                : 'bg-[#07111F] border-white/10'
                            }`}>
                              {isDone
                                ? <CheckCircle className={`w-3.5 h-3.5 ${isCurrent ? 'text-white' : 'text-emerald-400'}`} />
                                : <Circle className="w-3 h-3 text-slate-500" />
                              }
                            </div>
                            <span className={`text-[9px] font-bold font-mono text-center whitespace-nowrap ${
                              isCurrent ? 'text-emerald-400' : isDone ? 'text-slate-300' : 'text-slate-500'
                            }`}>
                              {step.shortLabel}
                            </span>
                          </div>
                          {!isLast && (
                            <div className={`h-0.5 w-6 mt-[-10px] flex-shrink-0 ${idx < currentIdx ? 'bg-emerald-400' : 'bg-white/10'}`} />
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>

                {/* Status Transition Buttons */}
                <div className="mt-4 pt-4 border-t border-white/10">
                  <p className="text-[10px] font-mono text-slate-400 uppercase font-bold mb-2">Advance Lifecycle:</p>
                  <div className="flex flex-wrap gap-2">
                    {STATUS_STEPS.map((st) => (
                      <button
                        key={st.key}
                        onClick={() => handleUpdateStatus(selectedIncident.id, st.key)}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-bold font-mono transition-all cursor-pointer ${
                          selectedIncident.status === st.key
                            ? 'bg-emerald-600 text-white shadow-md'
                            : 'bg-[#07111F] text-slate-300 hover:bg-emerald-500/20 hover:text-emerald-300 border border-white/10'
                        }`}
                      >
                        {st.shortLabel}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Human-in-the-Loop Task Approval */}
              <div className="p-5 rounded-2xl bg-[#0B1728]/90 border border-white/10 shadow-2xl">
                <div className="flex items-center gap-2 mb-4">
                  <FileCheck className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">AI Response Tasks — Human Approval</h3>
                </div>

                <div className="space-y-3">
                  {selectedIncident.response_tasks && selectedIncident.response_tasks.length > 0 ? (
                    selectedIncident.response_tasks.map((task) => (
                      <div
                        key={task.id}
                        className={`p-4 rounded-xl border flex items-center justify-between gap-4 ${
                          task.status === 'Pending'
                            ? 'bg-amber-500/10 border-amber-500/30'
                            : task.status === 'Approved'
                            ? 'bg-emerald-500/10 border-emerald-500/30'
                            : 'bg-[#07111F] border-white/10'
                        }`}
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="text-xs font-bold text-white">{task.title}</p>
                            <span className="nexora-badge badge-info flex-shrink-0">{task.assigned_role}</span>
                          </div>
                          <p className="text-[11px] text-slate-300 leading-relaxed font-medium">{task.recommended_action}</p>
                        </div>
                        <div className="flex-shrink-0">
                          {task.status === 'Pending' ? (
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleApproveTask(task.id, true)}
                                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3 py-1.5 rounded-lg text-[10px] uppercase shadow-md transition-all cursor-pointer"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleApproveTask(task.id, false)}
                                className="bg-[#07111F] border border-white/10 hover:bg-red-500/20 hover:text-red-400 text-slate-300 font-bold px-3 py-1.5 rounded-lg text-[10px] uppercase transition-all cursor-pointer"
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className={`nexora-badge ${
                              task.status === 'Approved' ? 'badge-success' : 'badge-critical'
                            }`}>
                              {task.status}
                            </span>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="flex items-center gap-3 p-4 bg-[#07111F] border border-white/10 rounded-xl text-xs text-slate-300 font-mono">
                      <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                      Standard automated monitoring active. No pending approvals.
                    </div>
                  )}
                </div>
              </div>

              {/* Lifecycle Audit Log */}
              {selectedIncident.status_history && selectedIncident.status_history.length > 0 && (
                <div className="p-5 rounded-2xl bg-[#0B1728]/90 border border-white/10 shadow-2xl">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4">Lifecycle Audit Log</h3>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {selectedIncident.status_history.map((hist) => (
                      <div
                        key={hist.id}
                        className="flex items-center justify-between py-2 px-3 bg-[#07111F] border border-white/10 rounded-lg text-[11px]"
                      >
                        <span className="text-slate-300 font-mono">
                          → <span className="font-bold text-emerald-400">{hist.new_status.replace(/_/g, ' ')}</span>
                          <span className="text-slate-400"> by {hist.changed_by_name || 'System'}</span>
                        </span>
                        <span className="text-slate-400 font-mono text-[9px]">
                          {new Date(hist.changed_at).toLocaleTimeString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="p-8 rounded-2xl bg-[#0B1728]/90 border border-white/10 shadow-2xl h-full min-h-[400px] flex flex-col items-center justify-center text-slate-400">
              <AlertOctagon className="w-12 h-12 text-slate-600 mb-4" />
              <p className="text-sm font-bold text-white">Select an incident</p>
              <p className="text-xs text-slate-400 mt-1">Click any incident in the registry to manage its lifecycle.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
