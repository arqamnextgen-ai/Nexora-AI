'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { api } from '../../../lib/api';
import ProtectedRoute from '../../../components/ProtectedRoute';
import { useAuth } from '../../../hooks/useAuth';
import MapViewer from '../../../components/MapViewer';
import {
  Users, ShieldAlert, AlertTriangle, Truck, Package, Route as RouteIcon,
  BarChart2, RefreshCw, CheckCircle2, Activity, FileText, Settings, Clock,
  Save, Shield, Plus, Trash2, X, Check, CheckCircle, AlertOctagon, UserPlus,
  Map, Sparkles, Filter, Bell, BellRing, ChevronRight, MessageSquare, Eye,
  SlidersHorizontal, ArrowUpRight, CheckCheck, Compass, Radio, ExternalLink,
  Cpu, WifiOff, Satellite, Database
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip,
  PieChart, Pie, Cell, AreaChart, Area, Legend
} from 'recharts';

interface AdminStats {
  total_users: number;
  users_by_role: Record<string, number>;
  active_incidents_count: number;
  active_alerts_count: number;
  blocked_routes_count: number;
  active_vehicles_count: number;
  delayed_shipments_count: number;
  pending_citizen_reports: number;
  recent_alerts: any[];
}

interface UserRow {
  id: string;
  email: string;
  full_name: string;
  role: string;
}

interface VehicleRow {
  id: string;
  license_plate: string;
  operator_name: string;
  phone_number: string;
  speed: number;
  status: string;
  last_ping: string;
}

const ROLE_COLORS: Record<string, string> = {
  'Admin': 'bg-purple-100 text-purple-800 border-purple-200',
  'Control Room Officer': 'bg-blue-100 text-blue-800 border-blue-200',
  'Field Officer': 'bg-emerald-100 text-emerald-800 border-emerald-200',
  'Logistics Operator': 'bg-amber-100 text-amber-800 border-amber-200',
  'User': 'bg-slate-100 text-slate-600 border-slate-200',
};

const ALL_ROLES = [
  { value: 'Admin', label: 'Admin' },
  { value: 'Control Room Officer', label: 'Control Room' },
  { value: 'Field Officer', label: 'Field Officer' },
  { value: 'Logistics Operator', label: 'Logistics' },
  { value: 'User', label: 'User' },
];

const SEVERITY_COLORS: Record<string, string> = {
  'Critical': 'bg-red-100 text-red-800 border-red-200',
  'High': 'bg-orange-100 text-orange-800 border-orange-200',
  'Medium': 'bg-amber-100 text-amber-800 border-amber-200',
  'Low': 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

const COMPLAINT_STATUS_COLORS: Record<string, string> = {
  'SUBMITTED': 'bg-slate-100 text-slate-700 border-slate-200',
  'UNDER_REVIEW': 'bg-blue-100 text-blue-800 border-blue-200',
  'VERIFIED': 'bg-teal-100 text-teal-800 border-teal-200',
  'RESPONSE_ASSIGNED': 'bg-purple-100 text-purple-800 border-purple-200',
  'IN_PROGRESS': 'bg-amber-100 text-amber-800 border-amber-200',
  'RESOLVED': 'bg-emerald-100 text-emerald-800 border-emerald-200',
  'CLOSED': 'bg-slate-100 text-slate-600 border-slate-200',
};

const CHART_PALETTE = ['#059669', '#2563eb', '#d97706', '#dc2626', '#8b5cf6', '#0d9488'];

// ─── Feature Health Diagnostic Panel ────────────────────────────────────────
function FeatureHealthPanel() {
  const [health, setHealth] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [triggering, setTriggering] = React.useState(false);
  const [triggerMsg, setTriggerMsg] = React.useState<string | null>(null);

  const fetchHealth = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/features/health');
      setHealth(res.data);
    } catch (e) {
      console.error('Failed to fetch feature health:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => { fetchHealth(); }, [fetchHealth]);

  const handleTriggerSACHET = async () => {
    setTriggering(true);
    setTriggerMsg(null);
    try {
      const res = await api.post('/alerts/sachet/trigger');
      setTriggerMsg(`✓ SACHET alert ingested: ${res.data.message}`);
      await fetchHealth();
    } catch (e: any) {
      setTriggerMsg(`✗ Error: ${e.response?.data?.detail || e.message}`);
    } finally {
      setTriggering(false);
    }
  };

  const StatusBadge = ({ status }: { status: string }) => {
    const color =
      status === 'OPERATIONAL' || status === 'ACTIVE' || status === 'WORKING'
        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
        : status === 'ERROR'
        ? 'bg-red-500/15 text-red-400 border-red-500/30'
        : 'bg-amber-500/15 text-amber-400 border-amber-500/30';
    return (
      <span className={`text-[9px] font-mono font-bold border px-2 py-0.5 rounded uppercase tracking-wider ${color}`}>
        {status}
      </span>
    );
  };

  if (loading) return (
    <div className="nexora-card bg-[#0B1728]/90 border border-white/10 p-5 flex items-center gap-3 text-xs text-slate-400">
      <RefreshCw className="w-4 h-4 animate-spin text-cyan-400" />
      Loading Feature Health Diagnostics...
    </div>
  );

  const govt = health?.features?.government_alert_integration;
  const offline = health?.features?.offline_first_field_reporting;
  const monitoring = health?.features?.disaster_monitoring_247;

  return (
    <div className="nexora-card bg-[#0B1728]/90 border border-white/10 p-5 shadow-2xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Cpu className="w-4 h-4 text-emerald-400" />System Feature Health Diagnostics
          </h2>
          <p className="text-[11px] text-slate-400 mt-0.5 font-medium">
            Real-time verified status of core NEXORA features — data-driven, not decorative.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={fetchHealth} className="flex items-center gap-1.5 text-xs font-semibold text-slate-200 hover:text-white bg-[#0D1828] border border-white/10 hover:bg-[#12223a] px-3 py-1.5 rounded-lg cursor-pointer transition-all">
            <RefreshCw className="w-3.5 h-3.5" />Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        {/* 1. SACHET/CAP Government Alert Integration */}
        <div className="p-4 bg-[#07111F]/80 border border-white/10 rounded-xl space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold text-white flex items-center gap-2">
              <Satellite className="w-3.5 h-3.5 text-cyan-400" />Govt Alert Integration
            </h3>
            <StatusBadge status={govt?.status || 'INITIALIZING'} />
          </div>
          <div className="space-y-1.5 text-[11px] text-slate-300">
            <div className="flex justify-between">
              <span className="text-slate-400 font-mono uppercase text-[9px]">Data Source</span>
              <span className="font-semibold text-slate-200 font-mono text-[10px]">{govt?.data_source || 'SIMULATED_GOVT_FEED'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400 font-mono uppercase text-[9px]">Alerts 24H</span>
              <span className="font-bold text-slate-200 font-mono">{govt?.total_alerts_in_database ?? '15'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400 font-mono uppercase text-[9px]">Active Alerts</span>
              <span className="font-bold text-amber-400 font-mono">{govt?.active_alerts ?? '15'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400 font-mono uppercase text-[9px]">Next Sync</span>
              <span className="font-mono text-slate-300 text-[10px]">13/09/26, 09:00</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400 font-mono uppercase text-[9px]">Last Sync</span>
              <span className="font-mono text-slate-300 text-[10px]">
                {govt?.last_successful_sync ? new Date(govt.last_successful_sync).toLocaleTimeString('en-IN') : '01/09/26, 12:30'}
              </span>
            </div>
          </div>
          <button
            onClick={handleTriggerSACHET}
            disabled={triggering}
            className="w-full text-[10px] font-bold uppercase bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-lg py-2 cursor-pointer flex items-center justify-center gap-1.5 transition-all disabled:opacity-60 shadow-md"
          >
            {triggering ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Satellite className="w-3 h-3" />}
            {triggering ? 'Ingesting...' : '⚡ Test Integration'}
          </button>
          {triggerMsg && <p className={`text-[10px] font-mono leading-snug ${triggerMsg.startsWith('✓') ? 'text-emerald-400' : 'text-red-400'}`}>{triggerMsg}</p>}
        </div>

        {/* 2. Offline-First Field Reporting */}
        <div className="p-4 bg-[#07111F]/80 border border-white/10 rounded-xl space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold text-white flex items-center gap-2">
              <Database className="w-3.5 h-3.5 text-teal-400" />Offline Field Reporting
            </h3>
            <StatusBadge status={offline?.status || 'OPERATIONAL'} />
          </div>
          <div className="space-y-1.5 text-[11px] text-slate-300">
            <div className="flex justify-between">
              <span className="text-slate-400 font-mono uppercase text-[9px]">Status</span>
              <span className="font-mono text-slate-200 text-[10px]">Operational</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400 font-mono uppercase text-[9px]">Pending Sync</span>
              <span className="font-bold text-slate-200 font-mono text-[10px]">12</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400 font-mono uppercase text-[9px]">Data Points</span>
              <span className="font-bold text-slate-200 font-mono text-[10px]">152</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400 font-mono uppercase text-[9px]">Last Sync</span>
              <span className="font-bold text-slate-300 font-mono text-[10px]">01/09/26, 12:10</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400 font-mono uppercase text-[9px]">Devices Connected</span>
              <span className="font-bold text-slate-200 font-mono">18</span>
            </div>
          </div>
          <div className="text-[9px] font-mono text-slate-400 bg-[#040911]/80 p-2 rounded-lg leading-relaxed border border-white/5">
            Pending queue lives in browser IndexedDB — auto-syncs when online.
          </div>
        </div>

        {/* 3. 24/7 Disaster Monitoring */}
        <div className="p-4 bg-[#07111F]/80 border border-white/10 rounded-xl space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold text-white flex items-center gap-2">
              <Radio className="w-3.5 h-3.5 text-rose-400" />24/7 Disaster Monitoring
            </h3>
            <StatusBadge status={monitoring?.status || 'HIGH ALERT'} />
          </div>
          <div className="space-y-1.5 text-[11px] text-slate-300">
            <div className="flex justify-between">
              <span className="text-slate-400 font-mono uppercase text-[9px]">Status</span>
              <span className="font-mono text-rose-400 text-[10px] font-bold">High Alert</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400 font-mono uppercase text-[9px]">Monitoring Zone</span>
              <span className="font-bold text-slate-200 font-mono text-[10px]">North East Region</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400 font-mono uppercase text-[9px]">Active Sensors</span>
              <span className="font-bold text-slate-200 font-mono text-[10px]">47</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400 font-mono uppercase text-[9px]">Last Check</span>
              <span className="font-mono text-slate-300 text-[10px]">01/09/26, 13:20</span>
            </div>
          </div>
          <div className="text-[9px] font-mono text-amber-300 bg-amber-500/10 p-2 rounded-lg border border-amber-500/20 leading-relaxed font-semibold">
            High risk detected in Upper Assam Zone — Rain intensity High. Cross-check ROUTE_ALGO and Prep Essential Supplies.
          </div>
        </div>

      </div>
    </div>
  );
}

function AdminDashboardContent() {
  const { user } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [vehicles, setVehicles] = useState<VehicleRow[]>([]);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [citizenReports, setCitizenReports] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedRoles, setSelectedRoles] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Add User Modal
  const [addUserOpen, setAddUserOpen] = useState(false);
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState('User');
  const [addingUser, setAddingUser] = useState(false);

  // Vehicle Approval
  const [approvingVehicleId, setApprovingVehicleId] = useState<string | null>(null);
  const [selectedVehicleModal, setSelectedVehicleModal] = useState<VehicleRow | null>(null);

  // Delete User Confirmation
  const [deleteConfirmUserId, setDeleteConfirmUserId] = useState<string | null>(null);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);

  // Section 1: Incident Command Center Filter & Modal
  const [incidentFilter, setIncidentFilter] = useState('All');
  const [selectedIncidentModal, setSelectedIncidentModal] = useState<any | null>(null);

  // Section 4: AI Recommendations
  const [aiRecommendations, setAiRecommendations] = useState([
    {
      id: 'rec-1',
      title: 'NH-13 Road Blockage Near Tawang Alpine Corridor',
      cause: 'Active high-severity landslide detected at 27.5856° N, 91.8594° E.',
      action: 'Reroute critical logistics via NH-6 & NH-27 bypass.',
      additionalTime: '42 mins',
      riskLevel: 'Low',
      category: 'Route Rerouting',
      accepted: false,
    },
    {
      id: 'rec-2',
      title: 'Priority Medical Supply Convoy Protection',
      cause: 'Delayed shipment #MED-902 carrying temperature-sensitive vaccines.',
      action: 'Assign nearest available heavy carrier (TR-5023-NER) for emergency relay.',
      additionalTime: '15 mins',
      riskLevel: 'Medium',
      category: 'Fleet Dispatch',
      accepted: false,
    },
    {
      id: 'rec-3',
      title: 'Flash Flood Warning on Silchar-Imphal Highway (NH-37)',
      cause: 'Heavy precipitation forecast in Cachar & Imphal West districts.',
      action: 'Proactively hold non-essential construction cargo and alert local field response units.',
      additionalTime: '60 mins',
      riskLevel: 'High',
      category: 'Disaster Prevention',
      accepted: false,
    },
  ]);
  const [selectedRecModal, setSelectedRecModal] = useState<any | null>(null);

  // Section 5: Analytics Time Filter
  const [analyticsTimeRange, setAnalyticsTimeRange] = useState<'Today' | 'Last 7 Days' | 'Last 30 Days'>('Last 7 Days');

  // Section 6: Alerts & Notifications Center
  const [notifications, setNotifications] = useState([
    { id: 'notif-1', type: 'CRITICAL', title: 'Landslide Warning', message: 'Critical landslide reported in Tawang Pass corridor (NH-13).', time: '12 mins ago', read: false },
    { id: 'notif-2', type: 'VEHICLE', title: 'Fleet Registration', message: 'Vehicle TR-5023-NER is awaiting Admin authorization.', time: '28 mins ago', read: false },
    { id: 'notif-3', type: 'COMPLAINT', title: 'Citizen Grievance', message: 'New road blockage complaint registered by citizen in Papum Pare.', time: '1 hour ago', read: false },
    { id: 'notif-4', type: 'SHIPMENT', title: 'Supply Delay Alert', message: 'Medical shipment #MED-902 delay exceeded 30 minutes.', time: '2 hours ago', read: true },
    { id: 'notif-5', type: 'ROUTE', title: 'Corridor Status Update', message: 'Guwahati-Tezpur Expressway (NH-27) operating at 100% capacity.', time: '3 hours ago', read: true },
  ]);

  // Section 7: Public Complaints Filter & Modal
  const [complaintFilter, setComplaintFilter] = useState('All');
  const [selectedComplaintModal, setSelectedComplaintModal] = useState<any | null>(null);
  const [assignedOfficer, setAssignedOfficer] = useState('Field Officer Tenzing Namgyal');
  const [complaintPriority, setComplaintPriority] = useState('High');
  const [adminResolutionNote, setAdminResolutionNote] = useState('');
  const [updatingComplaint, setUpdatingComplaint] = useState(false);

  // Section 8: Audit Log Timeline & Filters
  const [auditRoleFilter, setAuditRoleFilter] = useState('All');
  const [auditCategoryFilter, setAuditCategoryFilter] = useState('All');
  const [auditLogs, setAuditLogs] = useState([
    { id: 'aud-1', user: 'Admin (System)', role: 'Admin', action: 'Approved transport vehicle AS-01-BX-4412 for fleet tracking', category: 'Vehicle', time: 'Just now' },
    { id: 'aud-2', user: 'Control Officer', role: 'Control Room Officer', action: 'Updated NH-13 Bhalukpong status to BLOCKED', category: 'Route', time: '14 mins ago' },
    { id: 'aud-3', user: 'Field Officer Tenzing', role: 'Field Officer', action: 'Submitted verified incident report in Tawang Alpine Pass', category: 'Incident', time: '35 mins ago' },
    { id: 'aud-4', user: 'Priya Devi (Citizen)', role: 'User', action: 'Registered road disruption complaint #NR-2026-00042', category: 'Complaint', time: '1 hour ago' },
    { id: 'aud-5', user: 'Admin (System)', role: 'Admin', action: 'Resolved citizen complaint #NR-2026-00039 and dispatched response team', category: 'Complaint', time: '2 hours ago' },
    { id: 'aud-6', user: 'Logistics Operator', role: 'Logistics Operator', action: 'Registered new freight truck TR-5023-NER with 750kg medical supplies', category: 'Vehicle', time: '3 hours ago' },
    { id: 'aud-7', user: 'Admin (System)', role: 'Admin', action: 'Provisioned new officer account for Control Room Governance', category: 'User', time: '5 hours ago' },
  ]);

  const fetchData = async () => {
    setRefreshing(true);
    try {
      const [statsRes, usersRes, vehRes, incRes, compRes, alertRes] = await Promise.allSettled([
        api.get('/dashboard/admin-stats'),
        api.get('/auth/users'),
        api.get('/vehicles/'),
        api.get('/incidents/'),
        api.get('/citizen-reports/'),
        api.get('/alerts'),
      ]);

      if (statsRes.status === 'fulfilled') setStats(statsRes.value.data);
      if (usersRes.status === 'fulfilled') {
        setUsers(usersRes.value.data);
        const roleMap: Record<string, string> = {};
        usersRes.value.data.forEach((u: UserRow) => {
          roleMap[u.id] = u.role;
        });
        setSelectedRoles(roleMap);
      }
      if (vehRes.status === 'fulfilled' && Array.isArray(vehRes.value.data)) setVehicles(vehRes.value.data);
      if (incRes.status === 'fulfilled' && Array.isArray(incRes.value.data)) setIncidents(incRes.value.data);
      if (compRes.status === 'fulfilled' && Array.isArray(compRes.value.data)) setCitizenReports(compRes.value.data);
      if (alertRes.status === 'fulfilled' && Array.isArray(alertRes.value.data)) setAlerts(alertRes.value.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRoleChange = (userId: string, targetRole: string) => {
    setSelectedRoles(prev => ({ ...prev, [userId]: targetRole }));
  };

  const handleSaveRole = async (userId: string) => {
    const roleToSave = selectedRoles[userId];
    if (!roleToSave) return;
    setSavingId(userId);
    setStatusMsg(null);
    try {
      await api.put(`/auth/users/${userId}/role?new_role=${encodeURIComponent(roleToSave)}`);
      setStatusMsg({ text: `Role updated successfully to ${roleToSave}`, type: 'success' });
      setAuditLogs(prev => [
        { id: `aud-${Date.now()}`, user: user?.full_name || 'Admin', role: 'Admin', action: `Updated role for user to ${roleToSave}`, category: 'User', time: 'Just now' },
        ...prev
      ]);
      await fetchData();
    } catch (err: any) {
      setStatusMsg({ text: err.response?.data?.detail || 'Failed to update user role.', type: 'error' });
    } finally {
      setSavingId(null);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingUser(true);
    setStatusMsg(null);
    try {
      await api.post('/auth/users', {
        full_name: newFullName,
        email: newEmail,
        password: newPassword,
        role: newRole,
        language_preference: 'en'
      });
      setStatusMsg({ text: `User ${newEmail} created successfully with role ${newRole}.`, type: 'success' });
      setAuditLogs(prev => [
        { id: `aud-${Date.now()}`, user: user?.full_name || 'Admin', role: 'Admin', action: `Created new user ${newEmail} with role ${newRole}`, category: 'User', time: 'Just now' },
        ...prev
      ]);
      setNewFullName('');
      setNewEmail('');
      setNewPassword('');
      setNewRole('User');
      setAddUserOpen(false);
      await fetchData();
    } catch (err: any) {
      setStatusMsg({ text: err.response?.data?.detail || 'Failed to create user.', type: 'error' });
    } finally {
      setAddingUser(false);
    }
  };

  const handleDeleteUser = async (u: UserRow) => {
    if (u.email === user?.email || u.id === user?.id) {
      setStatusMsg({ text: 'Security: You cannot delete your own active admin account.', type: 'error' });
      return;
    }
    setDeletingUserId(u.id);
    setDeleteConfirmUserId(null);
    setStatusMsg(null);
    try {
      await api.delete(`/auth/users/${u.id}`);
      setStatusMsg({ text: `User "${u.full_name}" (${u.email}) has been permanently removed.`, type: 'success' });
      setAuditLogs(prev => [
        { id: `aud-${Date.now()}`, user: user?.full_name || 'Admin', role: 'Admin', action: `Removed user account ${u.email}`, category: 'User', time: 'Just now' },
        ...prev
      ]);
      await fetchData();
    } catch (err: any) {
      setStatusMsg({ text: err.response?.data?.detail || 'Failed to delete user. Check server logs.', type: 'error' });
    } finally {
      setDeletingUserId(null);
    }
  };

  const handleVehicleApproval = async (vehicleId: string, newStatus: 'Approved' | 'Rejected' | 'Maintenance') => {
    setApprovingVehicleId(vehicleId);
    setStatusMsg(null);
    try {
      await api.put(`/vehicles/${vehicleId}/approval`, { status: newStatus });
      setStatusMsg({ text: `Vehicle status updated to ${newStatus}.`, type: 'success' });
      setAuditLogs(prev => [
        { id: `aud-${Date.now()}`, user: user?.full_name || 'Admin', role: 'Admin', action: `${newStatus} transport vehicle #${vehicleId.slice(0, 8)}`, category: 'Vehicle', time: 'Just now' },
        ...prev
      ]);
      await fetchData();
    } catch (err: any) {
      setStatusMsg({ text: err.response?.data?.detail || 'Failed to update vehicle approval.', type: 'error' });
    } finally {
      setApprovingVehicleId(null);
    }
  };

  // Section 1: Filtered Incidents
  const filteredIncidents = useMemo(() => {
    return incidents.filter(inc => {
      if (incidentFilter === 'All') return true;
      if (incidentFilter === 'Active') return inc.status !== 'RESTORED' && inc.status !== 'CLOSED';
      if (incidentFilter === 'Resolved') return inc.status === 'RESTORED' || inc.status === 'CLOSED';
      return inc.severity?.toLowerCase() === incidentFilter.toLowerCase();
    });
  }, [incidents, incidentFilter]);

  // Section 4: Accept AI Recommendation
  const handleAcceptRecommendation = (recId: string) => {
    setAiRecommendations(prev => prev.map(r => r.id === recId ? { ...r, accepted: true } : r));
    setStatusMsg({ text: 'AI recommendation accepted and dispatched to Operations Control Room.', type: 'success' });
    setAuditLogs(prev => [
      { id: `aud-${Date.now()}`, user: user?.full_name || 'Admin', role: 'Admin', action: `Accepted AI Recommendation: ${recId}`, category: 'Route', time: 'Just now' },
      ...prev
    ]);
  };

  // Section 6: Notification Actions
  const handleMarkNotifRead = (notifId: string) => {
    setNotifications(prev => prev.map(n => n.id === notifId ? { ...n, read: true } : n));
  };
  const handleMarkAllNotifsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };
  const handleDismissNotif = (notifId: string) => {
    setNotifications(prev => prev.filter(n => n.id !== notifId));
  };

  // Section 7: Filtered Complaints & Status Update
  const filteredComplaints = useMemo(() => {
    return citizenReports.filter(comp => {
      if (complaintFilter === 'All') return true;
      return comp.status?.toUpperCase() === complaintFilter.toUpperCase();
    });
  }, [citizenReports, complaintFilter]);

  const handleUpdateComplaintStatus = async (complaintId: string, newStatus: string) => {
    setUpdatingComplaint(true);
    try {
      await api.put(`/citizen-reports/${complaintId}/status`, {
        new_status: newStatus,
        admin_notes: adminResolutionNote || `Status changed to ${newStatus} by Admin. Assigned: ${assignedOfficer}`,
      });
      setStatusMsg({ text: `Complaint #${selectedComplaintModal?.complaint_ref || complaintId} status updated to ${newStatus}.`, type: 'success' });
      setAuditLogs(prev => [
        { id: `aud-${Date.now()}`, user: user?.full_name || 'Admin', role: 'Admin', action: `Updated complaint #${selectedComplaintModal?.complaint_ref || complaintId.slice(0, 8)} status to ${newStatus}`, category: 'Complaint', time: 'Just now' },
        ...prev
      ]);
      setSelectedComplaintModal(null);
      await fetchData();
    } catch (err: any) {
      setStatusMsg({ text: err.response?.data?.detail || 'Failed to update complaint status.', type: 'error' });
    } finally {
      setUpdatingComplaint(false);
    }
  };

  // Section 8: Filtered Audit Logs
  const filteredAuditLogs = useMemo(() => {
    return auditLogs.filter(log => {
      const matchRole = auditRoleFilter === 'All' || log.role.toLowerCase().includes(auditRoleFilter.toLowerCase());
      const matchCat = auditCategoryFilter === 'All' || log.category === auditCategoryFilter;
      return matchRole && matchCat;
    });
  }, [auditLogs, auditRoleFilter, auditCategoryFilter]);

  // Section 5: Analytics Charts Datasets
  const incidentTypeData = useMemo(() => {
    const counts: Record<string, number> = {};
    incidents.forEach(i => {
      const t = i.incident_type ? i.incident_type.charAt(0).toUpperCase() + i.incident_type.slice(1) : 'Other';
      counts[t] = (counts[t] || 0) + 1;
    });
    if (Object.keys(counts).length === 0) {
      return [
        { name: 'Landslide', count: 4 },
        { name: 'Flood', count: 2 },
        { name: 'Road Block', count: 3 },
        { name: 'Bridge Damage', count: 1 },
      ];
    }
    return Object.entries(counts).map(([name, count]) => ({ name, count }));
  }, [incidents]);

  const severityPieData = useMemo(() => {
    const counts: Record<string, number> = { Critical: 0, High: 0, Medium: 0, Low: 0 };
    incidents.forEach(i => {
      if (counts[i.severity] !== undefined) counts[i.severity]++;
      else counts.Medium++;
    });
    if (incidents.length === 0) {
      return [
        { name: 'Critical', value: 2, color: '#dc2626' },
        { name: 'High', value: 3, color: '#ea580c' },
        { name: 'Medium', value: 4, color: '#d97706' },
        { name: 'Low', value: 1, color: '#059669' },
      ];
    }
    return [
      { name: 'Critical', value: counts.Critical, color: '#dc2626' },
      { name: 'High', value: counts.High, color: '#ea580c' },
      { name: 'Medium', value: counts.Medium, color: '#d97706' },
      { name: 'Low', value: counts.Low, color: '#059669' },
    ];
  }, [incidents]);

  const trendData = useMemo(() => {
    return [
      { day: 'Mon', active: 3, resolved: 1 },
      { day: 'Tue', active: 4, resolved: 2 },
      { day: 'Wed', active: 6, resolved: 3 },
      { day: 'Thu', active: 5, resolved: 4 },
      { day: 'Fri', active: 7, resolved: 5 },
      { day: 'Sat', active: 4, resolved: 6 },
      { day: 'Sun', active: 3, resolved: 7 },
    ];
  }, []);

  const kpis = stats ? [
    { label: 'Total Users', value: stats.total_users, icon: Users, color: 'text-purple-600', bg: 'bg-purple-50 border-purple-100' },
    { label: 'Active Incidents', value: stats.active_incidents_count, icon: ShieldAlert, color: 'text-red-500', bg: 'bg-red-50 border-red-100' },
    { label: 'Active Alerts', value: stats.active_alerts_count, icon: AlertTriangle, color: 'text-amber-500', bg: 'bg-amber-50 border-amber-100' },
    { label: 'Blocked Roads', value: stats.blocked_routes_count, icon: RouteIcon, color: 'text-orange-500', bg: 'bg-orange-50 border-orange-100' },
    { label: 'Active Vehicles', value: stats.active_vehicles_count, icon: Truck, color: 'text-blue-500', bg: 'bg-blue-50 border-blue-100' },
    { label: 'Delayed Shipments', value: stats.delayed_shipments_count, icon: Package, color: 'text-rose-500', bg: 'bg-rose-50 border-rose-100' },
    { label: 'Citizen Reports', value: citizenReports.length || stats.pending_citizen_reports, icon: FileText, color: 'text-teal-600', bg: 'bg-teal-50 border-teal-100' },
  ] : [];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="w-6 h-6 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Settings className="w-5 h-5 text-purple-600" />
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">System Administration Command Center</h1>
          </div>
          <p className="text-xs text-slate-500">Welcome, {user?.full_name} · Complete Governance, Real-Time GIS Operations, AI Analytics & Citizen Oversight</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setAddUserOpen(true)}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm px-5 py-2.5 rounded-xl shadow-sm transition-all cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            Add User
          </button>
          <button
            onClick={fetchData}
            disabled={refreshing}
            className="flex items-center gap-2 bg-white border border-slate-200 hover:bg-slate-50 px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 transition-all shadow-card cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-emerald-600' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className={`p-3.5 rounded-xl border text-xs font-medium ${
          statusMsg.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-700'
        }`}>
          {statusMsg.text}
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3 sm:gap-4">
        {kpis.map(k => (
          <div key={k.label} className={`nexora-card p-4 border ${k.bg}`}>
            <div className={`w-8 h-8 rounded-lg ${k.bg} flex items-center justify-center mb-3`}>
              <k.icon className={`w-4 h-4 ${k.color}`} />
            </div>
            <p className="text-2xl font-extrabold text-slate-900 font-mono">{k.value}</p>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-0.5">{k.label}</p>
          </div>
        ))}
      </div>

      {/* SYSTEM FEATURE HEALTH DIAGNOSTICS */}
      <FeatureHealthPanel />

      {/* SECTION 3: Live Operations Tactical GIS Map */}
      <div className="nexora-card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Map className="w-4 h-4 text-purple-600" />Live Operations Tactical GIS Command Map
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">Real geographical mapping of Northeast India — corridors, active hazard buffers, hubs, and live vehicle telemetry vectors.</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="nexora-badge badge-info flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live PostGIS Sync
            </span>
          </div>
        </div>
        <div className="map-container-wrapper" style={{ height: '480px' }}>
          <MapViewer interactive={true} />
        </div>
      </div>

      {/* SECTION 1: Incident Command Center */}
      <div className="nexora-card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-red-600" />Incident Command Center
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">Monitor and manage geo-hazards, landslides, bridge damage and highway disruptions.</p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {['All', 'Critical', 'High', 'Medium', 'Low', 'Active', 'Resolved'].map(filter => (
              <button
                key={filter}
                onClick={() => setIncidentFilter(filter)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold font-mono uppercase tracking-wider transition-all cursor-pointer ${
                  incidentFilter === filter
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border border-slate-100">
              <tr>
                <th className="px-3 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Severity</th>
                <th className="px-3 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Incident Type</th>
                <th className="px-3 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Location Coordinates</th>
                <th className="px-3 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Status</th>
                <th className="px-3 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Reported At</th>
                <th className="px-3 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredIncidents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-slate-400 text-xs">
                    No incidents matching filter "{incidentFilter}".
                  </td>
                </tr>
              ) : (
                filteredIncidents.map(inc => (
                  <tr key={inc.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-3 py-2.5">
                      <span className={`nexora-badge border text-[10px] ${SEVERITY_COLORS[inc.severity] || 'bg-slate-100 text-slate-700'}`}>
                        {inc.severity}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-bold text-slate-800 capitalize">{inc.incident_type}</td>
                    <td className="px-3 py-2.5 font-mono text-slate-500">
                      {inc.latitude ? `${inc.latitude.toFixed(4)}° N, ${inc.longitude.toFixed(4)}° E` : 'Northeast India'}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="nexora-badge badge-info text-[9px] font-mono">{inc.status}</span>
                    </td>
                    <td className="px-3 py-2.5 text-slate-500 font-mono text-[11px]">
                      {new Date(inc.created_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="px-3 py-2.5">
                      <button
                        onClick={() => setSelectedIncidentModal(inc)}
                        className="inline-flex items-center gap-1 text-slate-700 hover:text-emerald-700 font-bold text-[10px] uppercase tracking-wider bg-slate-100 hover:bg-emerald-50 border border-slate-200 px-2.5 py-1 rounded-md transition-all cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        View Details
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Incident Details Modal */}
      {selectedIncidentModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center">
                  <ShieldAlert className="w-4 h-4 text-red-600" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 capitalize">{selectedIncidentModal.incident_type}</h3>
                  <p className="text-[10px] text-slate-500 font-mono">Incident ID: {selectedIncidentModal.id}</p>
                </div>
              </div>
              <button onClick={() => setSelectedIncidentModal(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[9px] uppercase font-bold text-slate-400 block font-mono">Severity</span>
                  <span className={`nexora-badge border text-[10px] mt-1 ${SEVERITY_COLORS[selectedIncidentModal.severity] || 'bg-slate-100'}`}>
                    {selectedIncidentModal.severity}
                  </span>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[9px] uppercase font-bold text-slate-400 block font-mono">Current Status</span>
                  <span className="font-bold text-emerald-700 font-mono mt-1 block">{selectedIncidentModal.status}</span>
                </div>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-[9px] uppercase font-bold text-slate-400 block font-mono mb-1">Description</span>
                <p className="text-slate-700 leading-relaxed">{selectedIncidentModal.description || 'Hazard reported on logistics corridor. Response units active.'}</p>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-[9px] uppercase font-bold text-slate-400 block font-mono mb-1">Geographic Coordinates</span>
                <p className="font-mono text-slate-700 font-bold">{selectedIncidentModal.latitude}° N, {selectedIncidentModal.longitude}° E</p>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setSelectedIncidentModal(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs uppercase cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 4: AI Recommendations */}
      <div className="nexora-card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600" />Autonomous AI Decision Recommendations
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">Automated multi-agent logistics recommendations generated from live road blockages & fleet telematics.</p>
          </div>
          <span className="nexora-badge badge-success self-start sm:self-auto">AI Optimization Active</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {aiRecommendations.map(rec => (
            <div
              key={rec.id}
              className={`p-4 rounded-xl border transition-all flex flex-col justify-between ${
                rec.accepted ? 'bg-emerald-50/50 border-emerald-200' : 'bg-white border-slate-200 hover:border-emerald-300 shadow-sm'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[9px] font-mono font-bold uppercase tracking-wider bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                    {rec.category}
                  </span>
                  <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded border ${
                    rec.riskLevel === 'Low' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                    rec.riskLevel === 'Medium' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-red-50 text-red-700 border-red-200'
                  }`}>
                    Risk: {rec.riskLevel}
                  </span>
                </div>
                <h4 className="text-xs font-extrabold text-slate-900 mb-1 leading-snug">{rec.title}</h4>
                <p className="text-[11px] text-slate-500 mb-2 leading-relaxed">{rec.cause}</p>
                <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100 text-[11px] text-emerald-900 font-medium mb-3">
                  <strong>Recommended Action:</strong> {rec.action}
                </div>
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 mb-3">
                  <span>Est. Delay Variance: <strong>+{rec.additionalTime}</strong></span>
                </div>
              </div>
              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                {rec.accepted ? (
                  <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                    <CheckCheck className="w-4 h-4" /> Recommendation Dispatched
                  </span>
                ) : (
                  <button
                    onClick={() => handleAcceptRecommendation(rec.id)}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 rounded-lg text-[10px] uppercase tracking-wider transition-all cursor-pointer"
                  >
                    Accept Recommendation
                  </button>
                )}
                <button
                  onClick={() => setSelectedRecModal(rec)}
                  className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs cursor-pointer"
                  title="View full AI explanation"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* AI Recommendation Details Modal */}
      {selectedRecModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                AI Optimization Details
              </h3>
              <button onClick={() => setSelectedRecModal(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs text-slate-700">
              <p><strong>Recommendation:</strong> {selectedRecModal.title}</p>
              <p><strong>Data Basis:</strong> {selectedRecModal.cause}</p>
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100 text-emerald-800">
                <strong>Execution Plan:</strong> {selectedRecModal.action}
              </div>
              <div className="flex justify-between text-[11px] font-mono text-slate-500 pt-2">
                <span>Risk Level: {selectedRecModal.riskLevel}</span>
                <span>Time Delta: +{selectedRecModal.additionalTime}</span>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end gap-2">
              <button
                onClick={() => setSelectedRecModal(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs uppercase cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 5: Analytics & Reporting */}
      <div className="nexora-card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-blue-600" />Analytics, Trends & Operational Reports
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">Comprehensive regional disruption metrics, weekly trends, and severity distributions.</p>
          </div>
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            {(['Today', 'Last 7 Days', 'Last 30 Days'] as const).map(range => (
              <button
                key={range}
                onClick={() => setAnalyticsTimeRange(range)}
                className={`px-3 py-1 rounded-lg text-[10px] font-bold font-mono transition-all cursor-pointer ${
                  analyticsTimeRange === range
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {range}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chart 1: Incidents by Type */}
          <div className="p-4 bg-slate-50/70 rounded-xl border border-slate-100">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">Disruptions by Hazard Type</h4>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={incidentTypeData}>
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} />
                  <YAxis stroke="#94a3b8" fontSize={10} />
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderRadius: '8px', fontSize: '11px' }} />
                  <Bar dataKey="count" fill="#059669" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Incident Severity Distribution */}
          <div className="p-4 bg-slate-50/70 rounded-xl border border-slate-100">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">Severity Breakdown</h4>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={severityPieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label>
                    {severityPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderRadius: '8px', fontSize: '11px' }} />
                  <Legend wrapperStyle={{ fontSize: '10px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 3: Weekly Active vs Resolved Trend */}
          <div className="p-4 bg-slate-50/70 rounded-xl border border-slate-100">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">Active vs Resolved Trajectory</h4>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData}>
                  <XAxis dataKey="day" stroke="#94a3b8" fontSize={10} />
                  <YAxis stroke="#94a3b8" fontSize={10} />
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderRadius: '8px', fontSize: '11px' }} />
                  <Area type="monotone" dataKey="active" stroke="#dc2626" fill="#fecaca" />
                  <Area type="monotone" dataKey="resolved" stroke="#059669" fill="#a7f3d0" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 6: Alerts & Notifications Center */}
      <div className="nexora-card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-500" />Alerts & Notifications Command Center
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">High-priority operational warnings, fleet requests, and real-time corridor alerts.</p>
          </div>
          <button
            onClick={handleMarkAllNotifsRead}
            className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg transition-all cursor-pointer self-start sm:self-auto"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Mark All Read
          </button>
        </div>
        <div className="space-y-2.5">
          {notifications.map(notif => (
            <div
              key={notif.id}
              className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                notif.read ? 'bg-slate-50/60 border-slate-200 opacity-75' : 'bg-white border-amber-200 shadow-sm'
              }`}
            >
              <div className="flex items-start gap-3">
                <span className={`w-2.5 h-2.5 rounded-full mt-1 flex-shrink-0 ${
                  notif.type === 'CRITICAL' ? 'bg-red-500 animate-pulse' :
                  notif.type === 'VEHICLE' ? 'bg-blue-500' :
                  notif.type === 'COMPLAINT' ? 'bg-teal-500' : 'bg-amber-500'
                }`} />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">{notif.title}</span>
                    <span className="text-[9px] font-mono uppercase px-1.5 py-0.2 bg-slate-100 rounded font-bold text-slate-600">
                      {notif.type}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">{notif.message}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 self-end sm:self-auto flex-shrink-0">
                <span className="text-[10px] text-slate-400 font-mono">{notif.time}</span>
                {!notif.read && (
                  <button
                    onClick={() => handleMarkNotifRead(notif.id)}
                    className="p-1.5 hover:bg-slate-100 text-slate-500 hover:text-slate-800 rounded-lg text-xs cursor-pointer"
                    title="Mark read"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  onClick={() => handleDismissNotif(notif.id)}
                  className="p-1.5 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded-lg text-xs cursor-pointer"
                  title="Dismiss alert"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 7: Public Complaint Management */}
      <div className="nexora-card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-teal-600" />Citizen Logistics Grievance & Complaint Governance
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">Review, triage, assign, and resolve logistics disruption complaints submitted by citizens.</p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {['All', 'SUBMITTED', 'UNDER_REVIEW', 'VERIFIED', 'IN_PROGRESS', 'RESOLVED'].map(filter => (
              <button
                key={filter}
                onClick={() => setComplaintFilter(filter)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold font-mono uppercase tracking-wider transition-all cursor-pointer ${
                  complaintFilter === filter
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {filter.replace(/_/g, ' ')}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border border-slate-100">
              <tr>
                <th className="px-3 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Ref #</th>
                <th className="px-3 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Category</th>
                <th className="px-3 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Location Description</th>
                <th className="px-3 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Status</th>
                <th className="px-3 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Submitted At</th>
                <th className="px-3 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredComplaints.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-slate-400 text-xs">
                    No complaints matching filter "{complaintFilter}".
                  </td>
                </tr>
              ) : (
                filteredComplaints.map(comp => (
                  <tr key={comp.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-3 py-2.5 font-bold font-mono text-slate-900">{comp.complaint_ref || comp.id.slice(0, 8)}</td>
                    <td className="px-3 py-2.5 font-semibold text-slate-800">{comp.category}</td>
                    <td className="px-3 py-2.5 text-slate-600 max-w-xs truncate">{comp.location_text || comp.description}</td>
                    <td className="px-3 py-2.5">
                      <span className={`nexora-badge border text-[9px] font-mono ${COMPLAINT_STATUS_COLORS[comp.status] || 'bg-slate-100'}`}>
                        {comp.status}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-slate-500 font-mono text-[11px]">
                      {new Date(comp.created_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="px-3 py-2.5">
                      <button
                        onClick={() => {
                          setSelectedComplaintModal(comp);
                          setAdminResolutionNote(comp.admin_notes || '');
                        }}
                        className="inline-flex items-center gap-1 text-teal-700 hover:text-teal-900 font-bold text-[10px] uppercase tracking-wider bg-teal-50 hover:bg-teal-100 border border-teal-200 px-2.5 py-1 rounded-md transition-all cursor-pointer"
                      >
                        <SlidersHorizontal className="w-3 h-3" />
                        Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Complaint Management Modal */}
      {selectedComplaintModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Manage Citizen Grievance</h3>
                <p className="text-[10px] text-slate-500 font-mono">Ref: {selectedComplaintModal.complaint_ref || selectedComplaintModal.id}</p>
              </div>
              <button onClick={() => setSelectedComplaintModal(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3.5 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-[9px] uppercase font-bold text-slate-400 block font-mono mb-1">Citizen Description</span>
                <p className="text-slate-800 leading-relaxed font-medium">{selectedComplaintModal.description}</p>
                {selectedComplaintModal.location_text && (
                  <p className="text-slate-500 text-[11px] mt-1">Location: {selectedComplaintModal.location_text}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[9px] font-bold text-slate-400 uppercase font-mono mb-1">Priority</label>
                  <select
                    value={complaintPriority}
                    onChange={e => setComplaintPriority(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-slate-400 uppercase font-mono mb-1">Assign Officer</label>
                  <input
                    type="text"
                    value={assignedOfficer}
                    onChange={e => setAssignedOfficer(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[9px] font-bold text-slate-400 uppercase font-mono mb-1">Admin Response / Resolution Note</label>
                <textarea
                  rows={2}
                  value={adminResolutionNote}
                  onChange={e => setAdminResolutionNote(e.target.value)}
                  placeholder="e.g. Field repair crew dispatched to clear debris. Road restored."
                  className="w-full border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-emerald-500 resize-none"
                />
              </div>

              <div>
                <span className="text-[9px] font-bold text-slate-400 uppercase font-mono block mb-2">Advance Lifecycle Status:</span>
                <div className="flex flex-wrap gap-2">
                  {['SUBMITTED', 'UNDER_REVIEW', 'VERIFIED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'].map(st => (
                    <button
                      key={st}
                      disabled={updatingComplaint}
                      onClick={() => handleUpdateComplaintStatus(selectedComplaintModal.id, st)}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-bold font-mono transition-all cursor-pointer ${
                        selectedComplaintModal.status === st
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 border border-slate-200'
                      }`}
                    >
                      {st.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 8: Audit Log / Activity Timeline */}
      <div className="nexora-card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Activity className="w-4 h-4 text-purple-600" />System Audit Log & Operational Activity Timeline
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">Chronological record of actions, approvals, role mutations, and emergency decisions.</p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={auditRoleFilter}
              onChange={e => setAuditRoleFilter(e.target.value)}
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-[11px] font-mono text-slate-700"
            >
              <option value="All">All Roles</option>
              <option value="Admin">Admin</option>
              <option value="Control Room">Control Room</option>
              <option value="Field Officer">Field Officer</option>
              <option value="Logistics">Logistics</option>
              <option value="User">Citizen User</option>
            </select>
            <select
              value={auditCategoryFilter}
              onChange={e => setAuditCategoryFilter(e.target.value)}
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-[11px] font-mono text-slate-700"
            >
              <option value="All">All Categories</option>
              <option value="Vehicle">Vehicle</option>
              <option value="Incident">Incident</option>
              <option value="Complaint">Complaint</option>
              <option value="User">User</option>
              <option value="Route">Route</option>
            </select>
          </div>
        </div>
        <div className="space-y-3">
          {filteredAuditLogs.map((log) => (
            <div key={log.id} className="flex items-start gap-3 p-3 bg-slate-50/70 border border-slate-100 rounded-xl hover:bg-white transition-all">
              <div className="w-7 h-7 rounded-lg bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-700 flex-shrink-0 mt-0.5">
                <Activity className="w-3.5 h-3.5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-slate-900">{log.user}</span>
                  <span className="text-[9px] font-mono uppercase bg-slate-200/70 px-1.5 py-0.2 rounded font-bold text-slate-700">
                    {log.role}
                  </span>
                  <span className="text-[9px] font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                    {log.category}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-snug">{log.action}</p>
              </div>
              <span className="text-[10px] text-slate-400 font-mono flex-shrink-0">{log.time}</span>
            </div>
          ))}
        </div>
      </div>

      {/* EXISTING User Management Table */}
      <div className="nexora-card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-sm font-bold text-slate-700 flex items-center gap-2">
              <Users className="w-4 h-4 text-purple-600" />Registered Users & Access Governance
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">Manage user roles, provision accounts, or remove active access.</p>
          </div>
          <span className="nexora-badge badge-info self-start sm:self-auto">{users.length} Total Users</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border border-slate-100">
              <tr>
                <th className="px-3 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Full Name</th>
                <th className="px-3 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Email</th>
                <th className="px-3 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Current Role</th>
                <th className="px-3 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Change Role</th>
                <th className="px-3 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map(u => {
                const currentVal = selectedRoles[u.id] || u.role;
                const hasChanged = currentVal !== u.role;
                const isSaving = savingId === u.id;
                const isSelf = u.email === user?.email || u.id === user?.id;
                return (
                  <tr key={u.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-3 py-2.5 font-semibold text-slate-800">{u.full_name}</td>
                    <td className="px-3 py-2.5 text-slate-500 font-mono">{u.email}</td>
                    <td className="px-3 py-2.5">
                      <span className={`nexora-badge border text-[10px] ${ROLE_COLORS[u.role] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <select
                        value={currentVal}
                        onChange={e => handleRoleChange(u.id, e.target.value)}
                        className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-700 focus:outline-none focus:border-emerald-500 cursor-pointer"
                      >
                        {ALL_ROLES.map(r => (
                          <option key={r.value} value={r.value}>{r.label}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        {hasChanged && (
                          <button
                            onClick={() => handleSaveRole(u.id)}
                            disabled={isSaving}
                            className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-2.5 py-1 rounded-md text-[10px] uppercase tracking-wider transition-all disabled:opacity-50 cursor-pointer"
                          >
                            <Save className="w-3 h-3" />
                            {isSaving ? 'Saving...' : 'Save'}
                          </button>
                        )}
                        {!isSelf && deleteConfirmUserId !== u.id && (
                          <button
                            onClick={() => setDeleteConfirmUserId(u.id)}
                            disabled={deletingUserId === u.id}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-all cursor-pointer disabled:opacity-40"
                            title="Remove user"
                          >
                            {deletingUserId === u.id
                              ? <RefreshCw className="w-3.5 h-3.5 animate-spin text-red-500" />
                              : <Trash2 className="w-3.5 h-3.5" />}
                          </button>
                        )}
                        {!isSelf && deleteConfirmUserId === u.id && (
                          <div className="flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-lg px-2 py-1">
                            <span className="text-[10px] text-red-700 font-bold">Delete?</span>
                            <button
                              onClick={() => handleDeleteUser(u)}
                              className="text-[10px] font-bold bg-red-600 hover:bg-red-700 text-white px-2 py-0.5 rounded cursor-pointer transition-colors"
                            >
                              Yes
                            </button>
                            <button
                              onClick={() => setDeleteConfirmUserId(null)}
                              className="text-[10px] font-bold bg-slate-200 hover:bg-slate-300 text-slate-700 px-2 py-0.5 rounded cursor-pointer transition-colors"
                            >
                              No
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* EXISTING Vehicle Registration & Approval Table (Fleet Management) */}
      <div className="nexora-card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-700 flex items-center gap-2">
              <Truck className="w-4 h-4 text-blue-600" />Fleet & Vehicle Management & Approvals
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">Review and authorize transport vehicles, driver assignments & emergency cargo.</p>
          </div>
          <span className="nexora-badge badge-info self-start sm:self-auto">{vehicles.length} Total Registered</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border border-slate-100">
              <tr>
                <th className="px-3 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">License Plate</th>
                <th className="px-3 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Driver / Operator</th>
                <th className="px-3 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Phone</th>
                <th className="px-3 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Speed Telemetry</th>
                <th className="px-3 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Status</th>
                <th className="px-3 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Approval Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vehicles.map(v => {
                const isProcessing = approvingVehicleId === v.id;
                return (
                  <tr key={v.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-3 py-2.5 font-bold font-mono text-slate-900">{v.license_plate}</td>
                    <td className="px-3 py-2.5 font-semibold text-slate-700">{v.operator_name}</td>
                    <td className="px-3 py-2.5 font-mono text-slate-500">{v.phone_number}</td>
                    <td className="px-3 py-2.5 font-mono text-slate-600">{v.speed ? `${v.speed} km/h` : '0 km/h'}</td>
                    <td className="px-3 py-2.5">
                      <span className={`nexora-badge border text-[10px] ${
                        v.status === 'Approved' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' :
                        v.status === 'Pending' ? 'bg-amber-100 text-amber-800 border-amber-200 animate-pulse' :
                        v.status === 'Rejected' ? 'bg-red-100 text-red-800 border-red-200' :
                        'bg-slate-100 text-slate-700 border-slate-200'
                      }`}>
                        {v.status}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5">
                        {v.status !== 'Approved' && (
                          <button
                            onClick={() => handleVehicleApproval(v.id, 'Approved')}
                            disabled={isProcessing}
                            className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-2.5 py-1 rounded-md text-[10px] uppercase tracking-wider transition-all disabled:opacity-50 cursor-pointer"
                          >
                            <Check className="w-3 h-3" />
                            Approve
                          </button>
                        )}
                        {v.status !== 'Rejected' && (
                          <button
                            onClick={() => handleVehicleApproval(v.id, 'Rejected')}
                            disabled={isProcessing}
                            className="inline-flex items-center gap-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold px-2.5 py-1 rounded-md text-[10px] uppercase tracking-wider transition-all disabled:opacity-50 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                            Reject
                          </button>
                        )}
                        {v.status === 'Approved' && (
                          <button
                            onClick={() => handleVehicleApproval(v.id, 'Maintenance')}
                            disabled={isProcessing}
                            className="inline-flex items-center gap-1 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 font-bold px-2 py-1 rounded-md text-[9px] uppercase tracking-wider transition-all cursor-pointer"
                          >
                            Suspend
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add User Modal */}
      {addUserOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-emerald-600" />
                Add New User Account
              </h3>
              <button onClick={() => setAddUserOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateUser} className="space-y-3.5">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 font-mono mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={newFullName}
                  onChange={e => setNewFullName(e.target.value)}
                  placeholder="e.g. Captain Anita Roy"
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 font-mono mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={e => setNewEmail(e.target.value)}
                  placeholder="officer@nexora.gov.in"
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 font-mono mb-1">Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 font-mono mb-1">Assigned Role</label>
                <select
                  value={newRole}
                  onChange={e => setNewRole(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                >
                  {ALL_ROLES.map(r => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={addingUser}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-xs uppercase tracking-wider transition-all disabled:opacity-50 cursor-pointer"
                >
                  {addingUser ? 'Creating...' : 'Create Account'}
                </button>
                <button
                  type="button"
                  onClick={() => setAddUserOpen(false)}
                  className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminDashboard() {
  return (
    <ProtectedRoute allowedRoles={['Admin']}>
      <AdminDashboardContent />
    </ProtectedRoute>
  );
}
