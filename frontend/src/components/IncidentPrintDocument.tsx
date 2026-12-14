'use client';

import React from 'react';
import { Incident, OfflineIncidentReport } from '../lib/types';
import { NexoraIcon } from './NexoraLogo';

export interface IncidentReportPrintData {
  id?: string;
  incident_type?: string;
  category?: string;
  severity?: string;
  status?: string;
  description?: string;
  latitude?: number;
  longitude?: number;
  location_text?: string;
  district?: string;
  state?: string;
  reporter_id?: string;
  reporter_name?: string;
  reporter_role?: string;
  created_at?: string;
  timestamp?: string;
  resolved_at?: string;
  est_resolution_min_hours?: number;
  est_resolution_max_hours?: number;
  est_confidence?: string;
  actual_restoration_time?: string;
  next_update_due?: string;
  evidence_summary?: string;
  photo_url?: string;
  photo_base64?: string;
  photo_name?: string;
  status_history?: Array<{
    id?: string;
    changed_at?: string;
    previous_status?: string;
    new_status?: string;
    changed_by_name?: string;
    notes?: string;
  }>;
  response_tasks?: Array<{
    id?: string;
    title?: string;
    assigned_role?: string;
    status?: string;
    recommended_action?: string;
    created_at?: string;
  }>;
}

interface IncidentPrintDocumentProps {
  report: IncidentReportPrintData | null;
}

export default function IncidentPrintDocument({ report }: IncidentPrintDocumentProps) {
  if (!report) return null;

  const type = report.incident_type || report.category || 'General Disruption';
  const severity = report.severity || 'Medium';
  const status = report.status || 'REPORTED';
  const dateStr = report.created_at || report.timestamp || new Date().toISOString();
  const formattedDate = new Date(dateStr).toLocaleString('en-IN', {
    dateStyle: 'full',
    timeStyle: 'medium',
    timeZone: 'Asia/Kolkata',
  });
  const printDate = new Date().toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  });

  const reportId = report.id || `NX-REP-${Date.now().toString().slice(-6)}`;
  const photo = report.photo_base64 || report.photo_url;

  return (
    <div
      id="nexora-print-document"
      className="hidden print:block text-slate-900 bg-white p-8 max-w-4xl mx-auto font-sans leading-normal"
      style={{ color: '#0f172a', backgroundColor: '#ffffff' }}
    >
      {/* ==================== 1. OFFICIAL DOCUMENT HEADER ==================== */}
      <div className="border-b-2 border-slate-900 pb-4 mb-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-slate-900 text-white rounded-lg flex items-center justify-center font-black text-xl flex-shrink-0">
              N
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 uppercase leading-none">
                NEXORA
              </h1>
              <p className="text-[11px] font-mono font-bold text-slate-600 tracking-wider uppercase mt-1">
                NER LOGISTICS INTEL — SPATIAL COMMAND & DISASTER MANAGEMENT
              </p>
              <p className="text-[10px] text-slate-500">
                Government of India • North-Eastern Regional Emergency Grid (SIH26002)
              </p>
            </div>
          </div>

          <div className="text-right border-l-2 border-slate-300 pl-4">
            <div className="inline-block bg-slate-950 text-white text-[10px] font-mono font-bold px-2.5 py-1 rounded uppercase tracking-wider mb-1">
              OFFICIAL INCIDENT REPORT
            </div>
            <p className="text-xs font-mono font-bold text-slate-800">
              ID: <span className="text-slate-950">{reportId}</span>
            </p>
            <p className="text-[10px] text-slate-500 font-mono">
              Printed: {printDate} IST
            </p>
          </div>
        </div>
      </div>

      {/* ==================== 2. PRIMARY STATUS & SUMMARY BANNER ==================== */}
      <div className="grid grid-cols-4 gap-3 bg-slate-100 p-3 rounded-lg border border-slate-300 mb-6 text-xs">
        <div>
          <span className="block text-[10px] font-mono text-slate-500 uppercase font-bold">Incident Type</span>
          <span className="font-bold text-slate-900 capitalize text-sm">{type}</span>
        </div>
        <div>
          <span className="block text-[10px] font-mono text-slate-500 uppercase font-bold">Severity Level</span>
          <span className={`inline-block font-extrabold px-2 py-0.5 rounded text-[11px] uppercase mt-0.5 ${
            severity.toLowerCase() === 'critical' ? 'bg-red-200 text-red-900 border border-red-400' :
            severity.toLowerCase() === 'high' ? 'bg-amber-200 text-amber-900 border border-amber-400' :
            severity.toLowerCase() === 'medium' ? 'bg-blue-200 text-blue-900 border border-blue-400' :
            'bg-emerald-200 text-emerald-900 border border-emerald-400'
          }`}>
            {severity}
          </span>
        </div>
        <div>
          <span className="block text-[10px] font-mono text-slate-500 uppercase font-bold">Report Status</span>
          <span className="inline-block bg-slate-800 text-white font-mono font-bold px-2 py-0.5 rounded text-[11px] uppercase mt-0.5">
            {status}
          </span>
        </div>
        <div>
          <span className="block text-[10px] font-mono text-slate-500 uppercase font-bold">Submission Timestamp</span>
          <span className="font-semibold text-slate-800 text-[11px]">{formattedDate}</span>
        </div>
      </div>

      {/* ==================== 3. LOCATION INFORMATION ==================== */}
      <div className="mb-6 page-break-inside-avoid">
        <h2 className="text-xs font-bold font-mono tracking-wider uppercase text-slate-900 bg-slate-200 px-3 py-1.5 rounded-t border border-slate-300 border-b-0">
          1. Location Information
        </h2>
        <div className="border border-slate-300 p-4 rounded-b bg-white text-xs space-y-2">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="text-[10px] font-mono text-slate-500 uppercase block">GPS Latitude</span>
              <span className="font-mono font-bold text-slate-900 text-sm">
                {report.latitude !== undefined && report.latitude !== null && report.latitude !== '' ? `${Number(report.latitude).toFixed(5)}° N` : 'Not Specified'}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-mono text-slate-500 uppercase block">GPS Longitude</span>
              <span className="font-mono font-bold text-slate-900 text-sm">
                {report.longitude !== undefined && report.longitude !== null && report.longitude !== '' ? `${Number(report.longitude).toFixed(5)}° E` : 'Not Specified'}
              </span>
            </div>
          </div>

          {(report.location_text || report.district || report.state) && (
            <div className="pt-2 border-t border-slate-200">
              <span className="text-[10px] font-mono text-slate-500 uppercase block">Location Description / Corridor</span>
              <p className="font-semibold text-slate-800">
                {[report.location_text, report.district, report.state].filter(Boolean).join(', ')}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ==================== 4. INCIDENT DESCRIPTION ==================== */}
      <div className="mb-6 page-break-inside-avoid">
        <h2 className="text-xs font-bold font-mono tracking-wider uppercase text-slate-900 bg-slate-200 px-3 py-1.5 rounded-t border border-slate-300 border-b-0">
          2. Incident Description & Ground Observations
        </h2>
        <div className="border border-slate-300 p-4 rounded-b bg-white text-xs">
          <p className="text-slate-850 whitespace-pre-wrap leading-relaxed">
            {report.description || 'No additional narrative description provided in the report submission.'}
          </p>
        </div>
      </div>

      {/* ==================== 5. PHOTOGRAPH / EVIDENCE ==================== */}
      <div className="mb-6 page-break-inside-avoid">
        <h2 className="text-xs font-bold font-mono tracking-wider uppercase text-slate-900 bg-slate-200 px-3 py-1.5 rounded-t border border-slate-300 border-b-0">
          3. Incident Photograph / Evidence
        </h2>
        <div className="border border-slate-300 p-4 rounded-b bg-white text-xs">
          {photo ? (
            <div className="space-y-2">
              <div className="max-w-md mx-auto border border-slate-300 rounded p-1 bg-slate-50 flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo}
                  alt="Incident Evidence"
                  className="max-h-72 w-auto object-contain rounded"
                  style={{ maxHeight: '280px', width: 'auto', objectFit: 'contain' }}
                />
              </div>
              <p className="text-center text-[10px] font-mono text-slate-600">
                Photo 1: Ground Evidence Capture {report.photo_name ? `(${report.photo_name})` : ''}
              </p>
            </div>
          ) : (
            <div className="py-6 text-center text-slate-500 font-mono text-xs italic bg-slate-50 rounded border border-dashed border-slate-200">
              No photograph attached.
            </div>
          )}
        </div>
      </div>

      {/* ==================== 6. OPERATIONAL & RESOLUTION METRICS (If Available) ==================== */}
      {(report.est_resolution_min_hours !== undefined ||
        report.actual_restoration_time ||
        report.est_confidence ||
        report.next_update_due ||
        report.evidence_summary ||
        report.reporter_name ||
        report.reporter_id) && (
        <div className="mb-6 page-break-inside-avoid">
          <h2 className="text-xs font-bold font-mono tracking-wider uppercase text-slate-900 bg-slate-200 px-3 py-1.5 rounded-t border border-slate-300 border-b-0">
            4. Operational Intelligence & Resolution Estimates
          </h2>
          <div className="border border-slate-300 p-4 rounded-b bg-white text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {report.reporter_name && (
                <div>
                  <span className="text-[10px] font-mono text-slate-500 uppercase block">Reported By</span>
                  <span className="font-semibold text-slate-900">{report.reporter_name}</span>
                </div>
              )}
              {report.reporter_id && (
                <div>
                  <span className="text-[10px] font-mono text-slate-500 uppercase block">Reporter ID</span>
                  <span className="font-mono text-slate-900">{report.reporter_id}</span>
                </div>
              )}
              {report.est_resolution_min_hours !== undefined && (
                <div>
                  <span className="text-[10px] font-mono text-slate-500 uppercase block">Est. Resolution Window</span>
                  <span className="font-semibold text-slate-900">
                    {report.est_resolution_min_hours} - {report.est_resolution_max_hours || report.est_resolution_min_hours * 2} Hours
                  </span>
                </div>
              )}
              {report.est_confidence && (
                <div>
                  <span className="text-[10px] font-mono text-slate-500 uppercase block">AI Confidence Score</span>
                  <span className="font-mono font-bold text-slate-900">{report.est_confidence}</span>
                </div>
              )}
              {report.actual_restoration_time && (
                <div>
                  <span className="text-[10px] font-mono text-slate-500 uppercase block">Actual Restoration</span>
                  <span className="font-semibold text-slate-900">{report.actual_restoration_time}</span>
                </div>
              )}
              {report.next_update_due && (
                <div>
                  <span className="text-[10px] font-mono text-slate-500 uppercase block">Next Update Due</span>
                  <span className="font-mono text-slate-900">{report.next_update_due}</span>
                </div>
              )}
            </div>

            {report.evidence_summary && (
              <div className="mt-3 pt-3 border-t border-slate-200">
                <span className="text-[10px] font-mono text-slate-500 uppercase block">Evidence / Automated Summary</span>
                <p className="text-slate-800">{report.evidence_summary}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== 7. RESPONSE TASKS & STATUS HISTORY (If Available) ==================== */}
      {report.response_tasks && report.response_tasks.length > 0 && (
        <div className="mb-6 page-break-inside-avoid">
          <h2 className="text-xs font-bold font-mono tracking-wider uppercase text-slate-900 bg-slate-200 px-3 py-1.5 rounded-t border border-slate-300 border-b-0">
            5. Response Tasks & Dispatch Operations
          </h2>
          <table className="w-full border-collapse border border-slate-300 text-xs">
            <thead>
              <tr className="bg-slate-100 text-slate-700">
                <th className="border border-slate-300 p-2 text-left font-bold font-mono">Task</th>
                <th className="border border-slate-300 p-2 text-left font-bold font-mono">Assigned Role</th>
                <th className="border border-slate-300 p-2 text-left font-bold font-mono">Action</th>
                <th className="border border-slate-300 p-2 text-center font-bold font-mono">Status</th>
              </tr>
            </thead>
            <tbody>
              {report.response_tasks.map((t, idx) => (
                <tr key={t.id || idx} className="border-b border-slate-300">
                  <td className="border border-slate-300 p-2 font-semibold text-slate-900">{t.title}</td>
                  <td className="border border-slate-300 p-2 text-slate-700">{t.assigned_role}</td>
                  <td className="border border-slate-300 p-2 text-slate-600">{t.recommended_action}</td>
                  <td className="border border-slate-300 p-2 text-center font-mono font-bold">{t.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {report.status_history && report.status_history.length > 0 && (
        <div className="mb-6 page-break-inside-avoid">
          <h2 className="text-xs font-bold font-mono tracking-wider uppercase text-slate-900 bg-slate-200 px-3 py-1.5 rounded-t border border-slate-300 border-b-0">
            6. Status Audit Trail & Verification Log
          </h2>
          <table className="w-full border-collapse border border-slate-300 text-xs">
            <thead>
              <tr className="bg-slate-100 text-slate-700">
                <th className="border border-slate-300 p-2 text-left font-bold font-mono">Timestamp</th>
                <th className="border border-slate-300 p-2 text-left font-bold font-mono">Status Transition</th>
                <th className="border border-slate-300 p-2 text-left font-bold font-mono">Officer</th>
                <th className="border border-slate-300 p-2 text-left font-bold font-mono">Notes</th>
              </tr>
            </thead>
            <tbody>
              {report.status_history.map((h, idx) => (
                <tr key={h.id || idx} className="border-b border-slate-300">
                  <td className="border border-slate-300 p-2 font-mono text-[10px] text-slate-600">
                    {h.changed_at ? new Date(h.changed_at).toLocaleString('en-IN') : '—'}
                  </td>
                  <td className="border border-slate-300 p-2 font-semibold text-slate-900">
                    {h.previous_status ? `${h.previous_status} → ` : ''}{h.new_status}
                  </td>
                  <td className="border border-slate-300 p-2 text-slate-700">{h.changed_by_name || 'System Auto'}</td>
                  <td className="border border-slate-300 p-2 text-slate-600">{h.notes || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ==================== 8. SIGNATURE & VERIFICATION SECTION ==================== */}
      <div className="mt-8 pt-4 border-t-2 border-slate-400 page-break-inside-avoid">
        <h3 className="text-[11px] font-mono font-bold uppercase text-slate-700 mb-4 tracking-wider">
          Verification & Authorization Signatures
        </h3>
        <div className="grid grid-cols-3 gap-6 text-xs">
          <div className="border border-slate-300 p-3 rounded bg-slate-50 space-y-6">
            <div>
              <span className="block text-[10px] font-mono text-slate-500 uppercase font-bold">Reported By (Field / Citizen):</span>
              <p className="font-semibold text-slate-900 mt-1">{report.reporter_name || 'Ground Officer / Citizen'}</p>
            </div>
            <div>
              <span className="block text-[9px] font-mono text-slate-400 uppercase">Signature:</span>
              <div className="border-b border-dashed border-slate-400 mt-6" />
            </div>
            <div>
              <span className="block text-[9px] font-mono text-slate-400 uppercase">Date: ________________________</span>
            </div>
          </div>

          <div className="border border-slate-300 p-3 rounded bg-slate-50 space-y-6">
            <div>
              <span className="block text-[10px] font-mono text-slate-500 uppercase font-bold">Verified / Reviewed By:</span>
              <p className="font-semibold text-slate-900 mt-1">Control Room Officer</p>
            </div>
            <div>
              <span className="block text-[9px] font-mono text-slate-400 uppercase">Signature:</span>
              <div className="border-b border-dashed border-slate-400 mt-6" />
            </div>
            <div>
              <span className="block text-[9px] font-mono text-slate-400 uppercase">Date: ________________________</span>
            </div>
          </div>

          <div className="border border-slate-300 p-3 rounded bg-slate-50 flex flex-col justify-between">
            <div>
              <span className="block text-[10px] font-mono text-slate-500 uppercase font-bold">Official Seal & Status:</span>
              <p className="font-mono font-bold text-slate-900 mt-1">STATUS: {status}</p>
            </div>
            <div className="border-2 border-dashed border-slate-300 rounded p-4 text-center my-2">
              <span className="text-[10px] font-mono text-slate-400 uppercase">[ OFFICIAL SEAL ]</span>
            </div>
            <div>
              <span className="block text-[9px] font-mono text-slate-400 uppercase">Authorized Ref: {reportId}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ==================== 9. DOCUMENT FOOTER ==================== */}
      <div className="mt-8 pt-3 border-t border-slate-300 flex items-center justify-between text-[9px] font-mono text-slate-500">
        <span>NEXORA PLATFORM • OFFICIAL DISASTER MANAGEMENT RECORD (SIH26002)</span>
        <span>CONFIDENTIAL • GENERATED FROM REGIONAL COMMAND GRID</span>
      </div>
    </div>
  );
}
