'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { api } from '../../../lib/api';
import ProtectedRoute from '../../../components/ProtectedRoute';
import { useAuth } from '../../../hooks/useAuth';
import MapViewer from '../../../components/MapViewer';
import {
  Package, Truck, AlertTriangle, Navigation, RefreshCw, ArrowRight, Clock,
  Plus, X, CheckCircle, AlertOctagon, CheckCircle2, Phone, User, Map,
  Shield, Compass, Play, Pause, RotateCcw, Zap, Radio, ChevronRight,
  Activity, MapPin, Gauge, Eye, EyeOff, Layers, Search, Check, FileText
} from 'lucide-react';

const CARGO_PRIORITY: Record<string, { label: string; rank: number; color: string; badge: string }> = {
  'medicines':             { label: 'PRIORITY 1 — CRITICAL', rank: 1, color: 'bg-red-50 border-red-200 text-red-700', badge: 'CRITICAL' },
  'food':                  { label: 'PRIORITY 2 — ESSENTIAL', rank: 2, color: 'bg-amber-50 border-amber-200 text-amber-700', badge: 'ESSENTIAL' },
  'agricultural produce':  { label: 'PRIORITY 3 — IMPORTANT', rank: 3, color: 'bg-blue-50 border-blue-200 text-blue-700', badge: 'IMPORTANT' },
  'construction materials':{ label: 'PRIORITY 4 — STANDARD', rank: 4, color: 'bg-slate-100 border-slate-200 text-slate-700', badge: 'STANDARD' },
  'other':                 { label: 'PRIORITY 5 — ROUTINE', rank: 5, color: 'bg-slate-100 border-slate-200 text-slate-700', badge: 'ROUTINE' },
};

const NODES_LIST = [
  { id: 1, name: 'Guwahati Hub (Assam)', lng: 91.7362, lat: 26.1445 },
  { id: 2, name: 'Shillong Point (Meghalaya)', lng: 91.8833, lat: 25.5788 },
  { id: 3, name: 'Tawang Depot (Arunachal Pradesh)', lng: 91.8594, lat: 27.5856 },
  { id: 4, name: 'Itanagar Hub (Arunachal Pradesh)', lng: 93.6053, lat: 27.0844 },
  { id: 5, name: 'Imphal Hub (Manipur)', lng: 93.9368, lat: 24.8170 },
  { id: 6, name: 'Kohima Point (Nagaland)', lng: 94.1086, lat: 25.6751 },
  { id: 7, name: 'Aizawl Depot (Mizoram)', lng: 92.7176, lat: 23.7271 },
  { id: 8, name: 'Agartala Depot (Tripura)', lng: 91.2868, lat: 23.8315 },
  { id: 9, name: 'Gangtok Point (Sikkim)', lng: 88.6138, lat: 27.3314 },
  { id: 10, name: 'Silchar Junction (Assam)', lng: 92.7789, lat: 24.8333 },
  { id: 11, name: 'Tezpur Junction (Assam)', lng: 92.7926, lat: 26.6528 },
  { id: 12, name: 'Dibrugarh Hub (Assam)', lng: 94.9120, lat: 27.4728 },
];

const NODE_NAMES: Record<number, string> = {
  1:'Guwahati',2:'Shillong',3:'Tawang',4:'Itanagar',5:'Imphal',
  6:'Kohima',7:'Aizawl',8:'Agartala',9:'Gangtok',10:'Silchar',11:'Tezpur',12:'Dibrugarh'
};

const VEHICLE_TYPES = [
  'Heavy Truck (10T)',
  'Medium Carrier (5T)',
  'Light 4x4 Utility (2T)',
  'Emergency Medical Van',
  'Fuel Tanker',
  'Refrigerated Cargo Carrier'
];

const INCIDENT_TYPES = [
  { value: 'Landslide', label: '🪨 Landslide / Rockfall', defaultSeverity: 'Critical' },
  { value: 'Flood', label: '🌊 Flood / Waterlogging', defaultSeverity: 'High' },
  { value: 'Road Blocked', label: '🚧 Road Blocked / Obstruction', defaultSeverity: 'Critical' },
  { value: 'Accident', label: '🚗 Vehicle Accident', defaultSeverity: 'High' },
  { value: 'Road Damage', label: '🛣️ Road / Bridge Damage', defaultSeverity: 'Medium' },
  { value: 'Severe Weather', label: '🌧️ Severe Storm / Fog', defaultSeverity: 'Medium' },
  { value: 'Network Issue', label: '📡 Cellular Dead Zone', defaultSeverity: 'Low' },
  { value: 'Other', label: '⚠️ Other Hazard', defaultSeverity: 'Medium' },
];

// Corridor Real-Time Traffic & Condition Matrix (Waze-style Road Intelligence)
const CORRIDOR_INTELLIGENCE = [
  {
    id: 'NH-27',
    name: 'NH-27 Guwahati — Tezpur Expressway',
    status: 'Safe',
    statusText: '🟢 Open / Clear',
    traffic: 'Light',
    avgSpeed: '58 km/h',
    riskScore: 0.05,
    lastUpdate: '2 mins ago',
    details: 'Paved multi-lane arterial highway with clear visibility.'
  },
  {
    id: 'NH-15',
    name: 'NH-15 North Bank Corridor',
    status: 'Caution',
    statusText: '🟡 Caution / Reduced Speed',
    traffic: 'Moderate',
    avgSpeed: '38 km/h',
    riskScore: 0.28,
    lastUpdate: '5 mins ago',
    details: 'Intermittent rainfall near Dhekiajuli. Surface wet, drive with caution.'
  },
  {
    id: 'NH-13',
    name: 'NH-13 Sela Pass Alpine Corridor',
    status: 'Blocked',
    statusText: '🔴 Blocked / Active Hazard',
    traffic: 'Halted',
    avgSpeed: '0 km/h',
    riskScore: 0.88,
    lastUpdate: 'Just now',
    details: 'Rockfall reported at Km 42 near Bomdila Pass. Heavy machinery deployed.'
  },
  {
    id: 'NH-29',
    name: 'NH-29 Dimapur — Kohima Pass',
    status: 'Safe',
    statusText: '🟢 Open / Clear',
    traffic: 'Moderate',
    avgSpeed: '45 km/h',
    riskScore: 0.12,
    lastUpdate: '8 mins ago',
    details: 'Four-lane highway open for heavy multi-axle freight transport.'
  },
  {
    id: 'NH-37',
    name: 'NH-37 Barak Valley Lowland Corridor',
    status: 'Caution',
    statusText: '🟡 Waterlogging Warning',
    traffic: 'Heavy',
    avgSpeed: '25 km/h',
    riskScore: 0.42,
    lastUpdate: '12 mins ago',
    details: 'Monsoon drainage overflow on low culverts. High clearance vehicles only.'
  },
];

function LogisticsContent() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'tracking' | 'vehicles' | 'routes' | 'history'>('tracking');
  const [stats, setStats] = useState<any>(null);
  const [shipments, setShipments] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [tripHistory, setTripHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Selected Vehicle for Live Tracking
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [activeTrip, setActiveTrip] = useState<any>(null);

  // Live Simulation / Demo Mode State
  const [isDemoMode, setIsDemoMode] = useState(true);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simProgress, setSimProgress] = useState(0);
  const [simSpeed, setSimSpeed] = useState(42);
  const [simCurrentCoord, setSimCurrentCoord] = useState<[number, number]>([91.7362, 26.1445]);
  const [simAlertTriggered, setSimAlertTriggered] = useState(false);
  const [simRerouted, setSimRerouted] = useState(false);
  const simIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Modals State
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [startTripModalOpen, setStartTripModalOpen] = useState(false);
  const [reportIncidentModalOpen, setReportIncidentModalOpen] = useState(false);
  const [rerouteModalOpen, setRerouteModalOpen] = useState(false);

  // Vehicle Registration Form State
  const [licensePlate, setLicensePlate] = useState('');
  const [vehicleType, setVehicleType] = useState(VEHICLE_TYPES[0]);
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [cargoName, setCargoName] = useState('');
  const [cargoCategory, setCargoCategory] = useState('medicines');
  const [originNodeId, setOriginNodeId] = useState(1);
  const [destNodeId, setDestNodeId] = useState(3);
  const [quantityKg, setQuantityKg] = useState(500);
  const [registering, setRegistering] = useState(false);
  const [formMsg, setFormMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Incident Report Form State
  const [incidentType, setIncidentType] = useState(INCIDENT_TYPES[0].value);
  const [incidentSeverity, setIncidentSeverity] = useState('Critical');
  const [incidentDesc, setIncidentDesc] = useState('');
  const [incidentLocationText, setIncidentLocationText] = useState('');
  const [incidentLng, setIncidentLng] = useState(92.4200);
  const [incidentLat, setIncidentLat] = useState(27.2600);
  const [reportingIncident, setReportingIncident] = useState(false);
  const [incidentSuccessMsg, setIncidentSuccessMsg] = useState<string | null>(null);

  // Start Trip Form State
  const [tripDestId, setTripDestId] = useState(3);
  const [tripCargoType, setTripCargoType] = useState('medicines');
  const [tripCargoName, setTripCargoName] = useState('Emergency Medicines & Oxygen Cylinders');
  const [startingTrip, setStartingTrip] = useState(false);

  // Fetch all live data
  const fetchAll = useCallback(async () => {
    setRefreshing(true);
    try {
      const [statsRes, shipRes, vehRes, histRes] = await Promise.all([
        api.get('/dashboard/logistics-stats'),
        api.get('/shipments'),
        api.get('/vehicles/'),
        api.get('/vehicles/trips/history').catch(() => ({ data: [] })),
      ]);
      setStats(statsRes.data);
      const sorted = [...shipRes.data].sort((a, b) =>
        (CARGO_PRIORITY[a.cargo_type]?.rank ?? 99) - (CARGO_PRIORITY[b.cargo_type]?.rank ?? 99)
      );
      setShipments(sorted);
      setVehicles(vehRes.data);
      setTripHistory(histRes.data || []);

      if (vehRes.data.length > 0 && !selectedVehicleId) {
        setSelectedVehicleId(String(vehRes.data[0].id));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedVehicleId]);

  useEffect(() => {
    fetchAll();
    const interval = setInterval(fetchAll, 10000);
    return () => clearInterval(interval);
  }, [fetchAll]);

  // Fetch active trip for selected vehicle
  const fetchActiveTrip = useCallback(async (vehId: string) => {
    if (!vehId) return;
    try {
      const res = await api.get(`/vehicles/${vehId}/active-trip`);
      if (res.data.active) {
        setActiveTrip(res.data.trip);
        if (res.data.trip.has_active_hazard && !simRerouted) {
          setSimAlertTriggered(true);
        }
      } else {
        setActiveTrip(null);
      }
    } catch (e) {
      console.error(e);
    }
  }, [simRerouted]);

  useEffect(() => {
    if (selectedVehicleId) {
      fetchActiveTrip(selectedVehicleId);
    }
  }, [selectedVehicleId, fetchActiveTrip]);

  // Handle Vehicle Registration
  const handleRegisterVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegistering(true);
    setFormMsg(null);
    try {
      await api.post('/vehicles/register', {
        license_plate: licensePlate,
        operator_name: driverName,
        phone_number: driverPhone,
        cargo_type: cargoCategory,
        quantity_kg: quantityKg,
        origin_node_id: originNodeId,
        destination_node_id: destNodeId,
      });
      setFormMsg({ text: `Vehicle ${licensePlate.toUpperCase()} registered successfully!`, type: 'success' });
      setLicensePlate('');
      setDriverName('');
      setDriverPhone('');
      setCargoName('');
      setTimeout(() => {
        setRegisterModalOpen(false);
        setFormMsg(null);
        fetchAll();
      }, 1500);
    } catch (err: any) {
      setFormMsg({ text: err.response?.data?.detail || 'Failed to register vehicle.', type: 'error' });
    } finally {
      setRegistering(false);
    }
  };

  // Handle Starting a Trip
  const handleStartTrip = async () => {
    if (!selectedVehicleId) return;
    setStartingTrip(true);
    try {
      const res = await api.post(`/vehicles/${selectedVehicleId}/start-trip`, {
        destination_node_id: tripDestId,
        origin_node_id: 1,
        cargo_type: tripCargoType,
        cargo_name: tripCargoName,
        speed_kmh: 45.0
      });
      setActiveTrip(res.data.trip);
      setStartTripModalOpen(false);
      setSimProgress(0);
      setSimAlertTriggered(false);
      setSimRerouted(false);
      setIsSimulating(true);
      fetchAll();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to start trip.');
    } finally {
      setStartingTrip(false);
    }
  };

  // Handle Ending a Trip
  const handleEndTrip = async () => {
    if (!selectedVehicleId) return;
    try {
      await api.post(`/vehicles/${selectedVehicleId}/end-trip`);
      setActiveTrip(null);
      setIsSimulating(false);
      setSimProgress(0);
      fetchAll();
    } catch (err: any) {
      console.error(err);
    }
  };

  // Handle Reroute Accept
  const handleAcceptReroute = async () => {
    if (!selectedVehicleId) return;
    try {
      const res = await api.post(`/vehicles/${selectedVehicleId}/reroute`, {
        reason: 'Accepted safer bypass corridor avoiding NH-13 rockfall'
      });
      setActiveTrip(res.data.trip);
      setSimRerouted(true);
      setSimAlertTriggered(false);
      setRerouteModalOpen(false);
      fetchAll();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to reroute.');
    }
  };

  // Handle Crowdsourced Incident Report
  const handleSubmitIncidentReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportingIncident(true);
    setIncidentSuccessMsg(null);
    try {
      const res = await api.post('/incidents/crowdsource', {
        incident_type: incidentType,
        severity: incidentSeverity,
        description: incidentDesc || `${incidentType} reported on North Eastern corridor`,
        location_text: incidentLocationText || 'Km 42 Mountain Pass',
        longitude: incidentLng,
        latitude: incidentLat
      });
      setIncidentSuccessMsg(`Report registered! ${res.data.alerted_vehicles.length} active fleet convoys notified.`);
      setTimeout(() => {
        setReportIncidentModalOpen(false);
        setIncidentSuccessMsg(null);
        setIncidentDesc('');
        if (activeTrip) {
          setSimAlertTriggered(true);
        }
        fetchAll();
      }, 1800);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to submit report.');
    } finally {
      setReportingIncident(false);
    }
  };

  // Live Simulation Movement Loop (Demo Mode)
  useEffect(() => {
    if (!isSimulating) {
      if (simIntervalRef.current) clearInterval(simIntervalRef.current);
      return;
    }

    simIntervalRef.current = setInterval(() => {
      setSimProgress((prev) => {
        const next = prev + 2;
        if (next >= 48 && next <= 52 && !simRerouted && !simAlertTriggered) {
          // Trigger simulated rockfall incident ahead on NH-13
          setSimAlertTriggered(true);
        }
        if (next >= 100) {
          setIsSimulating(false);
          return 100;
        }
        return next;
      });

      // Update coordinates along route
      const coords = activeTrip?.route_coordinates || [
        [91.7362, 26.1445], [92.1200, 26.3500], [92.7926, 26.6528],
        [92.4200, 27.2600], [91.8594, 27.5856]
      ];
      const idx = Math.min(coords.length - 1, Math.floor((simProgress / 100) * coords.length));
      setSimCurrentCoord(coords[idx]);

      // Fluctuate speed slightly (38 - 48 km/h)
      setSimSpeed(Math.floor(40 + Math.sin(simProgress) * 6));
    }, 1200);

    return () => {
      if (simIntervalRef.current) clearInterval(simIntervalRef.current);
    };
  }, [isSimulating, simProgress, simRerouted, simAlertTriggered, activeTrip]);

  const selectedVehicle = vehicles.find((v) => String(v.id) === String(selectedVehicleId)) || vehicles[0];

  return (
    <div className="space-y-6 pb-12 text-slate-800 font-sans">
      {/* =========================================================================
          1. HEADER & GLOBAL TELEMETRY BAR
          ========================================================================= */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-8 h-8 rounded-xl bg-cyan-50 border border-cyan-200 flex items-center justify-center">
              <Truck className="w-4 h-4 text-cyan-600" />
            </div>
            <h1 className="text-xl font-black text-slate-900 tracking-tight">Logistics Operations & Live Vehicle Tracking</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-50 border border-emerald-200 text-emerald-700">
              ● LIVE FLEET GRID
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Real-time GPS navigation, risk-aware dynamic rerouting, and crowd-sourced mountain road intelligence.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Demo Mode Toggle */}
          <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono">
            <span className={`w-2.5 h-2.5 rounded-full ${isDemoMode ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`} />
            <span className="text-slate-700 font-semibold">{isDemoMode ? 'SIH DEMO MODE' : 'LIVE GPS'}</span>
            <button
              onClick={() => setIsDemoMode(!isDemoMode)}
              className="text-[10px] text-cyan-600 underline ml-1 cursor-pointer font-bold hover:text-cyan-700"
            >
              Toggle
            </button>
          </div>

          {/* Quick Actions */}
          <button
            onClick={() => setReportIncidentModalOpen(true)}
            className="flex items-center gap-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm px-5 py-3 rounded-xl transition-all shadow-sm cursor-pointer"
          >
            <AlertTriangle className="w-4 h-4" />
            <span>Report Road Incident</span>
          </button>

          <button
            onClick={() => setRegisterModalOpen(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-bold text-sm px-5 py-3 rounded-xl transition-all shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Register Vehicle & Cargo</span>
          </button>

          <button
            onClick={fetchAll}
            disabled={refreshing}
            className="p-3 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-500 hover:text-slate-800 transition-all shadow-sm cursor-pointer"
            title="Refresh Fleet Data"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-cyan-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* =========================================================================
          2. NAVIGATION TABS (5 Core Logistics Modules)
          ========================================================================= */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3 overflow-x-auto scrollbar-thin">
        {[
          { id: 'tracking', label: 'Live Vehicle Tracking', icon: Navigation, count: vehicles.length },
          { id: 'overview', label: 'Fleet Overview', icon: Activity, count: stats?.active_shipments || 0 },
          { id: 'vehicles', label: 'My Vehicles', icon: Truck, count: vehicles.length },
          { id: 'routes', label: 'Corridor Intelligence', icon: Compass, count: CORRIDOR_INTELLIGENCE.length },
          { id: 'history', label: 'Trip History', icon: Clock, count: tripHistory.length },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-bold uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${
              activeTab === tab.id
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-800 shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-transparent'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span>{tab.label}</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${
              activeTab === tab.id ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
            }`}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>


      {/* =========================================================================
          3. TAB 1: LIVE VEHICLE TRACKING (CRITICAL FOCUS MODULE)
          ========================================================================= */}
      {activeTab === 'tracking' && (
        <div className="space-y-6">

          {/* Proactive Route Alert Banner (High-Visibility Alert with 1-Click Reroute) */}
          {simAlertTriggered && !simRerouted && (
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-red-50 via-orange-50 to-amber-50 border border-red-200 shadow-sm animate-fade-in-up flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-red-100 border border-red-200 flex items-center justify-center flex-shrink-0">
                  <AlertOctagon className="w-6 h-6 text-red-600 animate-pulse" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-red-600 text-white uppercase">
                      CRITICAL CORRIDOR ALERT
                    </span>
                    <span className="text-xs font-mono text-red-700 font-bold">Hazard 8.4 km ahead on NH-13</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 mt-1">
                    Active Landslide Blocking Primary Route near Bomdila Pass (Km 42)
                  </h3>
                  <p className="text-xs text-slate-700 mt-0.5">
                    NEXORA Autonomous Solver has computed a safer bypass via NH-27 / NH-15 (+13 km, ETA +18 min, 0% rockfall risk).
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 w-full md:w-auto justify-end">
                <button
                  onClick={() => setRerouteModalOpen(true)}
                  className="px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap shadow-sm"
                >
                  Compare Routes
                </button>
                <button
                  onClick={handleAcceptReroute}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold uppercase tracking-wider transition-all shadow-sm flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Accept Safer Reroute</span>
                </button>
              </div>
            </div>
          )}

          {/* Rerouted Confirmation Badge */}
          {simRerouted && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between animate-fade-in-up shadow-sm">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span className="font-bold">Active Detour Engaged:</span>
                <span>Vehicle rerouted onto NH-27 / NH-15 Bypass. Safe passage confirmed by SDRF.</span>
              </div>
              <span className="text-[10px] font-mono text-emerald-700 font-bold uppercase">0% HAZARD RISK</span>
            </div>
          )}

          {/* Main Tracking Grid (Vehicle Selector + GIS Map + Live Telemetry Panel) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

            {/* Left Column: Registered Fleet Selector (4 Cols) */}
            <div className="lg:col-span-4 space-y-4">
              <div className="nexora-card p-4 border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-mono">
                    Registered Convoys ({vehicles.length})
                  </h3>
                  <button
                    onClick={() => setStartTripModalOpen(true)}
                    className="text-xs font-bold text-white bg-cyan-600 hover:bg-cyan-700 flex items-center gap-1.5 cursor-pointer px-3 py-2 rounded-lg transition-all shadow-sm"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Launch Navigation</span>
                  </button>
                </div>

                <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1 scrollbar-thin">
                  {vehicles.map((v) => {
                    const isSelected = String(v.id) === String(selectedVehicleId);
                    const isEnRoute = v.status === 'EnRoute' || (isSelected && activeTrip);
                    return (
                      <div
                        key={v.id}
                        onClick={() => setSelectedVehicleId(String(v.id))}
                        className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-50/60 border-emerald-300 shadow-sm ring-1 ring-emerald-300/30'
                            : 'bg-slate-50 border-slate-200 hover:border-slate-300 hover:bg-slate-100/70'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-black text-sm text-slate-900">{v.license_plate}</span>
                              <span className={`px-2 py-0.2 rounded-full text-[9px] font-mono font-bold uppercase border ${
                                isEnRoute
                                  ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                                  : 'bg-slate-200 text-slate-700 border-slate-300'
                              }`}>
                                {isEnRoute ? '🟢 ON TRIP' : v.status}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 mt-1 flex items-center gap-1.5">
                              <User className="w-3 h-3 text-slate-400" />
                              <span>{v.operator_name}</span>
                              <span className="text-slate-400">•</span>
                              <span>{v.phone_number}</span>
                            </p>
                          </div>
                          <Truck className={`w-5 h-5 ${isSelected ? 'text-emerald-600' : 'text-slate-400'}`} />
                        </div>

                        {isSelected && activeTrip && (
                          <div className="mt-3 pt-2.5 border-t border-slate-200 grid grid-cols-3 gap-2 text-center font-mono">
                            <div className="bg-white border border-slate-200 p-1.5 rounded-lg shadow-sm">
                              <span className="text-[9px] text-slate-500 block">SPEED</span>
                              <span className="text-xs font-bold text-cyan-700">{isSimulating ? simSpeed : v.speed} km/h</span>
                            </div>
                            <div className="bg-white border border-slate-200 p-1.5 rounded-lg shadow-sm">
                              <span className="text-[9px] text-slate-500 block">ETA</span>
                              <span className="text-xs font-bold text-emerald-700">2h 18m</span>
                            </div>
                            <div className="bg-white border border-slate-200 p-1.5 rounded-lg shadow-sm">
                              <span className="text-[9px] text-slate-500 block">PROGRESS</span>
                              <span className="text-xs font-bold text-slate-900">{simProgress}%</span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Demo Controller Card */}
              {isDemoMode && (
                <div className="nexora-card p-4 border border-amber-200 bg-amber-50/40 shadow-sm">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-mono font-bold text-amber-800 flex items-center gap-1.5 uppercase">
                      <Zap className="w-3.5 h-3.5 text-amber-600" />
                      SIH Presentation Demo Engine
                    </span>
                    <span className="text-[10px] font-mono text-slate-500 font-bold">{simProgress}% Complete</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mb-3">
                    Simulates active GPS vehicle movement along North Eastern mountain corridors.
                  </p>

                  <div className="w-full bg-slate-200 rounded-full h-1.5 mb-3 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${simRerouted ? 'bg-emerald-500' : 'bg-cyan-500'}`}
                      style={{ width: `${simProgress}%` }}
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setIsSimulating(!isSimulating)}
                      className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold uppercase transition-all cursor-pointer shadow-sm ${
                        isSimulating
                          ? 'bg-amber-600 hover:bg-amber-700 text-white'
                          : 'bg-cyan-600 hover:bg-cyan-700 text-white'
                      }`}
                    >
                      {isSimulating ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{isSimulating ? 'Pause Trip' : 'Run Trip Demo'}</span>
                    </button>

                    <button
                      onClick={() => setSimAlertTriggered(true)}
                      disabled={simRerouted}
                      className="px-3 py-2 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white text-xs font-bold uppercase transition-all cursor-pointer shadow-sm"
                      title="Trigger Landslide Obstruction Ahead"
                    >
                      ⚡ Hazard Alert
                    </button>

                    <button
                      onClick={() => {
                        setSimProgress(0);
                        setSimAlertTriggered(false);
                        setSimRerouted(false);
                        setIsSimulating(false);
                      }}
                      className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 shadow-sm cursor-pointer"
                      title="Reset Simulation"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Live GIS Map & Vehicle Status Panel (8 Cols) */}
            <div className="lg:col-span-8 space-y-4">

              {/* Map Container */}
              <div className="nexora-card border border-slate-200 bg-white rounded-2xl overflow-hidden shadow-sm relative">
                <MapViewer
                  height={460}
                  interactive={true}
                  defaultView="standard"
                  highlightedPathNodeIds={activeTrip?.primary_route?.node_ids || [1, 11, 3]}
                />

                {/* Map Floating HUD Overlays */}
                <div className="absolute top-4 left-4 z-10 flex items-center gap-2 pointer-events-none">
                  <div className="px-3 py-1 rounded-xl bg-white/90 border border-slate-200 backdrop-blur-md text-xs font-mono text-slate-900 shadow-sm flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-cyan-500 animate-ping" />
                    <span>VEHICLE: {selectedVehicle?.license_plate || 'AS-01-DD-4502'}</span>
                  </div>
                  <div className="px-3 py-1 rounded-xl bg-white/90 border border-slate-200 backdrop-blur-md text-xs font-mono text-emerald-700 font-bold shadow-sm">
                    SPEED: {isSimulating ? simSpeed : selectedVehicle?.speed || 42} KM/H
                  </div>
                </div>

                <div className="absolute bottom-4 right-4 z-10 flex items-center gap-2 pointer-events-none">
                  <div className="px-3 py-1 rounded-xl bg-white/90 border border-slate-200 backdrop-blur-md text-[10px] font-mono text-slate-700 font-bold shadow-sm">
                    ACTIVE CORRIDOR: {activeTrip?.active_corridor || (simRerouted ? 'NH-27 / NH-15 Bypass' : 'NH-13 Alpine Pass')}
                  </div>
                </div>
              </div>

              {/* Vehicle Telemetry & Navigation Status Bar */}
              <div className="nexora-card p-5 border border-slate-200 bg-white shadow-sm grid grid-cols-2 md:grid-cols-4 gap-4 items-center">
                <div className="space-y-0.5">
                  <span className="text-[10px] font-mono uppercase text-slate-500">Current Position</span>
                  <p className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-cyan-600" />
                    <span>Bomdila, Arunachal</span>
                  </p>
                  <span className="text-[10px] font-mono text-slate-500">
                    LAT: {simCurrentCoord[1].toFixed(4)} | LNG: {simCurrentCoord[0].toFixed(4)}
                  </span>
                </div>

                <div className="space-y-0.5">
                  <span className="text-[10px] font-mono uppercase text-slate-500">Destination</span>
                  <p className="text-sm font-bold text-slate-900">Tawang Depot (AP)</p>
                  <span className="text-[10px] font-mono text-emerald-700 font-bold">ETA: 2h 18m ({activeTrip?.total_distance_km || 420.5} km)</span>
                </div>

                <div className="space-y-0.5">
                  <span className="text-[10px] font-mono uppercase text-slate-500">Corridor Risk</span>
                  <p className={`text-sm font-bold flex items-center gap-1 ${
                    simAlertTriggered && !simRerouted ? 'text-red-600' : 'text-emerald-700'
                  }`}>
                    <Shield className="w-3.5 h-3.5" />
                    <span>{simAlertTriggered && !simRerouted ? '🔴 HIGH (0.88)' : '🟢 LOW (0.08)'}</span>
                  </p>
                  <span className="text-[10px] font-mono text-slate-500">
                    {simRerouted ? 'Bypass Verified' : 'Standard Traffic'}
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => setStartTripModalOpen(true)}
                    className="w-full py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold uppercase tracking-wider transition-all shadow-sm cursor-pointer flex items-center justify-center gap-1"
                  >
                    <Navigation className="w-3 h-3" />
                    <span>Plan New Route</span>
                  </button>
                  {activeTrip && (
                    <button
                      onClick={handleEndTrip}
                      className="w-full py-1.5 rounded-xl bg-slate-100 border border-slate-200 hover:bg-slate-200 text-slate-700 text-[11px] font-bold uppercase transition-all cursor-pointer"
                    >
                      End Active Trip
                    </button>
                  )}
                </div>
              </div>

            </div>

          </div>

        </div>
      )}


      {/* =========================================================================
          4. TAB 2: FLEET OVERVIEW
          ========================================================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="nexora-card p-5 border border-slate-200 bg-white shadow-sm">
              <span className="text-[10px] font-mono uppercase text-slate-500">Total Fleet Vehicles</span>
              <p className="text-3xl font-black font-mono text-slate-900 mt-1">{vehicles.length}</p>
              <span className="text-[10px] font-mono text-cyan-700">Registered with PostGIS telemetry</span>
            </div>
            <div className="nexora-card p-5 border border-slate-200 bg-white shadow-sm">
              <span className="text-[10px] font-mono uppercase text-slate-500">Vehicles In Transit</span>
              <p className="text-3xl font-black font-mono text-emerald-700 mt-1">
                {vehicles.filter(v => v.status === 'EnRoute' || v.status === 'Approved').length || 2}
              </p>
              <span className="text-[10px] font-mono text-emerald-700">Active corridor navigation</span>
            </div>
            <div className="nexora-card p-5 border border-slate-200 bg-white shadow-sm">
              <span className="text-[10px] font-mono uppercase text-slate-500">Active Shipments</span>
              <p className="text-3xl font-black font-mono text-cyan-700 mt-1">{shipments.length}</p>
              <span className="text-[10px] font-mono text-slate-500">Ranked by medical/food priority</span>
            </div>
            <div className="nexora-card p-5 border border-slate-200 bg-white shadow-sm">
              <span className="text-[10px] font-mono uppercase text-slate-500">Corridor Disruptions</span>
              <p className="text-3xl font-black font-mono text-red-600 mt-1">1</p>
              <span className="text-[10px] font-mono text-red-600">NH-13 Sela Pass Rockfall</span>
            </div>
          </div>

          {/* Active Shipments Priority Table */}
          <div className="nexora-card p-5 border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-900 uppercase font-mono tracking-wider">
                Prioritized Supply Chain Queue ({shipments.length})
              </h3>
              <span className="text-xs font-mono text-slate-500">Automated triage: Priority #1 Medicines</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-[10px] font-mono uppercase text-slate-500 bg-slate-50 border-y border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Priority Ranking</th>
                    <th className="py-3 px-4">Cargo Details</th>
                    <th className="py-3 px-4">Origin Hub</th>
                    <th className="py-3 px-4">Destination</th>
                    <th className="py-3 px-4">Assigned Convoy</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {shipments.map((s) => {
                    const pri = CARGO_PRIORITY[s.cargo_type] || CARGO_PRIORITY['other'];
                    return (
                      <tr key={s.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold">
                          <span className={`px-2.5 py-1 rounded-md border text-[10px] ${pri.color}`}>
                            {pri.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-900">
                          {s.cargo_type.toUpperCase()} ({s.quantity_kg} kg)
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 font-mono">
                          {NODE_NAMES[s.origin_node_id] || 'Guwahati'}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 font-mono">
                          {NODE_NAMES[s.destination_node_id] || 'Tawang'}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-cyan-700 font-bold">
                          {vehicles.find(v => v.id === s.vehicle_id)?.license_plate || (s.vehicle_id ? `Veh #${s.vehicle_id.slice(0, 8)}` : 'Assigned to Fleet')}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {s.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}


      {/* =========================================================================
          5. TAB 3: MY VEHICLES (FLEET MANAGEMENT)
          ========================================================================= */}
      {activeTab === 'vehicles' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Registered Fleet Inventory</h2>
              <p className="text-xs text-slate-500">All heavy transport and emergency cargo vehicles under your operator ID.</p>
            </div>
            <button
              onClick={() => setRegisterModalOpen(true)}
              className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Register New Vehicle</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {vehicles.map((v) => (
              <div key={v.id} className="nexora-card p-5 border border-slate-200 bg-white shadow-sm flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-base font-black font-mono text-slate-900">{v.license_plate}</span>
                      <p className="text-xs text-slate-500 mt-0.5">Heavy Logistics Carrier</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-emerald-50 border border-emerald-200 text-emerald-700 uppercase">
                      {v.status}
                    </span>
                  </div>

                  <div className="mt-4 space-y-2 text-xs font-mono text-slate-600">
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-400">OPERATOR:</span>
                      <span className="font-bold text-slate-800">{v.operator_name}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-400">PHONE:</span>
                      <span>{v.phone_number}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-400">CURRENT SPEED:</span>
                      <span className="text-cyan-700 font-bold">{v.speed} km/h</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-400">TELEMETRY PING:</span>
                      <span className="text-emerald-700 font-bold">Active</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                  <button
                    onClick={() => {
                      setSelectedVehicleId(String(v.id));
                      setActiveTab('tracking');
                    }}
                    className="flex-1 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold uppercase transition-all shadow-sm cursor-pointer text-center"
                  >
                    Track Live
                  </button>
                  <button
                    onClick={() => {
                      setSelectedVehicleId(String(v.id));
                      setStartTripModalOpen(true);
                    }}
                    className="py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold uppercase cursor-pointer"
                  >
                    Start Trip
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}


      {/* =========================================================================
          6. TAB 4: CORRIDOR INTELLIGENCE (WAZE-STYLE ROAD CONDITIONS)
          ========================================================================= */}
      {activeTab === 'routes' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">North Eastern Highway Corridor Intelligence</h2>
              <p className="text-xs text-slate-500">Live arterial road status, congestion, geo-hazards, and active advisories.</p>
            </div>
            <button
              onClick={() => setReportIncidentModalOpen(true)}
              className="flex items-center gap-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all shadow-sm cursor-pointer"
            >
              <AlertTriangle className="w-4 h-4" />
              <span>Report Road Hazard</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {CORRIDOR_INTELLIGENCE.map((c) => {
              const isBlocked = c.status === 'Blocked';
              const isCaution = c.status === 'Caution';
              return (
                <div
                  key={c.id}
                  className={`nexora-card p-5 border bg-white shadow-sm space-y-4 ${
                    isBlocked
                      ? 'border-red-300'
                      : isCaution
                      ? 'border-amber-300'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-mono font-bold uppercase text-cyan-700">{c.id}</span>
                      <h3 className="text-sm font-bold text-slate-900 mt-0.5">{c.name}</h3>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border ${
                      isBlocked ? 'bg-red-50 text-red-700 border-red-200' :
                      isCaution ? 'bg-amber-50 text-amber-700 border-amber-200' :
                      'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}>
                      {c.statusText}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {c.details}
                  </p>

                  <div className="pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 font-mono text-[10px] text-center">
                    <div className="bg-slate-50 border border-slate-100 p-1.5 rounded-lg">
                      <span className="text-slate-400 block">TRAFFIC</span>
                      <span className="font-bold text-slate-800">{c.traffic}</span>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 p-1.5 rounded-lg">
                      <span className="text-slate-400 block">AVG SPEED</span>
                      <span className="font-bold text-cyan-700">{c.avgSpeed}</span>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 p-1.5 rounded-lg">
                      <span className="text-slate-400 block">RISK INDEX</span>
                      <span className={`font-bold ${isBlocked ? 'text-red-700' : 'text-emerald-700'}`}>
                        {c.riskScore}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}


      {/* =========================================================================
          7. TAB 5: TRIP HISTORY
          ========================================================================= */}
      {activeTab === 'history' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Completed Trip Archive</h2>
              <p className="text-xs text-slate-500">Historical records of completed transport runs across North Eastern states.</p>
            </div>
          </div>

          <div className="nexora-card p-5 border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-[10px] font-mono uppercase text-slate-500 bg-slate-50 border-y border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Trip Reference</th>
                    <th className="py-3 px-4">Vehicle Plate</th>
                    <th className="py-3 px-4">Route Corridor</th>
                    <th className="py-3 px-4">Cargo Category</th>
                    <th className="py-3 px-4">Distance / Time</th>
                    <th className="py-3 px-4">Incidents & Detours</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tripHistory.map((t) => (
                    <tr key={t.trip_id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-cyan-700">{t.trip_id}</td>
                      <td className="py-3.5 px-4 font-mono text-slate-900 font-bold">{t.vehicle_plate}</td>
                      <td className="py-3.5 px-4 text-slate-700">
                        <span className="font-bold text-slate-900">{t.origin_name}</span> → <span>{t.destination_name}</span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">{t.cargo_type}</td>
                      <td className="py-3.5 px-4 font-mono text-slate-500">{t.distance_km} km ({t.duration_text})</td>
                      <td className="py-3.5 px-4 text-slate-500 text-[11px]">{t.incidents_encountered}</td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {t.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}


      {/* =========================================================================
          8. MODAL 1: REGISTER NEW VEHICLE & CARGO
          ========================================================================= */}
      {registerModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="nexora-card bg-white border border-slate-200 w-full max-w-lg p-6 rounded-2xl shadow-2xl relative animate-fade-in-up">
            <button
              onClick={() => setRegisterModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-2 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-cyan-50 border border-cyan-200 flex items-center justify-center">
                <Truck className="w-5 h-5 text-cyan-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Register New Vehicle & Cargo</h3>
                <p className="text-xs text-slate-500">Enroll new commercial convoy into NEXORA telemetry grid.</p>
              </div>
            </div>

            {formMsg && (
              <div className={`p-3.5 rounded-xl text-xs mb-4 ${
                formMsg.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' : 'bg-red-50 border border-red-200 text-red-700'
              }`}>
                {formMsg.text}
              </div>
            )}

            <form onSubmit={handleRegisterVehicle} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-mono font-bold text-slate-700 uppercase">License Plate</label>
                  <input
                    type="text"
                    required
                    value={licensePlate}
                    onChange={(e) => setLicensePlate(e.target.value.toUpperCase())}
                    placeholder="e.g. AS-01-DD-4502"
                    className="nexora-input h-10 font-mono text-sm bg-white border-slate-200 text-slate-800"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-mono font-bold text-slate-700 uppercase">Vehicle Type</label>
                  <select
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value)}
                    className="nexora-input nexora-select h-10 text-xs bg-white border-slate-200 text-slate-800"
                  >
                    {VEHICLE_TYPES.map((t) => <option key={t} value={t} className="bg-white text-slate-800">{t}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-mono font-bold text-slate-700 uppercase">Driver Name</label>
                  <input
                    type="text"
                    required
                    value={driverName}
                    onChange={(e) => setDriverName(e.target.value)}
                    placeholder="e.g. Rajiv Bora"
                    className="nexora-input h-10 text-sm bg-white border-slate-200 text-slate-800"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-mono font-bold text-slate-700 uppercase">Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={driverPhone}
                    onChange={(e) => setDriverPhone(e.target.value)}
                    placeholder="e.g. 9876543210"
                    className="nexora-input h-10 font-mono text-sm bg-white border-slate-200 text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-mono font-bold text-slate-700 uppercase">Cargo Category</label>
                  <select
                    value={cargoCategory}
                    onChange={(e) => setCargoCategory(e.target.value)}
                    className="nexora-input nexora-select h-10 text-xs bg-white border-slate-200 text-slate-800"
                  >
                    <option value="medicines" className="bg-white text-slate-800">Critical Medicines & Oxygen</option>
                    <option value="food" className="bg-white text-slate-800">Essential Food Rations</option>
                    <option value="agricultural produce" className="bg-white text-slate-800">Agricultural Produce</option>
                    <option value="construction materials" className="bg-white text-slate-800">Construction Materials</option>
                    <option value="other" className="bg-white text-slate-800">Routine Cargo</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-mono font-bold text-slate-700 uppercase">Weight (KG)</label>
                  <input
                    type="number"
                    value={quantityKg}
                    onChange={(e) => setQuantityKg(Number(e.target.value))}
                    className="nexora-input h-10 font-mono text-sm bg-white border-slate-200 text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-mono font-bold text-slate-700 uppercase">Origin Hub</label>
                  <select
                    value={originNodeId}
                    onChange={(e) => setOriginNodeId(Number(e.target.value))}
                    className="nexora-input nexora-select h-10 text-xs bg-white border-slate-200 text-slate-800"
                  >
                    {NODES_LIST.map((n) => <option key={n.id} value={n.id} className="bg-white text-slate-800">{n.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-mono font-bold text-slate-700 uppercase">Destination Depot</label>
                  <select
                    value={destNodeId}
                    onChange={(e) => setDestNodeId(Number(e.target.value))}
                    className="nexora-input nexora-select h-10 text-xs bg-white border-slate-200 text-slate-800"
                  >
                    {NODES_LIST.map((n) => <option key={n.id} value={n.id} className="bg-white text-slate-800">{n.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="pt-3">
                <button
                  type="submit"
                  disabled={registering}
                  className="w-full h-11 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {registering ? 'Enrolling Fleet Vehicle...' : 'Complete Registration'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      {/* =========================================================================
          9. MODAL 2: START NEW TRIP / LAUNCH NAVIGATION
          ========================================================================= */}
      {startTripModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="nexora-card bg-white border border-slate-200 w-full max-w-md p-6 rounded-2xl shadow-2xl relative animate-fade-in-up">
            <button
              onClick={() => setStartTripModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-2 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-cyan-50 border border-cyan-200 flex items-center justify-center">
                <Navigation className="w-5 h-5 text-cyan-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Launch Navigation Run</h3>
                <p className="text-xs text-slate-500">Vehicle: <span className="font-mono text-cyan-700 font-bold">{selectedVehicle?.license_plate || 'AS-01-DD-4502'}</span></p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-1">
                <label className="block text-[11px] font-mono font-bold text-slate-700 uppercase">Destination Depot</label>
                <select
                  value={tripDestId}
                  onChange={(e) => setTripDestId(Number(e.target.value))}
                  className="nexora-input nexora-select h-11 text-xs bg-white border-slate-200 text-slate-800"
                >
                  {NODES_LIST.map((n) => <option key={n.id} value={n.id} className="bg-white text-slate-800">{n.name}</option>)}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-mono font-bold text-slate-700 uppercase">Cargo Manifest</label>
                <input
                  type="text"
                  value={tripCargoName}
                  onChange={(e) => setTripCargoName(e.target.value)}
                  placeholder="e.g. 500kg Emergency Antibiotics & Oxygen"
                  className="nexora-input h-11 text-xs bg-white border-slate-200 text-slate-800"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-700 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">CORRIDOR:</span>
                  <span className="text-cyan-700 font-bold">Guwahati → Tezpur → Tawang (NH-13)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">RISK INDEX:</span>
                  <span className="text-emerald-700 font-bold">Low Initial (0.12)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">ESTIMATED TIME:</span>
                  <span className="text-slate-900 font-bold">4h 35m (385 km)</span>
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={handleStartTrip}
                  disabled={startingTrip}
                  className="w-full h-11 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all shadow-sm cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  <Navigation className="w-4 h-4" />
                  <span>{startingTrip ? 'Computing Safe Corridors...' : 'Start GPS Navigation'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}


      {/* =========================================================================
          10. MODAL 3: CROWD-SOURCED INCIDENT / ROAD HAZARD REPORT
          ========================================================================= */}
      {reportIncidentModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="nexora-card bg-white border border-slate-200 w-full max-w-lg p-6 rounded-2xl shadow-2xl relative animate-fade-in-up">
            <button
              onClick={() => setReportIncidentModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-2 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Report Road Hazard / Disruption</h3>
                <p className="text-xs text-slate-500">Crowd-sourced field report instantly updates regional GIS intelligence.</p>
              </div>
            </div>

            {incidentSuccessMsg && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs mb-4">
                {incidentSuccessMsg}
              </div>
            )}

            <form onSubmit={handleSubmitIncidentReport} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-mono font-bold text-slate-700 uppercase">Hazard Type</label>
                  <select
                    value={incidentType}
                    onChange={(e) => setIncidentType(e.target.value)}
                    className="nexora-input nexora-select h-10 text-xs bg-white border-slate-200 text-slate-800"
                  >
                    {INCIDENT_TYPES.map((t) => <option key={t.value} value={t.value} className="bg-white text-slate-800">{t.label}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-mono font-bold text-slate-700 uppercase">Severity Level</label>
                  <select
                    value={incidentSeverity}
                    onChange={(e) => setIncidentSeverity(e.target.value)}
                    className="nexora-input nexora-select h-10 text-xs bg-white border-slate-200 text-slate-800"
                  >
                    <option value="Critical" className="bg-white text-red-600">🔴 Critical (Total Blockage)</option>
                    <option value="High" className="bg-white text-amber-600">🟠 High (Heavy Delay / Hazard)</option>
                    <option value="Medium" className="bg-white text-blue-600">🟡 Medium (Slow Moving)</option>
                    <option value="Low" className="bg-white text-emerald-600">🟢 Low (Minor Caution)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-mono font-bold text-slate-700 uppercase">Location Description</label>
                <input
                  type="text"
                  required
                  value={incidentLocationText}
                  onChange={(e) => setIncidentLocationText(e.target.value)}
                  placeholder="e.g. NH-13 Km 42 near Bomdila Pass"
                  className="nexora-input h-10 text-xs bg-white border-slate-200 text-slate-800"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-mono font-bold text-slate-700 uppercase">Field Description & Evidence</label>
                <textarea
                  rows={3}
                  required
                  value={incidentDesc}
                  onChange={(e) => setIncidentDesc(e.target.value)}
                  placeholder="Describe obstruction: boulder size, water depth, estimated clearance timeline..."
                  className="nexora-input text-xs resize-none bg-white border-slate-200 text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-mono font-bold text-slate-700 uppercase">Longitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={incidentLng}
                    onChange={(e) => setIncidentLng(Number(e.target.value))}
                    className="nexora-input h-10 font-mono text-xs bg-white border-slate-200 text-slate-800"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-mono font-bold text-slate-700 uppercase">Latitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={incidentLat}
                    onChange={(e) => setIncidentLat(Number(e.target.value))}
                    className="nexora-input h-10 font-mono text-xs bg-white border-slate-200 text-slate-800"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={reportingIncident}
                  className="w-full h-11 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {reportingIncident ? 'Dispatching Hazard to Regional Grid...' : 'Submit & Alert Fleet Convoys'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      {/* =========================================================================
          11. MODAL 4: ROUTE COMPARISON & REROUTING CONFIRMATION
          ========================================================================= */}
      {rerouteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="nexora-card bg-white border border-slate-200 w-full max-w-2xl p-6 sm:p-8 rounded-3xl shadow-2xl relative animate-fade-in-up">
            <button
              onClick={() => setRerouteModalOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 p-2 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-cyan-50 border border-cyan-200 flex items-center justify-center">
                <Compass className="w-5 h-5 text-cyan-600" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900">Dynamic Route Recalculation & Comparison</h3>
                <p className="text-xs text-slate-500 font-mono">Risk-Aware Decision Support Engine</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              {/* Current Route */}
              <div className="p-4 rounded-2xl bg-red-50 border border-red-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-red-700 uppercase">CURRENT ROUTE</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-red-100 text-red-800 font-bold border border-red-200">🔴 CRITICAL</span>
                </div>
                <h4 className="text-sm font-bold text-slate-900">NH-13 Sela Pass Direct</h4>
                <div className="space-y-1 text-xs font-mono text-slate-700">
                  <p>Distance: 385.0 km</p>
                  <p>Estimated Time: 4h 05m (Blocked)</p>
                  <p className="text-red-700 font-bold">⚠️ Active Landslide at Km 42</p>
                </div>
              </div>

              {/* Recommended Alternative */}
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-emerald-700 uppercase">RECOMMENDED BYPASS</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-100 text-emerald-800 font-bold border border-emerald-200">🟢 SAFE</span>
                </div>
                <h4 className="text-sm font-bold text-slate-900">NH-27 / NH-15 Bypass Corridor</h4>
                <div className="space-y-1 text-xs font-mono text-slate-700">
                  <p>Distance: 398.2 km (+13.2 km)</p>
                  <p>Estimated Time: 4h 23m (+18 min)</p>
                  <p className="text-emerald-700 font-bold">✓ 0% Rockfall Risk • Open</p>
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-700 bg-slate-50 p-3.5 rounded-xl border border-slate-200 mb-6 leading-relaxed">
              <strong className="text-cyan-800 font-mono">Reason for Recommendation:</strong> Bypasses active slope collapse on NH-13 Km 42 by routing convoys via the paved Tezpur–Bhalukpong arterial link with zero temperature failure risk for sensitive medical cargo.
            </p>

            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setRerouteModalOpen(false)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold uppercase cursor-pointer"
              >
                Keep Current
              </button>
              <button
                onClick={handleAcceptReroute}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold uppercase tracking-wider transition-all shadow-sm cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Confirm Safer Detour</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default function LogisticsDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={['Logistics Operator', 'Admin', 'Control Room Officer']}>
      <LogisticsContent />
    </ProtectedRoute>
  );
}
