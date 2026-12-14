'use client';

import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { Vehicle } from '../../lib/types';
import { Truck, Navigation, Play, AlertCircle, RefreshCw } from 'lucide-react';
import MapViewer from '../../components/MapViewer';

export default function TrackingPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [simulating, setSimulating] = useState<boolean>(false);

  const fetchVehicles = async () => {
    setRefreshing(true);
    try {
      const res = await api.get('/vehicles');
      setVehicles(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
    const interval = setInterval(fetchVehicles, 6000);
    return () => clearInterval(interval);
  }, []);

  const handleSimulatorStep = async () => {
    setSimulating(true);
    try {
      await api.post('/vehicles/simulator/step');
      await fetchVehicles();
    } catch (err) {
      console.error(err);
    } finally {
      setSimulating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center space-x-3 bg-transparent">
        <RefreshCw className="w-6 h-6 animate-spin text-emerald-400" />
        <span className="text-sm font-mono text-slate-300 font-bold">Loading GPS fleet registry...</span>
      </div>
    );
  }

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'EnRoute':
        return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
      case 'Delayed':
        return 'bg-rose-500/15 text-rose-400 border-rose-500/30 animate-pulse';
      case 'Maintenance':
        return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
      default:
        return 'bg-slate-500/15 text-slate-300 border-slate-500/30';
    }
  };

  return (
    <div className="space-y-6 pb-10 text-slate-100 font-sans">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-[#0B1728]/90 border border-white/10 shadow-2xl">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <Truck className="w-5 h-5 text-emerald-400" />
            <h1 className="text-xl font-extrabold text-white tracking-tight">GPS Vehicle Tracking</h1>
          </div>
          <p className="text-xs text-slate-400 font-medium">
            Real-time geospatial fleet vectors — positions, speeds, and status. Auto-updates every 6 seconds.
          </p>
        </div>
        
        <div className="flex items-center gap-3 self-start">
          <button
            onClick={handleSimulatorStep}
            disabled={simulating}
            className="flex items-center gap-2 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-md transition-all disabled:opacity-50 cursor-pointer"
          >
            <Play className={`w-3.5 h-3.5 ${simulating ? 'animate-spin' : ''}`} />
            <span>{simulating ? 'Advancing path...' : 'Step Telemetry'}</span>
          </button>
          
          <button
            onClick={fetchVehicles}
            disabled={refreshing}
            className="p-2.5 bg-[#0D1828] border border-white/10 hover:bg-[#12223a] rounded-xl text-slate-300 hover:text-emerald-400 transition-all shadow-md cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-emerald-400' : ''}`} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Fleet Table */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-[#0B1728]/90 border border-white/10 shadow-2xl h-fit">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Truck className="w-4 h-4 text-emerald-400" />
              Active Fleet Registry
            </h2>
            <span className="bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 px-3 py-1 rounded-full text-xs font-mono font-bold">{vehicles.length} Vehicles</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-200">
              <thead className="bg-[#07111F]/90 text-slate-400 font-mono text-[9px] uppercase border border-white/10">
                <tr>
                  <th className="p-3">Vehicle / ID</th>
                  <th className="p-3">Operator</th>
                  <th className="p-3">Coordinates (Lng, Lat)</th>
                  <th className="p-3">Telemetry</th>
                  <th className="p-3">Operations Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 border-x border-b border-white/10 bg-[#07111F]/50">
                {vehicles.map((veh) => (
                  <tr key={veh.id} className="hover:bg-white/5 transition-colors">
                    <td className="p-3 font-bold font-mono text-cyan-400">
                      {veh.license_plate}
                    </td>
                    <td className="p-3">
                      <div>
                        <p className="font-bold text-white">{veh.operator_name}</p>
                        <p className="text-[10px] text-slate-400 font-mono mt-0.5">{veh.phone_number}</p>
                      </div>
                    </td>
                    <td className="p-3 font-mono text-slate-300">
                      {veh.longitude && veh.latitude 
                        ? `${veh.longitude.toFixed(4)}, ${veh.latitude.toFixed(4)}`
                        : "No signal"
                      }
                    </td>
                    <td className="p-3 font-mono text-emerald-400 font-bold">
                      {veh.speed.toFixed(1)} km/h
                    </td>
                    <td className="p-3">
                      <span className={`inline-block border px-2.5 py-0.5 rounded text-[10px] font-mono uppercase font-bold shadow-sm ${getStatusStyle(veh.status)}`}>
                        {veh.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Live Tracking map */}
        <div className="p-5 rounded-2xl bg-[#0B1728]/90 border border-white/10 shadow-2xl flex flex-col gap-3">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2 px-1 pt-1">
            <Navigation className="w-4 h-4 text-emerald-400" />
            Spatial GPS Vectors
          </h3>
          <div className="map-container-wrapper flex-1" style={{ height: '450px', minHeight: '400px' }}>
            <MapViewer interactive={true} />
          </div>
        </div>

      </div>

    </div>
  );
}
