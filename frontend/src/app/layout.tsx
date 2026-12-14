'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';
import AskNexora from '../components/AskNexora';
import { AuthProvider } from '../lib/AuthContext';
import './globals.css';

// Pages that bypass the dashboard shell (no sidebar/navbar)
const PUBLIC_PATHS = ['/', '/login', '/register'];

function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [assistantOpen, setAssistantOpen] = useState(false);

  const isPublicPath = PUBLIC_PATHS.some(p =>
    pathname === p || pathname.startsWith('/login') || pathname.startsWith('/register')
  );

  if (isPublicPath) {
    return (
      <body className="min-h-screen bg-[#07111F] text-[#E9EEF2]">
        <main>{children}</main>
      </body>
    );
  }

  return (
    <body className="bg-[#07111F] text-slate-100 flex min-h-screen overflow-hidden font-sans relative">
      {/* Coherent Mountain Highway & Atmospheric Scrim Background */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none">
        <div
          className="absolute inset-0 bg-cover bg-no-repeat transition-transform duration-1000 scale-100 opacity-70 animate-bg-parallax"
          style={{
            backgroundImage: `url('/images/dashboard-mountain-bg.jpg')`,
            backgroundPosition: 'center 35%',
          }}
        />

        {/* AI Logistics Intelligence Ambient Layer (Subtle faint data nodes & telemetry grid) */}
        <div className="absolute inset-0 z-[1] opacity-15 pointer-events-none animate-data-ambience">
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="ner-grid" width="80" height="80" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1.5" fill="#00E5FF" opacity="0.6" />
                <path d="M 80 0 L 0 0 0 80" fill="none" stroke="rgba(16, 185, 129, 0.15)" strokeWidth="0.5" strokeDasharray="3 5" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#ner-grid)" />
          </svg>
        </div>

        {/* Controlled dark overlays for high contrast and readability */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#07111F]/85 via-[#07111F]/55 to-[#07111F]/75 z-[2]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07111F]/90 via-transparent to-[#07111F]/50 z-[2]" />
      </div>

      <Sidebar onOpenAssistant={() => setAssistantOpen(true)} />
      <div className="flex-1 flex flex-col h-screen overflow-hidden relative z-10">
        <Navbar onOpenAssistant={() => setAssistantOpen(true)} />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 scrollbar-thin animate-dash-content">
          {children}
        </main>
      </div>
      <AskNexora isOpen={assistantOpen} onClose={() => setAssistantOpen(false)} />
    </body>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <title>NEXORA — AI-Powered Logistics & Monitoring for India’s Hilly Regions</title>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <meta name="description" content="NEXORA (SIH26002) — Spatial Logistics & Route Intelligence Platform for India's North Eastern Region. Real-time disaster monitoring, multi-agent route optimization, and essential supply management." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <AuthProvider>
        <DashboardShell>
          {children}
        </DashboardShell>
      </AuthProvider>
    </html>
  );
}
