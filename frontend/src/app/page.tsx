'use client';

import React, { useEffect, useState, useCallback } from 'react';
import VideoModal from '../components/VideoModal';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../hooks/useAuth';
import { NexoraIcon, NexoraHeroWordmark } from '../components/NexoraLogo';
import {
  Shield, ArrowRight, Map, Activity, Navigation, Truck, AlertTriangle,
  FileText, WifiOff, Globe, CloudRain, Cpu, Layers, CheckCircle,
  Database, AlertCircle, Clock, MessageSquare, Zap, Package, Radio,
  Users, ChevronDown, ChevronRight, CheckCircle2, TrendingUp, BarChart2,
  MapPin, ShieldCheck, Menu, X, Sparkles, RefreshCw, Send, ExternalLink,
  Play, Satellite, Lock, PhoneCall, Flame, Award, Compass, Mountain,
  AlertOctagon, LayoutDashboard, UserCheck, Navigation2, Boxes, Bell,
  Crosshair, RadioTower
} from 'lucide-react';

export default function LandingPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activePortal, setActivePortal] = useState<'control' | 'field' | 'logistics' | 'citizen'>('control');
  const [demoOpen, setDemoOpen] = useState(false);
  const openDemo = useCallback(() => setDemoOpen(true), []);
  const closeDemo = useCallback(() => setDemoOpen(false), []);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);

    // Scroll reveal intersection observer
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('reveal-active');
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -40px 0px',
      }
    );

    const revealElements = document.querySelectorAll('.reveal-on-scroll');
    revealElements.forEach((el) => observer.observe(el));

    return () => {
      window.removeEventListener('scroll', handleScroll);
      observer.disconnect();
    };
  }, []);

  const navLinks = [
    { label: 'HOME', href: '#hero' },
    { label: 'ABOUT', href: '#about' },
    { label: 'FEATURES', href: '#features' },
    { label: 'IMPACT', href: '#impact' },
    { label: 'TECHNOLOGY', href: '#technology' },
    { label: 'WORKFLOW', href: '#workflow' },
    { label: 'CONTACT', href: '#contact' },
  ];

  const coreModules = [
    { icon: Activity, label: 'MONITOR', desc: 'Real-time situational awareness' },
    { icon: Cpu, label: 'PREDICT', desc: 'AI-driven risk intelligence' },
    { icon: Navigation2, label: 'OPTIMIZE', desc: 'Risk-aware route planning' },
    { icon: Truck, label: 'TRACK', desc: 'Live vehicles & essential supplies' },
    { icon: AlertTriangle, label: 'ALERT', desc: 'Timely multi-channel notifications' },
    { icon: ShieldCheck, label: 'RESPOND', desc: 'Coordinated action & support' },
  ];

  const agentPipeline = [
    {
      num: '01',
      badge: 'INGESTION',
      badgeClass: 'text-emerald-400 border-emerald-500/30 bg-emerald-950/40',
      title: 'Signal Detection Agent',
      desc: 'Monitors real-time telemetry, SACHET/CAP weather warnings, sensor feeds, and citizen reports across 8 NE states.',
      highlight: 'Sub-second parsing of multi-source emergency anomalies',
    },
    {
      num: '02',
      badge: 'AI CLASSIFIER',
      badgeClass: 'text-purple-400 border-purple-500/30 bg-purple-950/40',
      title: 'Verification & ML Risk Agent',
      desc: 'Executes Random Forest risk modeling combined with slope gradient, geological soil moisture, and live precipitation.',
      highlight: '92.4% validated predictive hazard accuracy',
    },
    {
      num: '03',
      badge: 'POSTGIS TOPOLOGY',
      badgeClass: 'text-blue-400 border-blue-500/30 bg-blue-950/40',
      title: 'Spatial Impact Assessment',
      desc: 'Executes real-time PostGIS buffer queries to map severed road segments, stranded vehicles, and isolated district depots.',
      highlight: 'Instant multi-polygon boundary intersection',
    },
    {
      num: '04',
      badge: 'DIJKSTRA / A* ENGINE',
      badgeClass: 'text-cyan-400 border-cyan-500/30 bg-cyan-950/40',
      title: 'Dynamic Route Optimization',
      desc: 'Computes multi-modal bypass corridors avoiding blocked segments, high-risk mudslide slopes, and submerged valley passes.',
      highlight: '< 10s instant bypass corridor recalculation',
    },
    {
      num: '05',
      badge: 'CRITICAL SUPPLY',
      badgeClass: 'text-amber-400 border-amber-500/30 bg-amber-950/40',
      title: 'Logistics Priority Dispatch',
      desc: 'Rank-orders life-saving medical supplies, oxygen cylinders, and food rations priority #1 over general cargo.',
      highlight: 'Automated corridor green-channel allocation',
    },
    {
      num: '06',
      badge: 'HUMAN-IN-THE-LOOP',
      badgeClass: 'text-rose-400 border-rose-500/30 bg-rose-950/40',
      title: 'Response Plan Generator',
      desc: 'Synthesizes field dispatch orders, alternate routes, and inter-agency relief instructions for Control Room confirmation.',
      highlight: 'Actionable emergency orders delivered to field units',
    },
  ];

  const portalData = {
    control: {
      badge: 'INCIDENT COMMAND',
      title: 'Unified Emergency Command & Situational Awareness',
      bullets: [
        'Real-time verification of geo-hazards and landslide triggers',
        'One-click alternate route dispatch to state transport fleets',
        'Live disruption simulation to test bypass scenarios before field execution',
        'Direct coordination with SDRF, BRO, and District Magistrates',
      ],
      telemetry: {
        hub: 'NEXORA TELEMETRY HUB',
        lat: '25.8100',
        lng: '91.8100',
        corridor: 'NH-13 PASS SECURED',
        corridorColor: 'text-emerald-400',
        dispatch: '14 OXYGEN CONVOYS',
        dispatchColor: 'text-amber-400',
        offline: 'TAWANG DEPOT SYNCED',
        offlineColor: 'text-cyan-400',
      },
      cta: 'LAUNCH CONTROL ROOM OFFICER PORTAL',
      link: '/dashboard/control-room',
    },
    field: {
      badge: 'GROUND INTELLIGENCE',
      title: 'Offline-First Field Reporting & Rapid Hazard Triage',
      bullets: [
        'Client-side IndexedDB queue preserves incident reports in zero-cellular valley zones',
        'Direct GPS-stamped photo capture of mudslides, bridge washouts, and rockfalls',
        'Automated background synchronization when cellular telemetry is restored',
        'Instant multi-channel SMS/radio relay to closest district command posts',
      ],
      telemetry: {
        hub: 'TAWANG FIELD NODE #04',
        lat: '27.5861',
        lng: '91.8653',
        corridor: 'SELA TUNNEL WEST LINK',
        corridorColor: 'text-rose-400',
        dispatch: '3 EVACUATION UNITS',
        dispatchColor: 'text-cyan-400',
        offline: 'LOCAL CACHE SYNCED',
        offlineColor: 'text-emerald-400',
      },
      cta: 'LAUNCH FIELD OFFICER PORTAL',
      link: '/dashboard/field',
    },
    logistics: {
      badge: 'SUPPLY CHAIN OPERATIONS',
      title: 'Arterial Fleet Tracking & High-Priority Cargo Allocation',
      bullets: [
        'Real-time GPS vector tracking with slope-adjusted transit speed predictions',
        'Automated priority dispatch ranking for medical oxygen, vaccines, and ration convoys',
        'Dynamic multi-depot staging across Guwahati, Shillong, Dimapur, and Silchar hubs',
        'Instant driver detour alerts delivered via synthesized audio and lightweight SMS',
      ],
      telemetry: {
        hub: 'CENTRAL FLEET DISPATCH',
        lat: '26.1445',
        lng: '91.7362',
        corridor: 'GS ROAD ARTERIAL CLEAR',
        corridorColor: 'text-emerald-400',
        dispatch: '42 VEHICLES ACTIVE',
        dispatchColor: 'text-amber-400',
        offline: '8 CORRIDORS MONITORED',
        offlineColor: 'text-cyan-400',
      },
      cta: 'LAUNCH LOGISTICS OPERATOR PORTAL',
      link: '/dashboard/logistics',
    },
    citizen: {
      badge: 'PUBLIC SAFETY & ALERTS',
      title: 'Citizen Incident Reporting & Multilingual Hazard Broadcasts',
      bullets: [
        'Public SOS hazard reporting with photo uploads and precise geo-location pins',
        'NDMA SACHET / CAP alerts translated into Assamese, Bengali, Manipuri, and Hindi',
        'Real-time public highway clearance status and safe bypass recommendations',
        'Emergency shelter and relief camp locator with turn-by-turn navigation',
      ],
      telemetry: {
        hub: 'PUBLIC ALERT GATEWAY',
        lat: '25.5788',
        lng: '91.8933',
        corridor: 'CAP WARNINGS BROADCASTING',
        corridorColor: 'text-cyan-400',
        dispatch: '5 LANGUAGES ACTIVE',
        dispatchColor: 'text-emerald-400',
        offline: 'SACHET BRIDGE ONLINE',
        offlineColor: 'text-amber-400',
      },
      cta: 'LAUNCH CITIZEN PORTAL',
      link: '/login',
    },
  };

  const portalTabs = [
    { key: 'control' as const, label: '⚡ CONTROL ROOM OFFICER' },
    { key: 'field' as const, label: '📍 FIELD OFFICER' },
    { key: 'logistics' as const, label: '🚚 LOGISTICS OPERATOR' },
    { key: 'citizen' as const, label: '👥 CITIZEN PORTAL' },
  ];

  const portal = portalData[activePortal];

  return (
    <div className="min-h-screen bg-[#07111F] text-slate-100 overflow-x-hidden font-sans selection:bg-cyan-500 selection:text-black">

      {/* ============================================================
          TOP FIXED NAVBAR
          ============================================================ */}
      <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 animate-nav-down ${scrolled ? 'bg-[#07111F]/95 backdrop-blur-md border-b border-white/10 shadow-2xl' : 'bg-gradient-to-b from-[#07111F]/90 via-[#07111F]/60 to-transparent'}`}>
        <div className="max-w-[1400px] mx-auto px-6 h-20 flex items-center justify-between">
          
          {/* Brand Logo Lockup */}
          <Link href="/" className="flex items-center gap-3 group transition-transform hover:scale-[1.02]">
            <NexoraIcon className="w-9 h-9 transform group-hover:scale-105 transition-transform" />
            <span className="text-xl font-black tracking-widest text-white">NEXORA</span>
          </Link>

          {/* Nav Items */}
          <nav className="hidden lg:flex items-center gap-7 text-[12px] font-bold tracking-widest text-slate-300">
            {navLinks.map((l) => (
              <a
                key={l.label}
                href={l.href}
                className="hover:text-cyan-400 transition-colors duration-200 uppercase tracking-widest relative group py-1"
              >
                <span>{l.label}</span>
                <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-cyan-400 transition-all duration-200 group-hover:w-full" />
              </a>
            ))}
          </nav>

          {/* Action Hub */}
          <div className="hidden md:flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0D1828]/90 border border-emerald-500/30 text-[11px] font-mono shadow-inner transition-colors hover:border-emerald-500/50">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span className="text-emerald-400 font-bold">System Online</span>
            </div>
            <Link
              href="/login"
              className="text-[12px] font-bold uppercase tracking-wider text-slate-200 hover:text-white px-2 py-1 transition-colors btn-press"
            >
              LOGIN
            </Link>
            <Link
              href="/register"
              className="px-5 py-2.5 rounded-xl text-[12px] font-black uppercase tracking-wider bg-gradient-to-r from-cyan-500 via-teal-400 to-cyan-500 hover:from-cyan-400 hover:to-teal-300 text-slate-950 shadow-lg shadow-cyan-500/25 transition-all flex items-center gap-2 btn-press hover:scale-[1.02]"
            >
              <span>GET STARTED</span>
              <ArrowRight className="w-4 h-4 text-slate-950" />
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            className="lg:hidden p-2 text-slate-300 hover:text-white transition-colors"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#07111F]/98 border-b border-white/10 px-6 py-6 space-y-4 shadow-2xl backdrop-blur-xl animate-fade-in-up">
            {navLinks.map((l) => (
              <a
                key={l.label}
                href={l.href}
                className="block text-sm font-bold tracking-widest text-slate-300 hover:text-cyan-400 py-1 uppercase transition-colors"
                onClick={() => setMobileMenuOpen(false)}
              >
                {l.label}
              </a>
            ))}
            <div className="pt-4 border-t border-white/10 flex flex-col gap-3">
              <Link
                href="/login"
                className="w-full text-center py-2.5 rounded-xl border border-white/20 text-xs font-bold uppercase tracking-wider text-white hover:bg-white/5 transition-colors btn-press"
                onClick={() => setMobileMenuOpen(false)}
              >
                Login
              </Link>
              <Link
                href="/register"
                className="w-full text-center py-2.5 rounded-xl bg-cyan-500 text-slate-950 text-xs font-black uppercase tracking-wider shadow-lg hover:bg-cyan-400 transition-colors btn-press"
                onClick={() => setMobileMenuOpen(false)}
              >
                Get Started
              </Link>
            </div>
          </div>
        )}
      </header>


      {/* ============================================================
          SECTION 1: HERO (Dramatic North-East Misty Mountain Backdrop)
          ============================================================ */}
      <section id="hero" className="relative min-h-screen flex flex-col justify-between pt-28 pb-12 overflow-hidden">
        {/* Authentic Dramatic North-East Winding Mountain Highway Background (Uploaded by User) */}
        <div className="absolute inset-0 bg-cover bg-center bg-no-repeat z-0 scale-105 pointer-events-none"
             style={{
               backgroundImage: `url('/hero-mountain-road.jpg')`,
             }}
        />
        {/* Atmospheric subtle overlays matching the cloudy misty road lighting */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#07111F]/75 via-[#07111F]/20 to-[#07111F]/50 z-[1] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07111F] via-transparent to-[#07111F]/30 z-[1] pointer-events-none" />

        {/* Hero Top Badges & Right Stats */}
        <div className="relative z-10 max-w-[1400px] mx-auto px-6 w-full pt-6 flex items-start justify-between">
          
          {/* Smart Logistics Pill */}
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#0B1728]/85 border border-cyan-500/40 backdrop-blur-md text-[11px] font-mono font-bold tracking-widest text-cyan-300 uppercase shadow-lg animate-fade-in-up">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            <span>SMART LOGISTICS • RESILIENT NER • SAFER TOMORROW</span>
          </div>

          {/* Right Floating Satellite & Mission Monospace Stats */}
          <div className="hidden lg:flex flex-col items-end gap-4 animate-fade-in-up">
            <div className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-[#0B1728]/90 border border-cyan-500/40 backdrop-blur-md text-[11px] font-mono shadow-xl transition-all hover:border-cyan-400/70 hover-lift">
              <Satellite className="w-4 h-4 text-cyan-400 animate-spin" style={{ animationDuration: '18s' }} />
              <div className="flex flex-col text-right leading-tight">
                <span className="text-slate-300 font-bold">ISRO / INSAT-3D</span>
                <span className="text-cyan-400 font-bold text-[9px] tracking-wider">GEO-SPATIAL RADAR</span>
              </div>
            </div>
            <div className="text-right font-mono text-[11px] font-bold text-cyan-400/90 tracking-widest leading-loose drop-shadow-md">
              <p>REAL DATA</p>
              <p>SMART DECISIONS</p>
              <p>STRONGER REGIONS</p>
            </div>
          </div>
        </div>

        {/* Hero Main Content Row */}
        <div className="relative z-10 max-w-[1400px] mx-auto px-6 w-full my-auto py-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Column: Huge NEXORA Logo & Taglines */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* The Famous NEX[O]RA Big Wordmark */}
            <div className="flex items-center animate-hero-title">
              <NexoraHeroWordmark className="text-6xl sm:text-8xl md:text-9xl font-black text-white drop-shadow-[0_10px_25px_rgba(0,0,0,0.8)]" />
            </div>

            {/* Taglines */}
            <div className="space-y-1 animate-hero-title">
              <h2 className="text-xl sm:text-3xl lg:text-4xl font-black text-white uppercase tracking-tight drop-shadow-md">
                AI-POWERED LOGISTICS &amp; MONITORING
              </h2>
              <h2 className="text-xl sm:text-3xl lg:text-4xl font-black text-cyan-400 uppercase tracking-tight drop-shadow-[0_0_20px_rgba(6,182,212,0.4)]">
                FOR INDIA’S HILLY REGIONS
              </h2>
            </div>

            {/* Subtext */}
            <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed drop-shadow-md font-medium animate-hero-sub">
              Real-time intelligence. Smarter routes. Safer journeys. Connecting people, supplies, and opportunities — even through the toughest terrain.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-wrap items-center gap-4 pt-2 animate-hero-cta">
              <Link
                href="/login"
                className="px-7 py-3.5 rounded-xl font-black uppercase tracking-wider text-sm bg-gradient-to-r from-cyan-500 via-teal-400 to-cyan-500 hover:from-cyan-400 hover:to-teal-300 text-slate-950 shadow-xl shadow-cyan-500/25 transition-all flex items-center gap-2 btn-press hover:scale-[1.02]"
              >
                <span>EXPLORE NEXORA</span>
                <ArrowRight className="w-4 h-4 text-slate-950" />
              </Link>
              <button
                type="button"
                id="hero-watch-demo-btn"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setDemoOpen(true);
                }}
                className="px-6 py-3.5 rounded-xl font-bold uppercase tracking-wider text-sm bg-[#0B1728]/85 hover:bg-[#12223a] text-white border border-white/20 backdrop-blur-md transition-all flex items-center gap-2.5 shadow-lg btn-press hover:scale-[1.02] cursor-pointer relative z-20"
              >
                <div className="w-5 h-5 rounded-full bg-cyan-500/20 flex items-center justify-center">
                  <Play className="w-3 h-3 text-cyan-400 fill-cyan-400 ml-0.5" />
                </div>
                <span>WATCH DEMO</span>
              </button>
            </div>
          </div>

          {/* Right Column: Floating Telemetry Badges (Landslide Risk & Safer Route) */}
          <div className="lg:col-span-4 flex flex-col gap-4 max-w-sm lg:ml-auto w-full">
            
            {/* Landslide Risk Pill */}
            <div className="p-4 rounded-2xl bg-[#0B1728]/95 border border-rose-500/50 backdrop-blur-md shadow-2xl space-y-1 hover-lift transition-all animate-hero-card-1">
              <div className="flex items-center gap-2 text-[11px] font-mono font-bold text-rose-400 uppercase tracking-widest">
                <AlertTriangle className="w-4 h-4" />
                <span>LANDSLIDE RISK</span>
              </div>
              <p className="text-sm font-black text-white tracking-wide">ALTERNATE ROUTE ACTIVE</p>
            </div>

            {/* Safer Route Pill */}
            <div className="p-4 rounded-2xl bg-[#0B1728]/95 border border-emerald-500/50 backdrop-blur-md shadow-2xl space-y-1 hover-lift transition-all animate-hero-card-2">
              <div className="flex items-center gap-2 text-[11px] font-mono font-bold text-emerald-400 uppercase tracking-widest">
                <Navigation className="w-4 h-4" />
                <span>SAFER ROUTE (NH-15)</span>
              </div>
              <p className="text-sm font-black text-white tracking-wide">ETA 2h 18m • 0% Risk</p>
            </div>
          </div>
        </div>

        {/* Hero Bottom Strip: 6 Capability Cards (Compact Size Matching Screenshot) */}
        <div className="relative z-10 max-w-[1400px] mx-auto px-6 w-full pt-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 max-w-5xl">
            {[
              {
                icon: Radio,
                iconColor: 'text-emerald-400',
                cardClass: 'bg-[#091C22]/85 border-emerald-500/30 hover:border-emerald-400/60 shadow-md',
                label: 'MONITOR',
                desc: 'Real-time situational awareness',
              },
              {
                icon: Cpu,
                iconColor: 'text-purple-400',
                cardClass: 'bg-[#150F28]/85 border-purple-500/30 hover:border-purple-400/60 shadow-md',
                label: 'PREDICT',
                desc: 'AI-driven risk intelligence',
              },
              {
                icon: Navigation,
                iconColor: 'text-cyan-400',
                cardClass: 'bg-[#091928]/85 border-cyan-500/30 hover:border-cyan-400/60 shadow-md',
                label: 'OPTIMIZE',
                desc: 'Risk-aware route planning',
              },
              {
                icon: Truck,
                iconColor: 'text-amber-400',
                cardClass: 'bg-[#201708]/85 border-amber-500/30 hover:border-amber-400/60 shadow-md',
                label: 'TRACK',
                desc: 'Live vehicles & essential supplies',
              },
              {
                icon: AlertTriangle,
                iconColor: 'text-rose-400',
                cardClass: 'bg-[#220912]/85 border-rose-500/30 hover:border-rose-400/60 shadow-md',
                label: 'ALERT',
                desc: 'Timely multi-channel notifications',
              },
              {
                icon: ShieldCheck,
                iconColor: 'text-teal-400',
                cardClass: 'bg-[#08201E]/85 border-teal-500/30 hover:border-teal-400/60 shadow-md',
                label: 'RESPOND',
                desc: 'Coordinated action & support',
              },
            ].map((m, idx) => (
              <div
                key={m.label}
                style={{ animationDelay: `${350 + idx * 70}ms` }}
                className={`px-3 py-2.5 rounded-xl border backdrop-blur-xl transition-all duration-200 flex flex-col items-start text-left space-y-1.5 group hover-lift cursor-default animate-hero-bottom-card ${m.cardClass}`}
              >
                <m.icon className={`w-3.5 h-3.5 ${m.iconColor} transition-transform group-hover:scale-110`} />
                <div className="space-y-0.5">
                  <span className="text-[10px] font-mono font-bold text-white uppercase tracking-wider block leading-none">
                    {m.label}
                  </span>
                  <p className="text-[9px] text-slate-400 leading-tight">
                    {m.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* ============================================================
          SECTION 2: THE NEXORA MULTI-AGENT PIPELINE (North-East Lush Mountain Backdrop with Swooping Dashed Track)
          ============================================================ */}
      <section id="technology" className="relative py-28 px-6 overflow-hidden">
        {/* Authentic Green North-East Mountain Valley Backdrop (Tea plantation & rolling peaks of Assam / Meghalaya) */}
        <div className="absolute inset-0 bg-cover bg-center bg-no-repeat z-0 scale-105 brightness-110 contrast-105"
             style={{
               backgroundImage: `url('https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=2000&q=90')`,
             }}
        />
        {/* Clear transparent overlay so mountain landscape pops visibly */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#07111F]/70 via-[#07111F]/30 to-[#07111F]/75 z-[1]" />

        {/* Dynamic Curved Cyan Connecting Dashed Line (Matching Screenshot 3) */}
        <div className="absolute inset-0 pointer-events-none z-[2] hidden lg:block">
          <svg className="w-full h-full opacity-70" viewBox="0 0 1400 900" fill="none" preserveAspectRatio="none">
            <path
              d="M 50 250 C 250 180, 500 480, 800 380 C 1100 280, 1250 620, 1380 580"
              stroke="#06B6D4"
              strokeWidth="2.5"
              className="animate-dash-flow"
            />
          </svg>
        </div>

        <div className="relative z-10 max-w-[1400px] mx-auto">
          
          {/* Section Header */}
          <div className="text-center mb-16 space-y-4 reveal-on-scroll reveal-init">
            <h2 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight drop-shadow-lg">
              The NEXORA Multi-Agent Pipeline
            </h2>
            <p className="text-sm sm:text-base text-slate-200 max-w-3xl mx-auto leading-relaxed drop-shadow-md font-medium">
              From raw disaster signal ingestion to optimized bypass dispatch — six specialized agents collaborate autonomously with human-in-the-loop governance.
            </p>
          </div>

          {/* 6 Agent Cards in 3x2 Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {agentPipeline.map((agent, idx) => (
              <div
                key={agent.num}
                style={{ transitionDelay: `${idx * 80}ms` }}
                className="p-6 rounded-3xl bg-[#0B1728]/95 border border-white/20 backdrop-blur-xl hover:border-cyan-500/60 hover-lift space-y-4 shadow-2xl flex flex-col justify-between group reveal-on-scroll reveal-init"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-4xl font-black text-slate-400/50 font-mono group-hover:text-cyan-400/60 transition-colors">
                      {agent.num}
                    </span>
                    <span className={`px-3 py-1 rounded-full text-[10px] font-mono font-black uppercase tracking-wider border ${agent.badgeClass}`}>
                      {agent.badge}
                    </span>
                  </div>
                  <h3 className="text-lg font-black text-white">{agent.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-medium">{agent.desc}</p>
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center gap-2 text-[11px] font-mono text-cyan-400 font-bold">
                  <Sparkles className="w-3.5 h-3.5 flex-shrink-0 text-cyan-400" />
                  <span>{agent.highlight}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* ============================================================
          SECTION 3: TAILORED COMMAND PORTALS (Meghalaya Hill Ridges Backdrop)
          ============================================================ */}
      <section id="workflow" className="relative py-28 px-6 overflow-hidden">
        {/* Authentic Green Arunachal / Meghalaya Ridges Mountain Backdrop */}
        <div className="absolute inset-0 bg-cover bg-center bg-no-repeat z-0 scale-105 brightness-110 contrast-105"
             style={{
               backgroundImage: `url('https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=2000&q=90')`,
             }}
        />
        {/* Transparent overlay for high mountain visibility */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#07111F]/70 via-[#07111F]/30 to-[#07111F]/80 z-[1]" />

        <div className="relative z-10 max-w-[1400px] mx-auto">
          
          {/* Section Heading & Tag */}
          <div className="text-center mb-12 space-y-4 reveal-on-scroll reveal-init">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300 text-[10px] font-mono font-bold uppercase tracking-widest">
              <Shield className="w-3.5 h-3.5" />
              ROLE-BASED GOVERNANCE
            </div>
            <h2 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight drop-shadow-lg">
              Tailored Command Portals for <br className="hidden sm:inline" />
              Every Stakeholder
            </h2>
            <p className="text-sm sm:text-base text-slate-200 max-w-3xl mx-auto leading-relaxed drop-shadow-md font-medium">
              Strictly partitioned dashboards ensuring secure, role-appropriate information access for military, state disaster, logistics, and citizens.
            </p>
          </div>

          {/* 4 Portals Interactive Switcher Tabs */}
          <div className="flex flex-wrap justify-center gap-3 mb-10 reveal-on-scroll reveal-init">
            {portalTabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setActivePortal(t.key)}
                className={`px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer btn-press ${
                  activePortal === t.key
                    ? 'bg-cyan-500 text-slate-950 shadow-xl shadow-cyan-500/30 scale-105'
                    : 'bg-[#0B1728]/95 border border-white/20 text-slate-200 hover:border-cyan-500/40 hover:text-white hover:scale-[1.02]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Portal Feature Card & Telemetry Panel */}
          <div key={activePortal} className="rounded-3xl bg-[#0B1728]/95 border border-white/20 backdrop-blur-2xl p-8 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-2xl reveal-on-scroll reveal-init animate-fade-in-up">
            
            {/* Left Column: Incident Command Info */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 text-[10px] font-mono font-black uppercase tracking-wider">
                {portal.badge}
              </div>
              <h3 className="text-2xl sm:text-3xl font-black text-white">{portal.title}</h3>
              <ul className="space-y-3.5">
                {portal.bullets.map((b, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-slate-200 leading-relaxed font-medium">
                    <CheckCircle2 className="w-5 h-5 text-cyan-400 flex-shrink-0 mt-0.5" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              
              <div className="flex flex-wrap items-center gap-4 pt-4">
                <Link
                  href={portal.link}
                  className="px-6 py-3.5 rounded-xl font-black uppercase tracking-wider text-xs bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-500/25 transition-all flex items-center gap-2 btn-press hover:scale-[1.02]"
                >
                  <span>{portal.cta}</span>
                  <ArrowRight className="w-4 h-4 text-slate-950" />
                </Link>
                <Link
                  href="/register"
                  className="text-xs font-bold text-slate-300 hover:text-white uppercase tracking-wider transition-colors py-2 px-3 hover:underline"
                >
                  REQUEST CREDENTIALS →
                </Link>
              </div>
            </div>

            {/* Right Column: Telemetry Hub Display */}
            <div className="lg:col-span-5 rounded-2xl bg-[#07111F]/95 border border-white/15 p-6 space-y-5 shadow-inner hover-lift">
              <div className="flex items-center justify-between text-[11px] font-mono border-b border-white/10 pb-4">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="font-black text-white tracking-widest">{portal.telemetry.hub}</span>
                </div>
                <span className="text-cyan-400 font-bold">LAT: {portal.telemetry.lat} | LNG: {portal.telemetry.lng}</span>
              </div>

              <div className="space-y-4 text-xs font-mono">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 uppercase text-[10px] tracking-wider">CORRIDOR STATUS:</span>
                  <span className={`font-black uppercase tracking-wider ${portal.telemetry.corridorColor}`}>{portal.telemetry.corridor}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 uppercase text-[10px] tracking-wider">DISPATCH QUEUE:</span>
                  <span className={`font-black uppercase tracking-wider ${portal.telemetry.dispatchColor}`}>{portal.telemetry.dispatch}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 uppercase text-[10px] tracking-wider">OFFLINE MODES:</span>
                  <span className={`font-black uppercase tracking-wider ${portal.telemetry.offlineColor}`}>{portal.telemetry.offline}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>


      {/* ============================================================
          SECTION 4: CORE PLATFORM FEATURES (Sikkim Snow & Valley Backdrop)
          ============================================================ */}
      <section id="features" className="relative py-28 px-6 overflow-hidden">
        {/* Authentic Mountain Valley Backdrop */}
        <div className="absolute inset-0 bg-cover bg-center bg-no-repeat z-0 scale-105 brightness-110 contrast-105"
             style={{
               backgroundImage: `url('https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=2000&q=90')`,
             }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#07111F]/70 via-[#07111F]/30 to-[#07111F]/80 z-[1]" />

        <div className="relative z-10 max-w-[1400px] mx-auto">
          
          <div className="text-center mb-16 space-y-4 reveal-on-scroll reveal-init">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-mono font-bold uppercase tracking-widest">
              <Sparkles className="w-3.5 h-3.5" />
              SYSTEM CAPABILITIES
            </div>
            <h2 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight drop-shadow-lg">
              Core Platform Features
            </h2>
            <p className="text-sm sm:text-base text-slate-200 max-w-3xl mx-auto leading-relaxed drop-shadow-md font-medium">
              Engineered specifically for disaster intelligence, resilient supply chains, and GIS operations in extreme terrain.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {[
              { icon: Radio, color: 'text-rose-400 bg-rose-500/10 border-rose-500/30', title: '24/7 Disaster Monitoring', desc: 'Continuous geospatial surveillance across all 8 North Eastern states with live hazard feeds.' },
              { icon: Navigation, color: 'text-amber-400 bg-amber-500/10 border-amber-500/30', title: 'AI Route Optimization', desc: 'Dijkstra graph solver calculates low-risk detour corridors in under 10 seconds.' },
              { icon: Truck, color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30', title: 'Real-time Vehicle Tracking', desc: 'Live GPS vector telemetry monitoring fleet positions, average transit speeds, and ETA predictions.' },
              { icon: Package, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30', title: 'Essential Supply Management', desc: 'Ranked cargo dispatch ensuring emergency medicine and food receive top transit clearance.' },
              { icon: WifiOff, color: 'text-purple-400 bg-purple-500/10 border-purple-500/30', title: 'Offline-First Field Reporting', desc: 'IndexedDB client cache preserves field damage reports and photos, auto syncing upon reconnect.' },
              { icon: MessageSquare, color: 'text-teal-400 bg-teal-500/10 border-teal-500/30', title: 'AI Decision Copilot', desc: 'Natural language operational intelligence grounded in live PostGIS database queries.' },
              { icon: Satellite, color: 'text-blue-400 bg-blue-500/10 border-blue-500/30', title: 'Government Alert Integration', desc: 'Seamless ingestion of Common Alerting Protocol (CAP) and SACHET multilingual emergency feeds.' },
              { icon: Map, color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30', title: 'GIS & PostGIS Intelligence', desc: 'Interactive MapLibre GL mapping with live layers for road blockages, hubs, and weather.' },
              { icon: Cpu, color: 'text-pink-400 bg-pink-500/10 border-pink-500/30', title: 'Multi-Agent Response', desc: 'Specialized AI agents operating sequentially from detection to dispatch.' },
              { icon: Zap, color: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30', title: 'Disruption Simulator', desc: 'Interactive test bench to simulate landslide triggers and validate alternate routing algorithms.' },
            ].map((f, idx) => (
              <div
                key={f.title}
                style={{ transitionDelay: `${(idx % 5) * 70}ms` }}
                className="p-6 rounded-3xl bg-[#0B1728]/95 border border-white/15 backdrop-blur-xl hover:border-cyan-500/50 hover-lift space-y-3 shadow-xl reveal-on-scroll reveal-init"
              >
                <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center ${f.color} transition-transform group-hover:scale-110`}>
                  <f.icon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-black text-white">{f.title}</h3>
                <p className="text-xs text-slate-200 leading-relaxed font-medium">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* ============================================================
          SECTION 5: OPERATIONAL USE CASES (Mizoram High Passes Backdrop)
          ============================================================ */}
      <section id="impact" className="relative py-28 px-6 overflow-hidden">
        {/* Authentic North-East Misty Mountain Backdrop */}
        <div className="absolute inset-0 bg-cover bg-center bg-no-repeat z-0 scale-105 brightness-110 contrast-105"
             style={{
               backgroundImage: `url('https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?auto=format&fit=crop&w=2000&q=90')`,
             }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#07111F]/70 via-[#07111F]/30 to-[#07111F]/80 z-[1]" />

        <div className="relative z-10 max-w-[1400px] mx-auto">
          
          <div className="text-center mb-16 space-y-4 reveal-on-scroll reveal-init">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 text-[10px] font-mono font-bold uppercase tracking-widest">
              <Globe className="w-3.5 h-3.5" />
              REAL-WORLD SCENARIOS
            </div>
            <h2 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight drop-shadow-lg">
              Operational Use Cases
            </h2>
            <p className="text-sm sm:text-base text-slate-200 max-w-3xl mx-auto leading-relaxed drop-shadow-md font-medium">
              How emergency response units, logistics operators, and civil authorities leverage NEXORA in active disaster events.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { badge: 'PRIORITY 1', badgeClass: 'bg-rose-950/60 text-rose-300 border-rose-500/40', title: 'Emergency Medicine Delivery', desc: 'Life-saving vaccine shipments from Guwahati to Tawang Depot routed via alternate low-hazard valleys during sudden Sela Pass closures.' },
              { badge: 'FLOOD HAZARD', badgeClass: 'bg-blue-950/60 text-blue-300 border-blue-500/40', title: 'Monsoon Flood Response', desc: 'Brahmaputra river submergence triggers automatic rerouting of food supply convoys, identifying safe high-ground corridors in under 10 seconds.' },
              { badge: 'ROAD CLOSURE', badgeClass: 'bg-amber-950/60 text-amber-300 border-amber-500/40', title: 'Landslide Highway Bypass', desc: 'NH-13 blockage detected via field officer camera uploads; traffic redirected to secondary arterial links before bottlenecks form.' },
              { badge: 'SUPPLY CHAIN', badgeClass: 'bg-teal-950/60 text-teal-300 border-teal-500/40', title: 'Remote District Supply Assurance', desc: 'Isolated depots in Mizoram and Arunachal Pradesh maintained through multi-hub staging and prioritized fleet allocation.' },
              { badge: 'OFFLINE SYNC', badgeClass: 'bg-purple-950/60 text-purple-300 border-purple-500/40', title: 'Ground Field Incident Reporting', desc: 'Field Officers document slope collapses offline with GPS stamps and photo evidence, securely syncing immediately on cell signal restoration.' },
              { badge: 'COORDINATION', badgeClass: 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40', title: 'Inter-Agency Emergency Planning', desc: 'Control Room Officers coordinate civil administration, SDRF, and logistics fleets through unified spatial situational awareness.' },
            ].map((u, idx) => (
              <div
                key={u.title}
                style={{ transitionDelay: `${(idx % 3) * 90}ms` }}
                className="p-6 rounded-3xl bg-[#0B1728]/95 border border-white/15 backdrop-blur-xl hover:border-cyan-500/50 hover-lift space-y-4 shadow-xl flex flex-col justify-between reveal-on-scroll reveal-init"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center transition-colors group-hover:border-cyan-400/50">
                      <MapPin className="w-5 h-5 text-cyan-400" />
                    </div>
                    <span className={`px-3 py-1 rounded-full text-[10px] font-mono font-black uppercase tracking-wider border ${u.badgeClass}`}>
                      {u.badge}
                    </span>
                  </div>
                  <h3 className="text-base font-black text-white">{u.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-medium">{u.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* ============================================================
          SECTION 6: READY TO PROTECT NORTH EASTERN LIFELINES? (User Uploaded Mountain Backdrop)
          ============================================================ */}
      <section className="relative py-32 px-6 overflow-hidden text-center">
        {/* Authentic Mountain Valley Cloud Backdrop Uploaded by User */}
        <div className="absolute inset-0 bg-cover bg-center bg-no-repeat z-0 scale-105"
             style={{
               backgroundImage: `url('/cta-mountain-bg.jpg')`,
             }}
        />
        {/* Deep atmospheric dark gradient overlays matching screenshot */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#050D18] via-[#07111F]/50 to-[#07111F]/75 z-[1]" />

        <div className="relative z-10 max-w-4xl mx-auto space-y-7 reveal-on-scroll reveal-init">
          
          {/* Centered Nexora Emblem Badge */}
          <div className="inline-flex items-center justify-center p-3.5 rounded-2xl bg-[#0B1728]/90 border border-cyan-500/30 shadow-2xl backdrop-blur-md transition-all hover:scale-105 hover:border-cyan-400/60">
            <NexoraIcon className="w-10 h-10" />
          </div>

          {/* Heading */}
          <h2 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight drop-shadow-[0_4px_20px_rgba(0,0,0,0.8)]">
            Ready to Protect North Eastern Lifelines?
          </h2>

          {/* Subtitle */}
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed drop-shadow-md">
            Deploy NEXORA across state emergency operations centers, district headquarters, and regional logistics fleets today.
          </p>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              href="/login"
              className="px-8 py-4 rounded-xl font-black uppercase tracking-wider text-xs sm:text-sm bg-gradient-to-r from-cyan-500 via-teal-400 to-cyan-500 hover:from-cyan-400 hover:to-teal-300 text-slate-950 shadow-xl shadow-cyan-500/25 transition-all flex items-center gap-2 btn-press hover:scale-[1.02]"
            >
              <span>LAUNCH COMMAND CENTER</span>
              <ArrowRight className="w-4 h-4 text-slate-950" />
            </Link>
            <Link
              href="/register"
              className="px-8 py-4 rounded-xl font-bold uppercase tracking-wider text-xs sm:text-sm bg-[#0B1728]/85 hover:bg-[#12223a] text-white border border-white/20 backdrop-blur-md transition-all shadow-lg btn-press hover:scale-[1.02]"
            >
              CREATE ACCOUNT
            </Link>
          </div>
        </div>
      </section>


      {/* ============================================================
          FOOTER (Matching Screenshot Layout)
          ============================================================ */}
      <footer id="contact" className="border-t border-white/10 py-10 px-6 bg-[#050D18] relative z-10 reveal-on-scroll reveal-init">
        <div className="max-w-[1400px] mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-xs">
          
          {/* Left: Branding */}
          <div className="flex items-center gap-3">
            <NexoraIcon className="w-8 h-8" />
            <div>
              <span className="text-base font-black tracking-widest text-white">NEXORA</span>
              <span className="block text-[9px] font-mono uppercase tracking-widest text-emerald-400 font-semibold">
                SIH26002 • SMART INDIA HACKATHON
              </span>
            </div>
          </div>

          {/* Center: Ministry Attribution */}
          <div className="text-center text-[11px] text-slate-400 font-medium">
            Built for Ministry of Development of North Eastern Region (MDoNER) &amp; Disaster Management Authorities
          </div>

          {/* Right: Quick Links */}
          <div className="flex items-center gap-4 text-[11px] font-bold text-slate-300">
            <Link href="/login" className="hover:text-cyan-400 transition-colors">Sign In</Link>
            <span className="text-slate-600">•</span>
            <Link href="/register" className="hover:text-cyan-400 transition-colors">Register</Link>
            <span className="text-slate-600">•</span>
            <a href="#hero" className="hover:text-cyan-400 transition-colors flex items-center gap-1">
              Top ↑
            </a>
          </div>

        </div>
      </footer>

      {/* NEXORA Demo Video Modal */}
      <VideoModal
        isOpen={demoOpen}
        onClose={() => setDemoOpen(false)}
        videoSrc="/videos/nexora-demo.mp4"
        title="NEXORA — AI Logistics & Command Platform Demo"
      />
    </div>
  );
}
