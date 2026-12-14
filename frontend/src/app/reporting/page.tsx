'use client';

import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { queueOfflineReport, getOfflineReports, clearOfflineReports } from '../../lib/offlineStore';
import { useOfflineSync } from '../../hooks/useOfflineSync';
import {
  FileText,
  MapPin,
  Camera,
  AlertTriangle,
  Wifi,
  WifiOff,
  CheckCircle2,
  Database,
  Download,
  RefreshCw,
  Printer,
  X,
  Upload,
  CloudUpload,
  Clock,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import IncidentPrintDocument from '../../components/IncidentPrintDocument';

export default function ReportingPage() {
  const { isOnline, queueCount, refreshQueueCount } = useOfflineSync();

  const [incidentType, setIncidentType] = useState<string>('landslide');
  const [severity, setSeverity] = useState<string>('Medium');
  const [description, setDescription] = useState<string>('');
  const [longitude, setLongitude] = useState<number>(91.8000);
  const [latitude, setLatitude] = useState<number>(25.8000);
  const [photoBase64, setPhotoBase64] = useState<string>('');
  const [photoName, setPhotoName] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'info' | 'error' } | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [gpsLoading, setGpsLoading] = useState<boolean>(false);

  useEffect(() => {
    refreshQueueCount();
  }, [refreshQueueCount]);

  const handleCaptureCoords = () => {
    if (!navigator.geolocation) {
      setStatusMessage({ text: 'Geolocation is not supported by this device.', type: 'error' });
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(5)));
        setLongitude(Number(pos.coords.longitude.toFixed(5)));
        setStatusMessage({ text: '✓ GPS coordinates captured from device.', type: 'info' });
        setGpsLoading(false);
      },
      (err) => {
        console.warn('Geolocation error:', err);
        setStatusMessage({ text: 'GPS access failed. Using default coordinates.', type: 'error' });
        setGpsLoading(false);
      }
    );
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoName(file.name);
    const reader = new FileReader();
    reader.onloadend = () => setPhotoBase64(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMessage(null);

    const reportData = {
      incident_type: incidentType,
      severity,
      description,
      longitude: Number(longitude),
      latitude: Number(latitude),
      timestamp: new Date().toISOString(),
    };

    if (!isOnline) {
      try {
        await queueOfflineReport({ ...reportData, photo_base64: photoBase64 || undefined });
        await refreshQueueCount();
        setStatusMessage({
          text: 'Report saved locally in IndexedDB. It will sync automatically when connectivity is restored.',
          type: 'success',
        });
        setDescription('');
        setPhotoBase64('');
        setPhotoName('');
      } catch (err) {
        setStatusMessage({ text: 'Failed to save offline report.', type: 'error' });
      } finally {
        setLoading(false);
      }
    } else {
      try {
        await api.post('/incidents', reportData);
        setStatusMessage({ text: 'Incident report submitted to central command successfully.', type: 'success' });
        setDescription('');
        setPhotoBase64('');
        setPhotoName('');
      } catch (err: any) {
        setStatusMessage({
          text: err.response?.data?.detail || 'Failed to submit incident report.',
          type: 'error',
        });
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div className="space-y-6 pb-10 max-w-4xl mx-auto text-slate-100 font-sans">

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-[#0B1728]/90 border border-white/10 shadow-2xl">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <FileText className="w-5 h-5 text-emerald-400" />
            <h1 className="text-xl font-extrabold text-white tracking-tight">Field Incident Logger</h1>
          </div>
          <p className="text-xs text-slate-400 font-medium">
            Submit road blockages, landslide coordinates, and weather updates directly to the control room.
          </p>
        </div>

        {/* Connection Status */}
        <div className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-xs font-bold self-start transition-all ${
          isOnline
            ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
            : 'bg-amber-500/15 border-amber-500/30 text-amber-400 animate-pulse'
        }`}>
          <div className="relative">
            {isOnline
              ? <Wifi className="w-4 h-4 text-emerald-400" />
              : <WifiOff className="w-4 h-4 text-amber-400" />
            }
            <span className={`absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full ${
              isOnline ? 'bg-emerald-400' : 'bg-amber-400'
            }`} />
          </div>
          <div>
            <span className="font-mono uppercase tracking-wider">
              {isOnline ? 'ONLINE — Direct Upload' : 'OFFLINE — Queue Mode'}
            </span>
            {queueCount > 0 && (
              <span className="ml-2 bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded font-bold text-[9px]">
                {queueCount} QUEUED
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Status Message */}
      {statusMessage && (
        <div className={`flex items-start justify-between gap-3 p-4 rounded-xl border text-sm font-medium ${
          statusMessage.type === 'success'
            ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
            : statusMessage.type === 'info'
            ? 'bg-cyan-500/15 border-cyan-500/30 text-cyan-300'
            : 'bg-red-500/15 border-red-500/30 text-red-300'
        }`}>
          <div className="flex items-start gap-2">
            {statusMessage.type === 'success' && <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-400" />}
            {statusMessage.type === 'info' && <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-cyan-400" />}
            {statusMessage.type === 'error' && <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-400" />}
            <span>{statusMessage.text}</span>
          </div>
          <button onClick={() => setStatusMessage(null)} className="flex-shrink-0 text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4 opacity-60 hover:opacity-100" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        {/* Main Form */}
        <div className="md:col-span-2 p-6 rounded-2xl bg-[#0B1728]/90 border border-white/10 shadow-2xl">
          <h2 className="text-sm font-bold text-white mb-5 flex items-center gap-2">
            <FileText className="w-4 h-4 text-emerald-400" />
            Incident Report Form
          </h2>

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Type & Severity */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-300 mb-2 font-mono">
                  Incident Category
                </label>
                <select
                  value={incidentType}
                  onChange={(e) => setIncidentType(e.target.value)}
                  className="nexora-input nexora-select text-xs bg-[#07111F] border-white/10 text-slate-200"
                >
                  <option value="landslide" className="bg-[#07111F] text-slate-200">Landslide / Rockfall</option>
                  <option value="flood" className="bg-[#07111F] text-slate-200">Flash Flooding / Waterlog</option>
                  <option value="road blockage" className="bg-[#07111F] text-slate-200">Road Blockage (Structural)</option>
                  <option value="bridge damage" className="bg-[#07111F] text-slate-200">Bridge Damage / Collapse</option>
                  <option value="accident" className="bg-[#07111F] text-slate-200">Traffic Accident</option>
                  <option value="heavy rainfall" className="bg-[#07111F] text-slate-200">Severe Monsoonal Rainfall</option>
                  <option value="other" className="bg-[#07111F] text-slate-200">Other Hazard</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-300 mb-2 font-mono">
                  Severity Level
                </label>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value)}
                  className="nexora-input nexora-select text-xs bg-[#07111F] border-white/10 text-slate-200"
                >
                  <option value="Low" className="bg-[#07111F] text-emerald-400">Low — Minor Delay</option>
                  <option value="Medium" className="bg-[#07111F] text-blue-400">Medium — Caution Advised</option>
                  <option value="High" className="bg-[#07111F] text-amber-400">High — Single Lane Blocked</option>
                  <option value="Critical" className="bg-[#07111F] text-red-400">Critical — Complete Closure</option>
                </select>
              </div>
            </div>

            {/* GPS Coordinates */}
            <div className="bg-[#07111F] border border-white/10 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300 font-mono">
                    GPS Location
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCaptureCoords}
                  disabled={gpsLoading}
                  className="flex items-center gap-1.5 bg-[#0D1828] hover:bg-[#12223a] border border-white/10 px-3 py-1.5 rounded-lg text-[10px] text-cyan-400 font-bold transition-all cursor-pointer"
                >
                  {gpsLoading ? (
                    <RefreshCw className="w-3 h-3 animate-spin" />
                  ) : (
                    <MapPin className="w-3 h-3" />
                  )}
                  <span>{gpsLoading ? 'Locating...' : 'Fetch Device GPS'}</span>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[9px] font-bold text-slate-400 uppercase font-mono mb-1">Longitude</label>
                  <input
                    type="number"
                    step="0.00001"
                    required
                    value={longitude}
                    onChange={(e) => setLongitude(Number(e.target.value))}
                    className="nexora-input text-xs font-mono bg-[#0D1828] border-white/10 text-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-slate-400 uppercase font-mono mb-1">Latitude</label>
                  <input
                    type="number"
                    step="0.00001"
                    required
                    value={latitude}
                    onChange={(e) => setLatitude(Number(e.target.value))}
                    className="nexora-input text-xs font-mono bg-[#0D1828] border-white/10 text-slate-200"
                  />
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-300 mb-2 font-mono">
                Incident Description
              </label>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the incident location, blocked highways, severity indicators, and any observations..."
                className="nexora-input text-xs resize-none bg-[#07111F] border-white/10 text-slate-200"
              />
            </div>

            {/* Photo Upload */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-300 mb-2 font-mono">
                Attach Photograph
              </label>
              <label className="flex items-center gap-3 bg-[#07111F] hover:bg-[#0D1828] border border-dashed border-white/20 hover:border-emerald-400 px-4 py-3.5 rounded-xl text-xs cursor-pointer transition-all group">
                <Camera className="w-4 h-4 text-slate-400 group-hover:text-emerald-400 transition-colors flex-shrink-0" />
                <div>
                  <span className="font-semibold text-slate-200 group-hover:text-emerald-300">
                    {photoName ? photoName : 'Upload incident photograph'}
                  </span>
                  {!photoName && <span className="block text-[10px] text-slate-400 mt-0.5">PNG, JPG, WEBP up to 10MB</span>}
                </div>
                {photoName && <CheckCircle className="w-4 h-4 text-emerald-400 ml-auto flex-shrink-0" />}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className={`w-full flex items-center justify-center gap-2.5 font-bold py-3.5 px-4 rounded-xl text-sm tracking-wide uppercase transition-all shadow-md cursor-pointer ${
                isOnline
                  ? 'bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white'
                  : 'bg-amber-500 hover:bg-amber-600 text-white'
              } disabled:opacity-60`}
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : isOnline ? (
                <>
                  <CloudUpload className="w-4 h-4" />
                  <span>Submit to Control Room</span>
                </>
              ) : (
                <>
                  <Database className="w-4 h-4" />
                  <span>Save to Offline Queue</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Panel */}
        <div className="space-y-5">

          {/* Offline Queue Status */}
          <div className="p-5 rounded-2xl bg-[#0B1728]/90 border border-white/10 shadow-2xl">
            <div className="flex items-center gap-2 mb-4">
              <Database className="w-4 h-4 text-emerald-400" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Offline Queue</h3>
            </div>

            <div className="space-y-3">
              <p className="text-[11px] text-slate-400 leading-relaxed font-medium">
                NEXORA implements local IndexedDB storage. When network fails in mountain corridors,
                reports are saved locally and sync automatically on reconnect.
              </p>

              <div className={`flex items-center justify-between p-3 rounded-xl border ${
                queueCount > 0 ? 'bg-amber-500/10 border-amber-500/30' : 'bg-[#07111F] border-white/10'
              }`}>
                <div className="flex items-center gap-2">
                  <Clock className={`w-3.5 h-3.5 ${queueCount > 0 ? 'text-amber-400' : 'text-slate-400'}`} />
                  <span className="text-xs text-slate-300 font-mono">Queued Reports</span>
                </div>
                <span className={`text-sm font-extrabold font-mono px-2 py-0.5 rounded ${
                  queueCount > 0 ? 'text-amber-300 bg-amber-500/20' : 'text-slate-400 bg-white/5'
                }`}>
                  {queueCount}
                </span>
              </div>

              {/* Sync status indicator */}
              <div className={`flex items-center gap-2 text-[10px] font-mono font-bold uppercase ${
                isOnline ? 'text-emerald-400' : 'text-amber-400'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
                <span>{isOnline ? 'SYNCED ✓' : 'OFFLINE — REPORTS SAVED LOCALLY'}</span>
              </div>
            </div>

            {queueCount > 0 && (
              <button
                onClick={async () => {
                  await clearOfflineReports();
                  await refreshQueueCount();
                  setStatusMessage({ text: 'Offline queue cleared.', type: 'info' });
                }}
                className="w-full mt-4 bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-300 font-bold py-2 rounded-xl text-[10px] uppercase font-mono tracking-widest transition-all cursor-pointer"
              >
                Clear Queue Cache
              </button>
            )}
          </div>

          {/* Export Actions */}
          <div className="p-5 rounded-2xl bg-[#0B1728]/90 border border-white/10 shadow-2xl">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4">Export Actions</h3>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="w-full flex items-center gap-2.5 bg-[#07111F] hover:bg-[#0D1828] border border-white/10 text-slate-200 py-2.5 px-3 rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-sm"
              >
                <Printer className="w-3.5 h-3.5 text-cyan-400" />
                <span>Print Report</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const dataStr =
                    'data:text/json;charset=utf-8,' +
                    encodeURIComponent(
                      JSON.stringify(
                        {
                          incident_type: incidentType,
                          severity,
                          description,
                          coordinates: [longitude, latitude],
                          timestamp: new Date().toISOString(),
                        },
                        null,
                        2
                      )
                    );
                  const a = document.createElement('a');
                  a.href = dataStr;
                  a.download = `NEXORA_Report_${Date.now()}.json`;
                  document.body.appendChild(a);
                  a.click();
                  a.remove();
                }}
                className="w-full flex items-center gap-2.5 bg-[#07111F] hover:bg-[#0D1828] border border-white/10 text-slate-200 py-2.5 px-3 rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-sm"
              >
                <Download className="w-3.5 h-3.5 text-blue-400" />
                <span>Export JSON</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
                  window.open(`${apiBase}/api/incidents/export/csv`, '_blank');
                }}
                className="w-full flex items-center gap-2.5 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 py-2.5 px-3 rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-sm"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span>Download Full Registry (CSV)</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Official Incident Print Document Layer (Rendered only on print) */}
      <IncidentPrintDocument
        report={{
          incident_type: incidentType,
          severity,
          description,
          longitude: Number(longitude),
          latitude: Number(latitude),
          photo_base64: photoBase64,
          photo_name: photoName,
          timestamp: new Date().toISOString(),
          status: isOnline ? 'SUBMITTED / VERIFIED' : 'QUEUED (OFFLINE RECORD)',
        }}
      />
    </div>
  );
}
