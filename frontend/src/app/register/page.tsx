'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Shield,
  Loader2,
  ArrowRight,
  CheckCircle2,
  UserCheck,
  Mail,
  Lock,
  User,
  Globe,
  AlertCircle,
  Eye,
  EyeOff,
  ShieldCheck
} from 'lucide-react';
import { api } from '../../lib/api';
import { NexoraLogo, NexoraIcon } from '../../components/NexoraLogo';
import LogisticsScene from '../../components/LogisticsScene';

const AVAILABLE_ROLES = [
  { value: 'User', label: 'User / Citizen — Public disruption reporting & local alerts' },
  { value: 'Control Room Officer', label: 'Control Room — Emergency Command & Incident Dispatch' },
  { value: 'Field Officer', label: 'Field Officer — Ground Incident & Damage Assessment' },
  { value: 'Logistics Operator', label: 'Logistics Operator — Vehicle & Supply Chain Operations' },
  { value: 'Admin', label: 'Admin — System Administration & Governance' },
];

const LANGUAGES = [
  { value: 'en', label: 'English (Default)' },
  { value: 'hi', label: 'हिन्दी (Hindi)' },
  { value: 'as', label: 'অসমীয়া (Assamese)' },
  { value: 'bn', label: 'বাংলা (Bengali)' },
  { value: 'mn', label: 'মৈতৈলোন্ (Manipuri)' },
];

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [nameError, setNameError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [role, setRole] = useState('User');
  const [language, setLanguage] = useState('en');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  // Helper validation functions
  const validateFullName = (name: string): string | null => {
    const trimmed = name.trim();
    if (!trimmed) {
      return 'Please enter your full name.';
    }
    if (/\d/.test(trimmed)) {
      return 'Invalid name: Numbers (e.g. 1234) are not allowed. Name must contain alphabetic letters only.';
    }
    if (/[^a-zA-Z\s]/.test(trimmed)) {
      return 'Invalid name: Special characters are not allowed. Name must contain alphabetic letters only.';
    }
    
    // Extract only letters
    const letters = (trimmed.match(/[a-zA-Z]/g) || []);
    if (letters.length < 2) {
      return 'Invalid name: Name must have at least 2 alphabetic letters.';
    }

    // Check for 3 or more consecutive identical letters (e.g., 'aaa', 'XXXX')
    if (/(.)\1{2,}/i.test(trimmed)) {
      return 'Invalid name: A single letter cannot be repeated continuously (e.g. "aaa"). Please enter a valid name.';
    }

    // Check unique alphabets (e.g., 'aaaa', 'aa', 'A A')
    const uniqueLetters = new Set(letters.map((c) => c.toLowerCase()));
    if (uniqueLetters.size < 2) {
      return 'Invalid name: Name cannot consist of only one repeated letter. Please enter a valid full name.';
    }

    return null;
  };

  const handleNameChange = (val: string) => {
    setFullName(val);
    if (val.length > 0) {
      const err = validateFullName(val);
      setNameError(err || '');
    } else {
      setNameError('');
    }
  };

  const hasMinLength = password.length >= 8;
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const isPasswordValid = hasMinLength && hasLetter && hasNumber;

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // 1. Validate Full Name
    const nameValidationErr = validateFullName(fullName);
    if (nameValidationErr) {
      setError(nameValidationErr);
      return;
    }

    // 2. Validate Password Rules (Min 8 chars, must have letters and numbers)
    if (!hasMinLength) {
      setError('Password must be at least 8 characters long for security compliance.');
      return;
    }
    if (!hasLetter || !hasNumber) {
      setError('Password must contain both alphabets (letters) and numbers.');
      return;
    }

    // 3. Confirm Password Match
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please ensure both fields are identical.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/auth/register', {
        email,
        password,
        full_name: fullName.trim(),
        role: role,
        language_preference: language,
      });
      setSuccess(true);
      setTimeout(() => router.push('/login'), 2000);
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      let errorMsg = 'Registration failed. Please check your details and try again.';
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
          subtitle="MULTI-ROLE LOGISTICS & DISASTER COMMAND ENROLLMENT"
          activeContext="Northeast Regional Operations Grid · SIH26002"
        />
      </div>

      {/* =========================================================================
          2. RIGHT SIDE (45–50%) — WET HIGHWAY + ANIMATED TRUCK BEHIND FORM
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

        {/* --- LAYER 2: INTERACTIVE REGISTRATION FORM CONTENT --- */}
        <div className="relative z-30 flex flex-col justify-between h-full min-h-[580px]">

          {/* Top Bar with Home Link */}
          <div className="flex items-center justify-between pb-4 flex-shrink-0">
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

          {/* Form Container */}
          <div className="my-auto max-w-sm sm:max-w-md w-full mx-auto py-2">

            {/* Success Screen */}
            {success ? (
              <div className="text-center py-10 space-y-4 animate-fade-in-up">
                <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mx-auto shadow-glow-teal">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white tracking-tight">Account Created Successfully!</h2>
                  <p className="text-slate-400 text-xs sm:text-sm mt-2">
                    Enrolled as <span className="text-emerald-400 font-bold">{role}</span>.
                  </p>
                  <div className="flex items-center justify-center gap-2 mt-4 text-xs font-mono text-cyan-400">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Redirecting to Login Gateway...</span>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* Header Typography Group */}
                <div className="mb-4 space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-mono font-semibold uppercase tracking-wider">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>AUTHORIZED ENROLLMENT</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight">
                    Create NEXORA Account
                  </h1>
                  <p className="text-xs text-slate-400 font-normal leading-relaxed">
                    Select your operational role and register authorized credentials.
                  </p>
                </div>

                {/* Error Message Box */}
                {error && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs font-medium mb-3.5 animate-fade-in-up">
                    <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                    <div className="leading-relaxed flex-1">
                      {typeof error === 'string' ? error : JSON.stringify(error)}
                    </div>
                  </div>
                )}

                {/* Form Fields with Fixed Heights & Dedicated Icon Slots */}
                <form onSubmit={handleRegister} className="space-y-3">

                  {/* 1. FULL NAME */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider font-mono">
                        FULL NAME
                      </label>
                      <span className="text-[10px] font-mono text-slate-400">letters only</span>
                    </div>
                    <div className={`flex items-center w-full h-11 bg-[#0D1828]/90 border rounded-xl focus-within:ring-2 transition-all overflow-hidden backdrop-blur-md ${
                      nameError 
                        ? 'border-rose-500/80 focus-within:border-rose-500 focus-within:ring-rose-500/20' 
                        : 'border-white/12 focus-within:border-cyan-400 focus-within:ring-cyan-400/20'
                    }`}>
                      <div className="w-10 h-11 flex items-center justify-center flex-shrink-0 text-slate-400">
                        <User className="w-4 h-4" />
                      </div>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => handleNameChange(e.target.value)}
                        placeholder="e.g. Rajesh Sharma"
                        className="w-full h-full bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none pr-3.5"
                      />
                    </div>
                    {nameError && (
                      <p className="text-[11px] text-rose-400 font-medium flex items-center gap-1 mt-1 animate-fade-in-up">
                        <span>⚠️</span>
                        <span>{typeof nameError === 'string' ? nameError : JSON.stringify(nameError)}</span>
                      </p>
                    )}
                  </div>

                  {/* 2. OFFICIAL EMAIL ADDRESS */}
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider font-mono">
                      OFFICIAL EMAIL ADDRESS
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
                        placeholder="officer@nexora.gov.in"
                        className="w-full h-full bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none pr-3.5"
                        autoComplete="email"
                      />
                    </div>
                  </div>

                  {/* 3. PASSWORD & CONFIRM PASSWORD (2-Column Grid) */}
                  <div className="space-y-1.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider font-mono">
                          PASSWORD
                        </label>
                        <div className="flex items-center w-full h-11 bg-[#0D1828]/90 border border-white/12 rounded-xl focus-within:border-cyan-400 focus-within:ring-2 focus-within:ring-cyan-400/20 transition-all overflow-hidden backdrop-blur-md">
                          <div className="w-9 h-11 flex items-center justify-center flex-shrink-0 text-slate-400">
                            <Lock className="w-3.5 h-3.5" />
                          </div>
                          <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full h-full bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none pr-1 font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="w-8 h-11 flex items-center justify-center flex-shrink-0 text-slate-400 hover:text-slate-200 transition-colors focus:outline-none cursor-pointer"
                            aria-label={showPassword ? 'Hide' : 'Show'}
                          >
                            {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider font-mono">
                          CONFIRM PASSWORD
                        </label>
                        <div className="flex items-center w-full h-11 bg-[#0D1828]/90 border border-white/12 rounded-xl focus-within:border-cyan-400 focus-within:ring-2 focus-within:ring-cyan-400/20 transition-all overflow-hidden backdrop-blur-md">
                          <div className="w-9 h-11 flex items-center justify-center flex-shrink-0 text-slate-400">
                            <Lock className="w-3.5 h-3.5" />
                          </div>
                          <input
                            type={showConfirmPassword ? 'text' : 'password'}
                            required
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full h-full bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none pr-1 font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="w-8 h-11 flex items-center justify-center flex-shrink-0 text-slate-400 hover:text-slate-200 transition-colors focus:outline-none cursor-pointer"
                            aria-label={showConfirmPassword ? 'Hide' : 'Show'}
                          >
                            {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Password requirements indicators */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[10px] font-mono">
                      <span className={`inline-flex items-center gap-1 transition-colors ${hasMinLength ? 'text-emerald-400' : 'text-slate-400'}`}>
                        <span>{hasMinLength ? '✓' : '○'}</span>
                        <span>8+ characters</span>
                      </span>
                      <span className={`inline-flex items-center gap-1 transition-colors ${hasLetter ? 'text-emerald-400' : 'text-slate-400'}`}>
                        <span>{hasLetter ? '✓' : '○'}</span>
                        <span>Letters (A-Z)</span>
                      </span>
                      <span className={`inline-flex items-center gap-1 transition-colors ${hasNumber ? 'text-emerald-400' : 'text-slate-400'}`}>
                        <span>{hasNumber ? '✓' : '○'}</span>
                        <span>Numbers (0-9)</span>
                      </span>
                    </div>
                  </div>

                  {/* 4. OPERATIONAL ROLE */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider font-mono">
                        OPERATIONAL ROLE
                      </label>
                      <span className="text-[10px] font-mono text-cyan-400">determines dashboard</span>
                    </div>
                    <div className="flex items-center w-full h-11 bg-[#0D1828]/90 border border-white/12 rounded-xl focus-within:border-cyan-400 focus-within:ring-2 focus-within:ring-cyan-400/20 transition-all overflow-hidden backdrop-blur-md">
                      <div className="w-10 h-11 flex items-center justify-center flex-shrink-0 text-slate-400">
                        <UserCheck className="w-4 h-4" />
                      </div>
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="w-full h-full bg-transparent text-sm font-medium text-slate-100 focus:outline-none pr-8 cursor-pointer nexora-select truncate"
                      >
                        {AVAILABLE_ROLES.map((r) => (
                          <option key={r.value} value={r.value} className="bg-[#07111F] text-slate-200">
                            {r.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* 5. INTERFACE LANGUAGE */}
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider font-mono">
                      INTERFACE LANGUAGE
                    </label>
                    <div className="flex items-center w-full h-11 bg-[#0D1828]/90 border border-white/12 rounded-xl focus-within:border-cyan-400 focus-within:ring-2 focus-within:ring-cyan-400/20 transition-all overflow-hidden backdrop-blur-md">
                      <div className="w-10 h-11 flex items-center justify-center flex-shrink-0 text-slate-400">
                        <Globe className="w-4 h-4" />
                      </div>
                      <select
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                        className="w-full h-full bg-transparent text-sm font-medium text-slate-100 focus:outline-none pr-8 cursor-pointer nexora-select"
                      >
                        {LANGUAGES.map((l) => (
                          <option key={l.value} value={l.value} className="bg-[#07111F] text-slate-200">
                            {l.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* 6. COMPLETE REGISTRATION BUTTON */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full h-12 bg-gradient-to-r from-teal-600 via-emerald-600 to-cyan-600 hover:from-teal-500 hover:to-cyan-500 text-white font-bold rounded-xl text-xs sm:text-sm tracking-wider uppercase transition-all shadow-lg hover:shadow-glow-teal flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed group"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Registering Profile...</span>
                        </>
                      ) : (
                        <>
                          <span>COMPLETE REGISTRATION</span>
                          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                        </>
                      )}
                    </button>
                  </div>
                </form>

                {/* Sign In Link */}
                <div className="mt-4 pt-3.5 border-t border-white/10 text-center">
                  <p className="text-xs text-slate-400">
                    Already registered?{' '}
                    <Link
                      href="/login"
                      className="text-emerald-400 hover:text-emerald-300 font-bold ml-1 transition-colors underline underline-offset-4 cursor-pointer"
                    >
                      Sign In
                    </Link>
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Security Footer */}
          <div className="pt-3 border-t border-white/5 flex items-center justify-between text-[10px] font-mono text-slate-500 flex-shrink-0">
            <span>🔒 Security Protocol · PostGIS Role RBAC</span>
            <span>NEXORA v1.0.0-PROD</span>
          </div>
        </div>
      </div>

    </div>
  );
}
