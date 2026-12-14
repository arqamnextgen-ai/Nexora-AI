'use client';

import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { Shipment, Vehicle } from '../../lib/types';
import { Package, Plus, Truck, ArrowRight, ShieldAlert, CheckCircle, Hourglass, RefreshCw } from 'lucide-react';

export default function ShipmentsPage() {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [formOpen, setFormOpen] = useState<boolean>(false);
  
  // Form states
  const [cargoType, setCargoType] = useState<string>('medicines');
  const [quantity, setQuantity] = useState<number>(500);
  const [origin, setOrigin] = useState<number>(1); // Guwahati Hub
  const [destination, setDestination] = useState<number>(2); // Shillong Point
  const [vehicleId, setVehicleId] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [formSuccess, setFormSuccess] = useState<string>('');

  const nodesList = [
    { id: 1, name: "Guwahati Hub (Assam)" },
    { id: 2, name: "Shillong Point (Meghalaya)" },
    { id: 3, name: "Tawang Depot (Arunachal Pradesh)" },
    { id: 4, name: "Itanagar Hub (Arunachal Pradesh)" },
    { id: 5, name: "Imphal Hub (Manipur)" },
    { id: 6, name: "Kohima Point (Nagaland)" },
    { id: 7, name: "Aizawl Depot (Mizoram)" },
    { id: 8, name: "Agartala Depot (Tripura)" },
    { id: 9, name: "Gangtok Point (Sikkim)" },
    { id: 10, name: "Silchar Junction (Assam)" },
    { id: 11, name: "Tezpur Junction (Assam)" },
    { id: 12, name: "Dibrugarh Hub (Assam)" },
  ];

  const fetchShipmentDetails = async () => {
    setRefreshing(true);
    try {
      const shipRes = await api.get('/shipments/');
      const vehRes = await api.get('/vehicles/');
      setShipments(shipRes.data);
      // Filter idle vehicles so operators can assign them
      setVehicles(vehRes.data.filter((v: Vehicle) => v.status === 'Idle' || (v.status as string) === 'Approved'));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchShipmentDetails();
    const interval = setInterval(fetchShipmentDetails, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleRegisterShipment = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (origin === destination) {
      setFormError("Origin and destination cannot be the same hub.");
      return;
    }

    try {
      await api.post('/shipments', {
        cargo_type: cargoType,
        quantity_kg: Number(quantity),
        origin_node_id: Number(origin),
        destination_node_id: Number(destination),
        vehicle_id: vehicleId || null
      });

      setFormSuccess("Essential supply shipment registered successfully!");
      setFormOpen(false);
      
      // Reset form fields
      setQuantity(500);
      setVehicleId('');
      
      // Refresh registry
      fetchShipmentDetails();
    } catch (err: any) {
      console.error(err);
      setFormError(err.response?.data?.detail || "Failed to register shipment. Land closures might prevent routing.");
    }
  };

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center space-x-3 bg-transparent">
        <RefreshCw className="w-6 h-6 animate-spin text-emerald-400" />
        <span className="text-sm font-mono text-slate-300 font-bold">Loading essential shipment registries...</span>
      </div>
    );
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'In Transit':
        return <span className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded text-[10px] font-mono uppercase font-bold shadow-sm">In Transit</span>;
      case 'Delayed':
        return <span className="bg-rose-500/15 text-rose-400 border border-rose-500/30 px-2 py-0.5 rounded text-[10px] font-mono uppercase font-bold animate-pulse shadow-sm">Delayed</span>;
      case 'Delivered':
        return <span className="bg-sky-500/15 text-sky-400 border border-sky-500/30 px-2 py-0.5 rounded text-[10px] font-mono uppercase font-bold shadow-sm">Delivered</span>;
      default:
        return <span className="bg-slate-500/15 text-slate-300 border border-slate-500/30 px-2 py-0.5 rounded text-[10px] font-mono uppercase font-bold shadow-sm">Pending Dispatch</span>;
    }
  };

  const getCargoColor = (cargo: string) => {
    const map: any = {
      'medicines': 'text-rose-400 font-extrabold',
      'food': 'text-amber-400 font-extrabold',
      'agricultural produce': 'text-emerald-400 font-bold',
      'construction materials': 'text-sky-400 font-bold'
    };
    return map[cargo] || 'text-slate-200';
  };

  return (
    <div className="space-y-6 pb-10 text-slate-100 font-sans">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-[#0B1728]/90 border border-white/10 shadow-2xl">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <Package className="w-5 h-5 text-emerald-400" />
            <h1 className="text-xl font-extrabold text-white tracking-tight">Essential Supplies Manager</h1>
          </div>
          <p className="text-xs text-slate-400 font-medium">
            Provision emergency stockpiles, dispatch convoys, and monitor deliveries across hazard corridors.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start">
          <button
            onClick={() => setFormOpen(!formOpen)}
            className="flex items-center gap-2 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-md transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Dispatch Shipment</span>
          </button>
          
          <button
            onClick={fetchShipmentDetails}
            disabled={refreshing}
            className="p-2.5 bg-[#0D1828] border border-white/10 hover:bg-[#12223a] rounded-xl text-slate-300 hover:text-emerald-400 transition-all shadow-md cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-emerald-400' : ''}`} />
          </button>
        </div>
      </div>

      {formSuccess && (
        <div className="flex items-center gap-2 p-4 bg-emerald-500/15 border border-emerald-500/30 rounded-xl text-emerald-300 text-xs font-semibold">
          <CheckCircle className="w-4 h-4 flex-shrink-0" />
          {formSuccess}
        </div>
      )}

      {/* Shipment dispatch Form overlay/collapse */}
      {formOpen && (
        <div className="p-6 rounded-2xl bg-[#0B1728]/95 border border-white/10 shadow-2xl relative">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-t-2xl" />
          <h3 className="text-sm font-bold text-white mb-5 flex items-center gap-2 mt-1">
            <Package className="w-4 h-4 text-emerald-400" />
            <span>Plan New Shipment Dispatch</span>
          </h3>

          {formError && (
            <div className="mb-4 p-3.5 bg-rose-500/15 border border-rose-500/30 rounded-lg text-rose-300 text-xs font-semibold shadow-sm">
              {formError}
            </div>
          )}

          <form onSubmit={handleRegisterShipment} className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-slate-300 text-[10px] font-bold uppercase tracking-wider mb-2 font-mono">Cargo Type</label>
              <select
                value={cargoType}
                onChange={(e) => setCargoType(e.target.value)}
                className="w-full bg-[#07111F] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 shadow-sm"
              >
                <option value="medicines">Medicines & Vaccines</option>
                <option value="food">Rations & Food Stockpiles</option>
                <option value="agricultural produce">Agricultural Grains</option>
                <option value="construction materials">Construction / Bridge Materials</option>
                <option value="other">Other Materials</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 text-[10px] font-bold uppercase tracking-wider mb-2 font-mono">Quantity (Kilograms)</label>
              <input
                type="number"
                min="50"
                max="50000"
                required
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="w-full bg-[#07111F] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 shadow-sm"
              />
            </div>

            <div>
              <label className="block text-slate-300 text-[10px] font-bold uppercase tracking-wider mb-2 font-mono">Assign Fleet Vehicle</label>
              <select
                value={vehicleId}
                onChange={(e) => setVehicleId(e.target.value)}
                className="w-full bg-[#07111F] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 shadow-sm"
              >
                <option value="">Hold Dispatch (Pending)</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>{v.license_plate} [{v.operator_name}]</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-300 text-[10px] font-bold uppercase tracking-wider mb-2 font-mono">Source Hub</label>
              <select
                value={origin}
                onChange={(e) => setOrigin(Number(e.target.value))}
                className="w-full bg-[#07111F] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 shadow-sm"
              >
                {nodesList.map(n => (
                  <option key={n.id} value={n.id}>{n.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-300 text-[10px] font-bold uppercase tracking-wider mb-2 font-mono">Destination Hub</label>
              <select
                value={destination}
                onChange={(e) => setDestination(Number(e.target.value))}
                className="w-full bg-[#07111F] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 shadow-sm"
              >
                {nodesList.map(n => (
                  <option key={n.id} value={n.id}>{n.name}</option>
                ))}
              </select>
            </div>

            <div className="flex items-end space-x-3">
              <button
                type="submit"
                className="flex-1 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-bold py-2.5 px-4 rounded-xl text-xs tracking-wider uppercase transition-all shadow-md cursor-pointer"
              >
                Register & Solver Path
              </button>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="bg-[#07111F] hover:bg-[#0D1828] border border-white/10 text-slate-300 font-bold py-2.5 px-4 rounded-xl text-xs uppercase transition-all shadow-sm cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Shipment registry Table */}
      <div className="p-6 rounded-2xl bg-[#0B1728]/90 border border-white/10 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Package className="w-4 h-4 text-emerald-400" />
            Active Material Shipments
          </h2>
          <span className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-3 py-1 rounded-full text-xs font-mono font-bold">{shipments.length} Active</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-200">
            <thead className="bg-[#07111F]/90 text-slate-400 font-mono text-[9px] uppercase border border-white/10">
              <tr>
                <th className="p-3">Shipment Cargo / Size</th>
                <th className="p-3">Corridor Origin & Destination</th>
                <th className="p-3">Travel Delays</th>
                <th className="p-3">Predictive Hazard Risk</th>
                <th className="p-3">Operations Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 border-x border-b border-white/10 bg-[#07111F]/50">
              {shipments.map((ship) => {
                const nodeO = nodesList.find(n => n.id === ship.origin_node_id)?.name.split(" ")[0];
                const nodeD = nodesList.find(n => n.id === ship.destination_node_id)?.name.split(" ")[0];
                return (
                  <tr key={ship.id} className="hover:bg-white/5 transition-colors">
                    <td className="p-3">
                      <div>
                        <p className={`font-semibold uppercase text-xs tracking-wider ${getCargoColor(ship.cargo_type)}`}>
                          {ship.cargo_type}
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono mt-0.5 font-medium">Qty: {ship.quantity_kg} KG</p>
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center space-x-2 text-slate-200 font-semibold">
                        <span>{nodeO}</span>
                        <ArrowRight className="w-3 h-3 text-cyan-400" />
                        <span>{nodeD}</span>
                      </div>
                    </td>
                    <td className="p-3 font-mono">
                      {ship.delay_minutes > 0 ? (
                        <span className="text-rose-400 font-bold">+{ship.delay_minutes} mins delay</span>
                      ) : (
                        <span className="text-emerald-400 font-bold">On Schedule</span>
                      )}
                    </td>
                    <td className="p-3 font-mono">
                      <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold shadow-sm ${
                        ship.risk_score > 0.60 
                          ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30' 
                          : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                      }`}>
                        {Math.round(ship.risk_score * 100)}% Risk
                      </span>
                    </td>
                    <td className="p-3">
                      {getStatusBadge(ship.status)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
