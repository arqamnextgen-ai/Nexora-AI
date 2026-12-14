'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { api } from '../../../lib/api';
import ProtectedRoute from '../../../components/ProtectedRoute';
import { useAuth } from '../../../hooks/useAuth';
import MapViewer from '../../../components/MapViewer';
import {
  FileText, MapPin, AlertTriangle, CheckCircle2, Clock, RefreshCw, X, Send, Tag, Map,
  Plus, Shield, Compass, ChevronRight, MessageSquare, Printer
} from 'lucide-react';
import IncidentPrintDocument from '../../../components/IncidentPrintDocument';

const CATEGORIES = [
  'Road Blockage',
  'Supply Delivery Issue',
  'Transport Disruption',
  'Damaged Road',
  'Flood-Related Disruption',
  'Landslide-Related Disruption',
  'Essential Supply Shortage',
  'Bridge Damage',
  'Other Logistics Issue',
];

const STATUS_COLOR: Record<string, string> = {
  SUBMITTED: 'bg-slate-800 text-slate-300 border-slate-700',
  UNDER_REVIEW: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
  VERIFIED: 'bg-teal-500/10 text-teal-400 border-teal-500/30',
  RESPONSE_ASSIGNED: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
  IN_PROGRESS: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
  RESOLVED: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
  CLOSED: 'bg-slate-800 text-slate-400 border-slate-700',
};

function UserDashboardContent() {
  const { user } = useAuth();
  const [myReports, setMyReports] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Form state
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [locationText, setLocationText] = useState('');
  const [longitude, setLongitude] = useState<number | ''>('');
  const [latitude, setLatitude] = useState<number | ''>('');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState<{ text: string; ref?: string; type: 'success' | 'error' } | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [printReport, setPrintReport] = useState<any>(null);

  const fetchData = useCallback(async () => {
    try {
      const [reportsRes, alertsRes] = await Promise.all([
        api.get('/citizen-reports/my'),
        api.get('/alerts/'),
      ]);
      setMyReports(reportsRes.data);
      setAlerts(alertsRes.data.filter((a: any) => a.is_active).slice(0, 5));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleGPS = () => {
    if (!navigator.geolocation) return;
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        setLatitude(+pos.coords.latitude.toFixed(5));
        setLongitude(+pos.coords.longitude.toFixed(5));
        setGpsLoading(false);
      },
      () => setGpsLoading(false)
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitMsg(null);
    try {
      const res = await api.post('/citizen-reports/', {
        category,
        description,
        location_text: locationText || undefined,
        longitude: longitude || undefined,
        latitude: latitude || undefined,
      });
      setSubmitMsg({
        text: 'Your road disruption report has been registered into the regional command grid.',
        ref: res.data.complaint_ref,
        type: 'success'
      });
      setDescription('');
      setLocationText('');
      setLongitude('');
      setLatitude('');
      setFormOpen(false);
      fetchData();
    } catch (err: any) {
      setSubmitMsg({ text: err.response?.data?.detail || 'Submission failed.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-80 space-x-3 text-cyan-400 font-mono text-xs">
        <RefreshCw className="w-6 h-6 animate-spin" />
        <span>Loading Citizen Operations Portal...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 text-slate-100 font-sans max-w-5xl mx-auto">

      {/* Header Welcome Card */}
      <div className="p-6 rounded-2xl bg-[#0D1828] border border-white/10 shadow-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xl">👋</span>
            <h1 className="text-xl font-black text-white tracking-tight">
              Welcome, {user?.full_name}
            </h1>
          </div>
          <p className="text-xs text-slate-400">
            Citizen & Community Logistics Portal · Report road blockages, landslide damage, and supply disruptions.
          </p>
        </div>

        <button
          onClick={() => { setFormOpen(true); setSubmitMsg(null); }}
          className="flex items-center gap-2 bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-500 hover:to-cyan-500 text-white font-bold px-5 py-3 rounded-xl text-sm uppercase tracking-wider transition-all shadow-md cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Report Road Hazard</span>
        </button>
      </div>

      {/* Success Alert */}
      {submitMsg && (
        <div className={`p-4 rounded-xl text-xs border animate-fade-in-up ${
          submitMsg.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-red-500/10 border-red-500/30 text-red-300'
        }`}>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span className="font-bold">{submitMsg.text}</span>
          </div>
          {submitMsg.ref && (
            <p className="text-[11px] font-mono mt-1 text-cyan-300">
              Reference Tracking Number: <strong>{submitMsg.ref}</strong>
            </p>
          )}
        </div>
      )}

      {/* Report Form Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="nexora-card bg-[#0D1828] border border-cyan-500/30 w-full max-w-lg p-6 rounded-2xl shadow-2xl relative animate-fade-in-up">
            <button
              onClick={() => setFormOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-2 rounded-xl bg-[#07111F] border border-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
                <Tag className="w-5 h-5 text-cyan-400" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Report Road Disruption</h3>
                <p className="text-xs text-slate-400">Directly routed to State Control Room & SDRF Response teams.</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <label className="block text-[11px] font-mono font-bold text-slate-300 uppercase">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="nexora-input nexora-select h-10 text-xs"
                >
                  {CATEGORIES.map((c) => <option key={c} value={c} className="bg-[#07111F] text-slate-200">{c}</option>)}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-mono font-bold text-slate-300 uppercase">Location Landmark / Corridor</label>
                <input
                  type="text"
                  required
                  value={locationText}
                  onChange={(e) => setLocationText(e.target.value)}
                  placeholder="e.g. Near Tawang Alpine Corridor Km 42"
                  className="nexora-input h-10 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-mono font-bold text-slate-300 uppercase">Detailed Description</label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe obstruction: boulder size, flood water depth, stranded medicine delivery..."
                  className="nexora-input text-xs resize-none"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] font-mono font-bold text-slate-300 uppercase">GPS Location (Optional)</label>
                  <button
                    type="button"
                    onClick={handleGPS}
                    disabled={gpsLoading}
                    className="text-[10px] font-mono text-cyan-400 hover:text-cyan-300 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Compass className={`w-3 h-3 ${gpsLoading ? 'animate-spin' : ''}`} />
                    <span>{gpsLoading ? 'Acquiring...' : 'Auto-Fill GPS'}</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    step="0.0001"
                    value={longitude}
                    onChange={(e) => setLongitude(e.target.value === '' ? '' : +e.target.value)}
                    placeholder="Longitude"
                    className="nexora-input h-10 font-mono text-xs"
                  />
                  <input
                    type="number"
                    step="0.0001"
                    value={latitude}
                    onChange={(e) => setLatitude(e.target.value === '' ? '' : +e.target.value)}
                    placeholder="Latitude"
                    className="nexora-input h-10 font-mono text-xs"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-11 bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-500 hover:to-cyan-500 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all shadow-md cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Submitting Report...' : 'Submit to Command Center'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reports History List */}
      <div className="nexora-card p-5 border border-white/10 bg-[#0D1828]">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xs font-bold text-white uppercase font-mono tracking-wider">
            My Submitted Reports ({myReports.length})
          </h3>
          <span className="text-[10px] font-mono text-slate-400">Live Status Tracking</span>
        </div>

        {myReports.length === 0 ? (
          <div className="text-center py-10 text-slate-500 text-xs font-mono">
            No reports filed yet. Click "Report Road Hazard" to log an incident.
          </div>
        ) : (
          <div className="space-y-3">
            {myReports.map((r) => (
              <div key={r.id} className="p-4 rounded-xl bg-[#07111F] border border-white/5 space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-mono font-bold text-cyan-400">{r.complaint_ref}</span>
                    <h4 className="text-sm font-bold text-white mt-0.5">{r.category}</h4>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border ${
                    STATUS_COLOR[r.status] || 'bg-slate-800 text-slate-300'
                  }`}>
                    {r.status}
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{r.description}</p>
                <div className="pt-2 border-t border-white/5 flex items-center justify-between text-[10px] font-mono text-slate-500">
                  <span>LOCATION: <strong className="text-slate-300">{r.location_text || 'GPS Coordinates Recorded'}</strong></span>
                  <div className="flex items-center gap-3">
                    <span>{new Date(r.created_at).toLocaleDateString('en-IN')}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setPrintReport({
                          id: r.complaint_ref || r.id,
                          category: r.category,
                          description: r.description,
                          location_text: r.location_text,
                          latitude: r.latitude,
                          longitude: r.longitude,
                          status: r.status,
                          created_at: r.created_at,
                          reporter_name: user?.full_name,
                        });
                        setTimeout(() => window.print(), 50);
                      }}
                      className="p-1 text-slate-400 hover:text-cyan-400 hover:bg-white/10 rounded transition-colors cursor-pointer flex items-center gap-1"
                      title="Print Citizen Incident Report"
                    >
                      <Printer className="w-3 h-3" />
                      <span>Print</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Official Incident Print Document Layer */}
      <IncidentPrintDocument report={printReport} />
    </div>
  );
}

export default function UserDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={['User', 'Admin', 'Control Room Officer']}>
      <UserDashboardContent />
    </ProtectedRoute>
  );
}