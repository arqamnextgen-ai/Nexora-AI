'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Shield,
  Loader2,
  Eye,
  EyeOff,
  ArrowRight,
  Mail,
  Lock,
  UserCheck,
  AlertCircle,
  ShieldCheck
} from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../hooks/useAuth';
import { getDashboardRoute } from '../../lib/roleRouter';
import { NexoraLogo, NexoraIcon } from '../../components/NexoraLogo';
import LogisticsScene from '../../components/LogisticsScene';

const ROLE_OPTIONS = [
  { value: 'User', label: 'User / Citizen — Public disruption reporting & local alerts' },
  { value: 'Control Room Officer', label: 'Control Room — Emergency Command & Incident Dispatch' },
  { value: 'Field Officer', label: 'Field Officer — Ground Incident & Damage Assessment' },
  { value: 'Logistics Operator', label: 'Logistics Operator — Vehicle & Supply Chain Operations' },
  { value: 'Admin', label: 'Admin — System Administration & Governance' },
];

function rolesMatch(selected: string, actual: string): boolean {
  const s = selected.toLowerCase().trim();
  const a = actual.toLowerCase().trim();
  if (s === a) return true;
  if (s.includes('control') && a.includes('control')) return true;
  if (s.includes('field') && a.includes('field')) return true;
  if ((s.includes('logistics') || s.includes('operator')) && (a.includes('logistics') || a.includes('operator'))) return true;
  if (s.includes('admin') && a.includes('admin')) return true;
  if (s === 'user' && a === 'user') return true;
  return false;
}

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState('User');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      // 1. Get JWT token & authoritative role from backend
      const res = await api.post('/auth/login', { email, password });
      const { access_token, role: actualRole } = res.data;

      // 2. Validate selected role against registered account role
      if (!rolesMatch(selectedRole, actualRole)) {
        setError(`Role Mismatch: Your account is registered as "${actualRole}". Please select "${actualRole}" from the dropdown to continue.`);
        setLoading(false);
        return;
      }

      // 3. Update Auth Context
      const userData = await login(access_token);

      // 4. Route to role-specific dashboard
      router.push(getDashboardRoute(userData.role));
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      let errorMsg = 'Authentication failed. Please verify your email and password.';
      if (typeof detail === 'string') {
        errorMsg = detail;
      } else if (Array.isArray(detail)) {
        errorMsg = detail
          .map((d: any) => (typeof d === 'string' ? d : d?.msg?.replace(/^Value error,\s*/i, '') || JSON.stringify(d)))
          .join(' | ');
      } else if (detail && typeof detail === 'object') {
        errorMsg = detail.msg || detail.message || JSON.stringify(detail);
      } else if (err.message) {
        errorMsg = err.message;
      }
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-[#07111F] text-slate-100 antialiased overflow-hidden">

      {/* =========================================================================
          1. LEFT SIDE (50–55%) — PURE MOUNTAIN WILDERNESS (NO TRUCK, NO ROADS)
          ========================================================================= */}
      <div className="hidden lg:block lg:w-1/2 xl:w-7/12 relative">
        <LogisticsScene
          subtitle="REAL-TIME ARTERIAL CORRIDOR INTELLIGENCE"
          activeContext="North Eastern Regional Command Grid · SIH26002"
        />
      </div>

      {/* =========================================================================
          2. RIGHT SIDE (45–50%) — WET HIGHWAY + ANIMATED TRUCK BEHIND SIGN-IN FORM
          ========================================================================= */}
      <div className="w-full lg:w-1/2 xl:w-5/12 relative flex flex-col justify-between p-6 sm:p-10 lg:p-12 min-h-screen overflow-y-auto border-l border-white/5 bg-[#07111F]">

        {/* --- LAYER 1: COHERENT TRUCK & HIGHWAY BACKGROUND --- */}
        <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden select-none">
          {/* Single coherent background: realistic logistics truck on wet mountain highway */}
          <div
            className="absolute inset-0 bg-cover bg-no-repeat transition-transform duration-700 scale-100"
            style={{
              backgroundImage: `url('/images/login-truck-realistic.jpg')`,
              backgroundPosition: 'right 30% bottom',
            }}
          />

          {/* Controlled dark scrim: ensures form readability on the left while keeping the truck & headlights vivid on the right */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#07111F] via-[#07111F]/70 to-transparent z-10" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#07111F]/90 via-[#07111F]/20 to-black/40 z-10" />
        </div>

        {/* --- LAYER 2: INTERACTIVE AUTHENTICATION FORM CONTENT --- */}
        <div className="relative z-30 flex flex-col justify-between h-full min-h-[580px]">

          {/* Top Navigation Bar with Back Link */}
          <div className="flex items-center justify-between pb-6 flex-shrink-0">
            <div className="lg:hidden flex items-center gap-2.5">
              <NexoraIcon className="w-7 h-7" />
              <span className="text-base font-black tracking-widest text-white">NEXORA</span>
            </div>
            <Link
              href="/"
              className="text-xs font-semibold text-slate-400 hover:text-emerald-400 transition-colors inline-flex items-center gap-1.5 ml-auto cursor-pointer"
            >
              <span>←</span>
              <span>Back to Portal</span>
            </Link>
          </div>

          {/* Centered Form Container */}
          <div className="my-auto max-w-sm sm:max-w-md w-full mx-auto py-2">

            {/* Header Typography Group */}
            <div className="mb-6 space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-mono font-semibold uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>SECURE OPERATIONAL GATEWAY</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight">
                Sign In to NEXORA
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 font-normal leading-relaxed">
                Enter your authorized credentials and assigned operational role.
              </p>
            </div>

            {/* Error Alert Box */}
            {error && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs font-medium mb-5 animate-fade-in-up">
                <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                <div className="leading-relaxed flex-1">{error}</div>
              </div>
            )}

            {/* Form Fields with Fixed Heights & Dedicated Icon Slots */}
            <form onSubmit={handleLogin} className="space-y-4">

              {/* 1. EMAIL ADDRESS */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider font-mono">
                  EMAIL ADDRESS
                </label>
                <div className="flex items-center w-full h-11 bg-[#0D1828]/90 border border-white/12 rounded-xl focus-within:border-cyan-400 focus-within:ring-2 focus-within:ring-cyan-400/20 transition-all overflow-hidden backdrop-blur-md">
                  <div className="w-10 h-11 flex items-center justify-center flex-shrink-0 text-slate-400">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="azim123@gmail.com"
                    className="w-full h-full bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none pr-3.5"
                    autoComplete="email"
                  />
                </div>
              </div>

              {/* 2. PASSWORD */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider font-mono">
                    PASSWORD
                  </label>
                </div>
                <div className="flex items-center w-full h-11 bg-[#0D1828]/90 border border-white/12 rounded-xl focus-within:border-cyan-400 focus-within:ring-2 focus-within:ring-cyan-400/20 transition-all overflow-hidden backdrop-blur-md">
                  <div className="w-10 h-11 flex items-center justify-center flex-shrink-0 text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-full bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none pr-2 font-mono"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="w-10 h-11 flex items-center justify-center flex-shrink-0 text-slate-400 hover:text-slate-200 transition-colors focus:outline-none cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* 3. ASSIGNED ROLE */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider font-mono">
                    ASSIGNED ROLE
                  </label>
                  <span className="text-[10px] font-mono text-slate-500">must match registration</span>
                </div>
                <div className="flex items-center w-full h-11 bg-[#0D1828]/90 border border-white/12 rounded-xl focus-within:border-cyan-400 focus-within:ring-2 focus-within:ring-cyan-400/20 transition-all overflow-hidden backdrop-blur-md">
                  <div className="w-10 h-11 flex items-center justify-center flex-shrink-0 text-slate-400">
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <select
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value)}
                    className="w-full h-full bg-transparent text-sm font-medium text-slate-100 focus:outline-none pr-8 cursor-pointer nexora-select truncate"
                  >
                    {ROLE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value} className="bg-[#07111F] text-slate-200">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 4. SIGN IN BUTTON */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 bg-gradient-to-r from-teal-600 via-emerald-600 to-cyan-600 hover:from-teal-500 hover:to-cyan-500 text-white font-bold rounded-xl text-xs sm:text-sm tracking-wider uppercase transition-all shadow-lg hover:shadow-glow-teal flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed group"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Verifying Credentials...</span>
                    </>
                  ) : (
                    <>
                      <span>SIGN IN TO DASHBOARD</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Registration Link */}
            <div className="mt-6 pt-5 border-t border-white/10 text-center">
              <p className="text-xs text-slate-400">
                New to NEXORA?{' '}
                <Link
                  href="/register"
                  className="text-emerald-400 hover:text-emerald-300 font-bold ml-1 transition-colors underline underline-offset-4 cursor-pointer"
                >
                  Create an account
                </Link>
              </p>
            </div>
          </div>

          {/* Security Footer */}
          <div className="pt-4 border-t border-white/5 flex items-center justify-between text-[10px] font-mono text-slate-500 flex-shrink-0">
            <span>🔒 End-to-End Encryption • JWT HS256</span>
            <span>NEXORA v1.0.0-PROD</span>
          </div>
        </div>
      </div>

    </div>
  );
}
