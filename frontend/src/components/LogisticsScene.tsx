'use client';

import React from 'react';
import { Mountain, ShieldCheck, Layers, Radio, Shield } from 'lucide-react';
import { NexoraLogo, NexoraIcon } from './NexoraLogo';

interface LogisticsSceneProps {
  subtitle?: string;
  activeContext?: string;
}

/**
 * Pure Mountain Environment Visual for the Left Side of Auth Screens
 * 
 * STRICT COMPLIANCE:
 * - Contains ONLY pure mountainous wilderness, layered green hills, mist, and cloudy atmosphere.
 * - ZERO trucks, ZERO roads, ZERO highways, ZERO vehicles on the left side.
 * - Hierarchy: Mountains → Brand → Mission.
 */
export default function LogisticsScene({
  subtitle = 'REAL-TIME ARTERIAL CORRIDOR INTELLIGENCE',
  activeContext = 'North Eastern Regional Command Grid · SIH26002',
}: LogisticsSceneProps) {
  return (
    <div className="relative w-full h-full min-h-[640px] flex flex-col justify-between p-8 sm:p-12 lg:p-14 overflow-hidden bg-white text-slate-100 select-none">

      {/* 1. Pure Atmospheric North-Eastern Wilderness Mountain Landscape (NO roads, NO vehicles) */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-transform duration-1000 scale-100"
        style={{
          backgroundImage: `url('/images/login-mountains-left.jpg'), url('/images/mountain.jpg')`,
        }}
      />

      {/* Deep Cinematic Atmosphere & Subtle Vignette */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#07111F]/80 via-[#07111F]/40 to-transparent pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#07111F] via-[#07111F]/30 to-transparent pointer-events-none" />
      <div className="absolute inset-0 bg-emerald-950/15 pointer-events-none" />

      {/* 2. Top Header Brand Lockup */}
      <div className="relative z-10 space-y-3">
        <NexoraLogo
          iconClassName="w-10 h-10 shadow-glow-cyan"
          textClassName="text-2xl font-black tracking-widest text-white leading-none"
          taglineClassName="text-[10px] font-mono text-emerald-400 tracking-widest uppercase font-semibold leading-tight mt-1"
        />

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-950/70 border border-emerald-500/30 backdrop-blur-md">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[10px] font-mono text-slate-300 font-bold uppercase tracking-wider">
            {activeContext}
          </span>
        </div>
      </div>

      {/* 3. Central Mission & Geographic Intelligence Statement */}
      <div className="relative z-10 my-auto py-10 max-w-lg space-y-4">
        <p className="text-[11px] font-mono uppercase tracking-widest text-emerald-400 font-bold flex items-center gap-2">
          <span>{subtitle}</span>
        </p>

        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white leading-[1.12] tracking-tight">
          Connecting Lifelines <br />
          Across Challenging <br />
          <span className="text-emerald-400">Mountain Terrain.</span>
        </h2>

        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          Automated multi-agent routing keeps emergency medicines, oxygen supplies, and critical food convoys moving even during sudden landslides and flash floods.
        </p>

        {/* Tactical Badges */}
        <div className="flex flex-wrap gap-2.5 pt-3">
          <span className="px-3 py-1 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider bg-slate-900/80 border border-cyan-500/30 text-cyan-400 backdrop-blur-md">
            POSTGIS SPATIAL ENGINE
          </span>
          <span className="px-3 py-1 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider bg-slate-900/80 border border-emerald-500/30 text-emerald-400 backdrop-blur-md">
            OFFLINE INDEXEDDB SYNC
          </span>
          <span className="px-3 py-1 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider bg-slate-900/80 border border-amber-500/30 text-amber-400 backdrop-blur-md">
            6-AGENT ORCHESTRATION
          </span>
        </div>
      </div>

      {/* 4. Bottom Government & Compliance Footer */}
      <div className="relative z-10 pt-4 border-t border-slate-200 flex items-center justify-between text-[10px] font-mono text-slate-400">
        <div className="flex items-center gap-2">
          <Shield className="w-3.5 h-3.5 text-slate-400" />
          <span>Smart India Hackathon 2026 • Ministry of Development of NER</span>
        </div>
      </div>

    </div>
  );
}