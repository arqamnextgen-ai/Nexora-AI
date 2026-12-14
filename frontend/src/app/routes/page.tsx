'use client';

import React, { useState } from 'react';
import { api } from '../../lib/api';
import { RoutePlanResponse } from '../../lib/types';
import MapViewer from '../../components/MapViewer';
import {
  Route,
  Clock,
  Navigation,
  ShieldCheck,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  ArrowRight,
  Zap,
} from 'lucide-react';

export default function RoutesPage() {
  const [origin, setOrigin] = useState<number>(1);
  const [destination, setDestination] = useState<number>(3);
  const [cargoType, setCargoType] = useState<string>('medicines');
  const [loading, setLoading] = useState<boolean>(false);
  const [plan, setPlan] = useState<RoutePlanResponse | null>(null);
  const [error, setError] = useState<string>('');
  const [selectedRoute, setSelectedRoute] = useState<'primary' | 'alternative'>('primary');

  const nodesList = [
    { id: 1, name: 'Guwahati Hub (Assam)' },
    { id: 2, name: 'Shillong Point (Meghalaya)' },
    { id: 3, name: 'Tawang Depot (Arunachal Pradesh)' },
    { id: 4, name: 'Itanagar Hub (Arunachal Pradesh)' },
    { id: 5, name: 'Imphal Hub (Manipur)' },
    { id: 6, name: 'Kohima Point (Nagaland)' },
    { id: 7, name: 'Aizawl Depot (Mizoram)' },
    { id: 8, name: 'Agartala Depot (Tripura)' },
    { id: 9, name: 'Gangtok Point (Sikkim)' },
    { id: 10, name: 'Silchar Junction (Assam)' },
    { id: 11, name: 'Tezpur Junction (Assam)' },
    { id: 12, name: 'Dibrugarh Hub (Assam)' },
  ];

  const handlePlanRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setPlan(null);

    if (origin === destination) {
      setError('Origin and destination cannot be the same.');
      setLoading(false);
      return;
    }

    try {
      const res = await api.post('/routes/plan', {
        origin_node_id: Number(origin),
        destination_node_id: Number(destination),
        cargo_type: cargoType,
      });
      setPlan(res.data);
      setSelectedRoute('primary');
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          'No accessible route found. Landslide blockages may have isolated this node.'
      );
    } finally {
      setLoading(false);
    }
  };

  const getRiskCategory = (risk: number) => {
    if (risk < 0.25) return { label: 'Low', badge: 'badge-success' };
    if (risk < 0.55) return { label: 'Medium', badge: 'badge-warning' };
    if (risk < 0.80) return { label: 'High', badge: 'badge-warning' };
    return { label: 'Critical', badge: 'badge-critical' };
  };

  const activePath = plan
    ? selectedRoute === 'primary'
      ? plan.primary_route.node_ids
      : plan.alternative_route?.node_ids || []
    : [];

  return (
    <div className="space-y-6 pb-10">

      {/* Header */}
      <div>
        <div className="flex items-center gap-2.5 mb-1">
          <Route className="w-5 h-5 text-emerald-600" />
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Route Intelligence Planner</h1>
        </div>
        <p className="text-xs text-slate-500">
          Computes safest NER corridors using live blockage data, rainfall levels, and ML risk scores.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Config Panel */}
        <div className="nexora-card p-6 h-fit space-y-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
            <Navigation className="w-4 h-4 text-emerald-600" />
            Path Configuration
          </h2>

          {error && (
            <div className="flex items-start gap-2 p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              {error}
            </div>
          )}

          <form onSubmit={handlePlanRoute} className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2 font-mono">
                Origin Hub
              </label>
              <select
                value={origin}
                onChange={(e) => setOrigin(Number(e.target.value))}
                className="nexora-input nexora-select text-xs bg-[#07111F] border-white/10 text-slate-200"
              >
                {nodesList.map((n) => (
                  <option key={n.id} value={n.id} className="bg-[#07111F] text-slate-200">{n.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-300 mb-2 font-mono">
                Destination Hub
              </label>
              <select
                value={destination}
                onChange={(e) => setDestination(Number(e.target.value))}
                className="nexora-input nexora-select text-xs bg-[#07111F] border-white/10 text-slate-200"
              >
                {nodesList.map((n) => (
                  <option key={n.id} value={n.id} className="bg-[#07111F] text-slate-200">{n.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-300 mb-2 font-mono">
                Cargo Classification
              </label>
              <select
                value={cargoType}
                onChange={(e) => setCargoType(e.target.value)}
                className="nexora-input nexora-select text-xs bg-[#07111F] border-white/10 text-slate-200"
              >
                <option value="medicines" className="bg-[#07111F] text-slate-200">Medicines & Critical Vaccines</option>
                <option value="food" className="bg-[#07111F] text-slate-200">Food & Essential Rations</option>
                <option value="agricultural produce" className="bg-[#07111F] text-slate-200">Agricultural Produce</option>
                <option value="construction materials" className="bg-[#07111F] text-slate-200">Construction Materials</option>
                <option value="other" className="bg-[#07111F] text-slate-200">Other Supplies</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-bold py-3 px-4 rounded-xl text-xs tracking-wider uppercase transition-all flex items-center justify-center gap-2 shadow-md disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Solving Route Weights...
                </>
              ) : (
                <>
                  <Zap className="w-3.5 h-3.5" />
                  Plan Safe Corridor
                </>
              )}
            </button>
          </form>
        </div>

        {/* Map + Results */}
        <div className="lg:col-span-2 space-y-5">
          {plan ? (
            <>
              {/* Route Tabs */}
              <div className="flex gap-2">
                <button
                  onClick={() => setSelectedRoute('primary')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                    selectedRoute === 'primary'
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-md'
                      : 'bg-[#0B1728] text-slate-300 border-white/10 hover:bg-[#12223a]'
                  }`}
                >
                  <Navigation className="w-3.5 h-3.5" />
                  Primary Route
                </button>
                {plan.alternative_route && (
                  <button
                    onClick={() => setSelectedRoute('alternative')}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                      selectedRoute === 'alternative'
                        ? 'bg-amber-500 text-white border-amber-400 shadow-md'
                        : 'bg-[#0B1728] text-slate-300 border-white/10 hover:bg-[#12223a]'
                    }`}
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    Alternate Route
                  </button>
                )}
              </div>

              {/* Route Metrics */}
              {(() => {
                const route = selectedRoute === 'primary' ? plan.primary_route : plan.alternative_route!;
                const risk = getRiskCategory(route.average_risk);
                return (
                  <div className="p-5 rounded-2xl bg-[#0B1728]/90 border border-white/10 shadow-2xl">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <p className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Total Distance</p>
                        <p className="text-2xl font-extrabold text-white font-mono">{route.total_distance_km}<span className="text-sm font-normal ml-1 text-slate-400">km</span></p>
                      </div>
                      <div>
                        <p className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Est. Duration
                        </p>
                        <p className="text-2xl font-extrabold text-white font-mono">
                          {Math.floor(route.estimated_time_mins / 60)}h{' '}
                          <span className="text-xl">{route.estimated_time_mins % 60}m</span>
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Added Delay</p>
                        <p className="text-2xl font-extrabold text-amber-400 font-mono">+{route.delay_mins}<span className="text-sm font-normal ml-1 text-slate-400">min</span></p>
                      </div>
                      <div>
                        <p className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Risk Profile</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`nexora-badge ${risk.badge}`}>{risk.label}</span>
                          <span className="text-xs text-slate-400 font-mono">{Math.round(route.average_risk * 100)}%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Map */}
              <div className="map-container-wrapper rounded-2xl overflow-hidden border border-white/10 shadow-2xl" style={{ height: '450px', minHeight: '400px' }}>
                <MapViewer highlightedPathNodeIds={activePath} interactive={true} />
              </div>

              {/* Recommendations */}
              <div className="p-5 rounded-2xl bg-[#0B1728]/90 border border-white/10 shadow-2xl">
                <div className="flex items-center gap-2 mb-4">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">Recommendation Rationale</h3>
                </div>
                <ul className="space-y-2.5">
                  {(selectedRoute === 'primary'
                    ? plan.primary_route.reasons
                    : plan.alternative_route!.reasons
                  ).map((reason, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-300 font-medium">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
                      {reason}
                    </li>
                  ))}
                </ul>
              </div>
            </>
          ) : (
            <div className="p-8 rounded-2xl bg-[#0B1728]/90 border border-white/10 shadow-2xl h-[450px] flex flex-col items-center justify-center text-slate-400 gap-4">
              <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center shadow-lg">
                <Navigation className="w-7 h-7 text-cyan-400 animate-pulse" />
              </div>
              <div className="text-center space-y-1">
                <p className="text-sm font-bold text-white">Configure & Compute Safe Route</p>
                <p className="text-xs text-slate-400 max-w-sm">Select origin, destination, and cargo type, then click Plan Safe Corridor.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
