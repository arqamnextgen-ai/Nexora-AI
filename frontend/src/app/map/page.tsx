'use client';

import React from 'react';
import MapViewer from '../../components/MapViewer';
import { Map, Layers, Navigation, Truck, AlertTriangle, Info } from 'lucide-react';

const layerLegend = [
  { color: 'bg-red-500', label: 'Active Incidents' },
  { color: 'bg-orange-400', label: 'Blocked Roads' },
  { color: 'bg-emerald-500', label: 'Open Routes' },
  { color: 'bg-blue-500', label: 'Vehicles' },
  { color: 'bg-purple-400', label: 'Hubs & Nodes' },
  { color: 'bg-amber-400', label: 'Affected Areas' },
];

export default function GISMapPage() {
  return (
    <div className="space-y-5 pb-6">

      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <Map className="w-5 h-5 text-emerald-600" />
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">GIS Command Map</h1>
          </div>
          <p className="text-xs text-slate-500">
            Live geographic overlays — highway hubs, active incidents, road blockages, alternate routes, and vehicle positions.
          </p>
        </div>

        {/* Live indicator */}
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold font-mono px-3 py-2 rounded-lg uppercase tracking-widest self-start">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Live PostGIS Data
        </div>
      </div>

      {/* Map Legend Strip */}
      <div className="nexora-card p-3.5 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 font-mono uppercase">
          <Layers className="w-3.5 h-3.5" />
          Map Layers:
        </div>
        {layerLegend.map(({ color, label }) => (
          <div key={label} className="flex items-center gap-1.5 text-[11px] text-slate-600 font-medium">
            <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${color}`} />
            {label}
          </div>
        ))}
      </div>

      {/* Map Container */}
      <div className="map-container-wrapper" style={{ height: '620px' }}>
        <MapViewer interactive={true} />
      </div>

      {/* Info Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="nexora-card p-4 flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-4 h-4 text-red-500" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-800">Incident Markers</p>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
              Red markers represent active geo-hazard incidents. Click any marker for details.
            </p>
          </div>
        </div>
        <div className="nexora-card p-4 flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0">
            <Truck className="w-4 h-4 text-blue-500" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-800">Vehicle Positions</p>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
              Blue markers show live vehicle positions with status, speed, and ETA information.
            </p>
          </div>
        </div>
        <div className="nexora-card p-4 flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center flex-shrink-0">
            <Navigation className="w-4 h-4 text-emerald-600" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-800">Route Visualization</p>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
              Use the Route Intelligence page to compute and visualize primary & alternate corridors.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
