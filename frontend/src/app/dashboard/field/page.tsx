'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { api } from '../../../lib/api';
import { queueOfflineReport, getOfflineReports } from '../../../lib/offlineStore';
import { useOfflineSync } from '../../../hooks/useOfflineSync';
import ProtectedRoute from '../../../components/ProtectedRoute';
import { useAuth } from '../../../hooks/useAuth';
import MapViewer from '../../../components/MapViewer';
import {
  FileText, MapPin, Camera, AlertTriangle, Wifi, WifiOff, CheckCircle2,
  Database, RefreshCw, CloudUpload, Clock, X, ClipboardList, ShieldAlert, Map,
  Send, Layers, Radio, Compass, Printer
} from 'lucide-react';
import IncidentPrintDocument from '../../../components/IncidentPrintDocument';

const INCIDENT_TYPES = [
  'landslide', 'flood', 'road blockage', 'bridge damage', 'accident', 'heavy rainfall', 'other'
];

function FieldContent() {
  const { user } = useAuth();
  const { isOnline, queueCount, refreshQueueCount } = useOfflineSync();

  // Stats
  const [fieldStats, setFieldStats] = useState<any>(null);
  const [myIncidents, setMyIncidents] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);

  // Report form
  const [incidentType, setIncidentType] = useState('landslide');
  const [severity, setSeverity] = useState('Medium');
  const [description, setDescription] = useState('');
  const [longitude, setLongitude] = useState(91.8000);
  const [latitude, setLatitude] = useState(25.8000);
  const [photoBase64, setPhotoBase64] = useState('');
  const [photoName, setPhotoName] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [statsRes, incRes, alertRes] = await Promise.all([
        api.get('/dashboard/field-stats'),
        api.get('/incidents/'),
        api.get('/alerts/'),
      ]);
      setFieldStats(statsRes.data);
      setMyIncidents(incRes.data.slice(0, 6));
      setAlerts(alertRes.data.filter((a: any) => a.is_active).slice(0, 4));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    refreshQueueCount();
  }, [fetchData, refreshQueueCount]);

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

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoName(file.name);
    const r = new FileReader();
    r.onloadend = () => setPhotoBase64(r.result as string);
    r.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitMsg(null);
    const payload = {
      incident_type: incidentType,
      severity,
      description,
      longitude: +longitude,
      latitude: +latitude,
      timestamp: new Date().toISOString()
    };

    if (!isOnline) {
      try {
        await queueOfflineReport({ ...payload, photo_base64: photoBase64 || undefined });
        await refreshQueueCount();
        setSubmitMsg({ text: 'Report saved offline in IndexedDB. Will auto-sync when network returns.', type: 'success' });
        setDescription('');
        setPhotoBase64('');
        setPhotoName('');
      } catch {
        setSubmitMsg({ text: 'Failed to save offline.', type: 'error' });
      }
    } else {
      try {
        await api.post('/incidents/', payload);
        setSubmitMsg({ text: 'Incident dispatched to Control Room & PostGIS layers.', type: 'success' });
        setDescription('');
        setPhotoBase64('');
        setPhotoName('');
        fetchData();
      } catch (err: any) {
        setSubmitMsg({ text: err.response?.data?.detail || 'Submission failed.', type: 'error' });
      }
    }
    setSubmitting(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-80 space-x-3 text-cyan-600 font-mono text-xs">
        <RefreshCw className="w-6 h-6 animate-spin" />
        <span>Loading Field Assessment Operations...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 text-slate-100 font-sans">

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-[#0B1728]/90 border border-white/10 shadow-2xl">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
              <ClipboardList className="w-4 h-4 text-cyan-400" />
            </div>
            <h1 className="text-xl font-black text-white tracking-tight">Field Officer Ground Assessment</h1>
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border ${
              isOnline ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400' : 'bg-amber-500/15 border-amber-500/30 text-amber-400'
            }`}>
              {isOnline ? '● CONNECTED' : '● OFFLINE SYNC ENGINE'}
            </span>
          </div>
          <p className="text-xs text-slate-400 font-medium">
            Officer {user?.full_name} · Offline-first damage assessment and GPS incident reporting.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#07111F] border border-white/10 text-xs font-mono">
            {isOnline ? <Wifi className="w-4 h-4 text-emerald-400" /> : <WifiOff className="w-4 h-4 text-amber-400" />}
            <span className="text-slate-200 font-bold">{queueCount} Queued</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Submit Form + Map + Ground Incidents */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Left Column: Offline-First Ground Report Form (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-5 rounded-2xl bg-[#0B1728]/90 border border-white/10 shadow-xl space-y-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-bold text-white uppercase font-mono tracking-wider">
                Log Ground Incident
              </h3>
              <span className="text-[10px] font-mono text-emerald-400 font-bold">Works 100% Offline</span>
            </div>

            {submitMsg && (
              <div className={`p-3.5 rounded-xl text-xs mb-4 border ${
                submitMsg.type === 'success' ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' : 'bg-red-500/15 border-red-500/30 text-red-300'
              }`}>
                {submitMsg.text}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-mono font-bold text-slate-300 uppercase">Incident Type</label>
                  <select
                    value={incidentType}
                    onChange={(e) => setIncidentType(e.target.value)}
                    className="nexora-input nexora-select h-10 text-xs bg-[#07111F] border-white/10 text-slate-200"
                  >
                    {INCIDENT_TYPES.map(t => (
                      <option key={t} value={t} className="bg-[#07111F] text-slate-200">
                        {t.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-mono font-bold text-slate-300 uppercase">Severity</label>
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value)}
                    className="nexora-input nexora-select h-10 text-xs bg-[#07111F] border-white/10 text-slate-200"
                  >
                    <option value="Critical" className="bg-[#07111F] text-red-400">Critical (Blocked)</option>
                    <option value="High" className="bg-[#07111F] text-amber-400">High (Hazard)</option>
                    <option value="Medium" className="bg-[#07111F] text-blue-400">Medium (Slow)</option>
                    <option value="Low" className="bg-[#07111F] text-emerald-400">Low (Caution)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] font-mono font-bold text-slate-300 uppercase">GPS Coordinates</label>
                  <button
                    type="button"
                    onClick={handleGPS}
                    disabled={gpsLoading}
                    className="text-[11px] font-mono text-cyan-400 bg-[#07111F] border border-white/10 hover:border-cyan-500/40 font-bold flex items-center gap-1.5 cursor-pointer px-3 py-1.5 rounded-lg transition-all"
                  >
                    <Compass className={`w-3.5 h-3.5 text-cyan-400 ${gpsLoading ? 'animate-spin' : ''}`} />
                    <span>{gpsLoading ? 'Acquiring...' : 'Auto-Fill GPS'}</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    step="0.0001"
                    value={longitude}
                    onChange={(e) => setLongitude(+e.target.value)}
                    placeholder="Longitude"
                    className="nexora-input h-10 font-mono text-xs bg-[#07111F] border-white/10 text-slate-200"
                  />
                  <input
                    type="number"
                    step="0.0001"
                    value={latitude}
                    onChange={(e) => setLatitude(+e.target.value)}
                    placeholder="Latitude"
                    className="nexora-input h-10 font-mono text-xs bg-[#07111F] border-white/10 text-slate-200"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-mono font-bold text-slate-300 uppercase">Description & Debris Assessment</label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe slope collapse, water depth on road, stranded vehicles, clearing ETA..."
                  className="nexora-input text-xs resize-none bg-[#07111F] border-white/10 text-slate-200"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-mono font-bold text-slate-300 uppercase">Photo Evidence (Optional)</label>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 px-3 py-2 bg-[#07111F] border border-white/10 hover:border-cyan-500/40 rounded-xl text-xs font-mono text-slate-300 cursor-pointer transition-all">
                    <Camera className="w-4 h-4 text-cyan-400" />
                    <span>{photoName ? photoName.slice(0, 18) + '...' : 'Attach Image'}</span>
                    <input type="file" accept="image/*" onChange={handlePhoto} className="hidden" />
                  </label>
                  {photoName && (
                    <button
                      type="button"
                      onClick={() => { setPhotoName(''); setPhotoBase64(''); }}
                      className="text-slate-400 hover:text-red-400"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="pt-2 flex items-center gap-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 h-12 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-bold rounded-xl text-sm uppercase tracking-wider transition-all shadow-md cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? 'Transmitting...' : 'Submit Ground Report'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 h-12 bg-[#07111F] hover:bg-[#0D1828] border border-white/10 text-slate-200 font-bold rounded-xl text-xs uppercase tracking-wider transition-all shadow-sm cursor-pointer flex items-center justify-center gap-1.5"
                  title="Print Official Ground Report"
                >
                  <Printer className="w-4 h-4 text-slate-400" />
                  <span>Print</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Column: GIS Map & Verified Incidents (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-[#0B1728]/90 border border-white/10 rounded-2xl overflow-hidden shadow-xl">
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Map className="w-4 h-4 text-cyan-400" />
                <h3 className="text-xs font-bold text-white uppercase font-mono tracking-wider">
                  Field Area Topography
                </h3>
              </div>
              <span className="text-[10px] font-mono text-slate-400">PostGIS Geometry Layer</span>
            </div>
            <MapViewer height={400} interactive={true} defaultView="standard" />
          </div>
        </div>

      </div>

      {/* Official Incident Print Document Layer */}
      <IncidentPrintDocument
        report={{
          incident_type: incidentType,
          severity,
          description,
          longitude: +longitude,
          latitude: +latitude,
          photo_base64: photoBase64,
          photo_name: photoName,
          reporter_name: user?.full_name,
          reporter_role: 'Field Officer',
          status: isOnline ? 'VERIFIED' : 'LOGGED (OFFLINE FIELD RECORD)',
          timestamp: new Date().toISOString(),
        }}
      />
    </div>
  );
}

export default function FieldPage() {
  return (
    <ProtectedRoute allowedRoles={['Field Officer', 'Admin', 'Control Room Officer']}>
      <FieldContent />
    </ProtectedRoute>
  );
}
