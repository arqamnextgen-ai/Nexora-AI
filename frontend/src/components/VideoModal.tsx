'use client';

import React, { useEffect, useRef, useState } from 'react';
import { X, Play, AlertCircle, Film, Sparkles, Volume2, Maximize } from 'lucide-react';
import { NexoraIcon } from './NexoraLogo';

interface VideoModalProps {
  isOpen: boolean;
  onClose: () => void;
  videoSrc?: string;
  title?: string;
}

export default function VideoModal({
  isOpen,
  onClose,
  videoSrc = '/videos/nexora-demo.mp4',
  title = 'NEXORA — AI Logistics & Command Platform Demo',
}: VideoModalProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Close on ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'auto';
    };
  }, [isOpen, onClose]);

  // Pause video on close
  useEffect(() => {
    if (!isOpen && videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
    if (isOpen) {
      setHasError(false);
      setIsLoading(true);
      if (videoRef.current) {
        videoRef.current.currentTime = 0;
        videoRef.current.play().catch(() => {});
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-6 bg-black/90 backdrop-blur-lg animate-fade-in select-none"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="relative w-full max-w-4xl bg-[#07111F] border border-cyan-500/30 rounded-2xl shadow-2xl overflow-hidden flex flex-col transition-all duration-300 transform scale-100 animate-fade-in-up"
        onClick={(e) => e.stopPropagation()}
        style={{
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.95), 0 0 35px rgba(0, 229, 255, 0.25)',
        }}
      >
        {/* Modal Top Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#0D1828]/95 border-b border-white/10 flex-shrink-0">
          <div className="flex items-center gap-3">
            <NexoraIcon className="w-6 h-6 flex-shrink-0" />
            <div>
              <h3 className="text-xs sm:text-sm font-black tracking-wide text-white flex items-center gap-2">
                <span>{title}</span>
              </h3>
              <p className="text-[10px] font-mono text-emerald-400 font-bold uppercase tracking-wider">
                System Walkthrough &amp; Simulation
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
            title="Close (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Video Player / Fallback Screen */}
        <div className="relative w-full aspect-video bg-black flex items-center justify-center overflow-hidden">
          {!hasError ? (
            <video
              ref={videoRef}
              src={videoSrc}
              controls
              autoPlay
              playsInline
              className="w-full h-full object-contain"
              onCanPlay={() => setIsLoading(false)}
              onError={(e) => {
                console.warn('Video load error fallback:', e);
                setHasError(true);
                setIsLoading(false);
              }}
            >
              <source src={videoSrc} type="video/mp4" />
              <source src="/videos/WhatsApp%20Video%202026-08-29%20at%2016.44.05.mp4" type="video/mp4" />
              Your browser does not support the video tag.
            </video>
          ) : (
            /* Clean "Demo Video Coming Soon" Fallback State */
            <div className="w-full h-full flex flex-col items-center justify-center p-6 sm:p-10 text-center bg-gradient-to-b from-[#0B1728] via-[#07111F] to-[#040911] text-slate-100 space-y-4">
              <div className="relative">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shadow-xl shadow-cyan-500/10">
                  <Film className="w-8 h-8 sm:w-10 sm:h-10 text-cyan-400" />
                </div>
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-400 animate-pulse border-2 border-[#07111F]" />
              </div>

              <div className="space-y-1.5 max-w-md">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono text-[10px] font-bold uppercase tracking-widest">
                  <Sparkles className="w-3 h-3" />
                  <span>Interactive Walkthrough</span>
                </div>
                <h4 className="text-lg sm:text-xl font-black text-white tracking-tight">
                  Demo Video Coming Soon
                </h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  The NEXORA operational walkthrough video is set to load directly from your assets folder.
                </p>
              </div>

              <div className="p-3 bg-white/5 border border-white/10 rounded-xl text-[11px] font-mono text-slate-300 max-w-lg w-full flex items-center justify-between gap-3 text-left">
                <div className="truncate">
                  <span className="text-slate-500 block text-[9px] uppercase font-bold">Video File Path</span>
                  <span className="text-cyan-300 font-bold">frontend/public/videos/nexora-demo.mp4</span>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-bold flex-shrink-0">
                  Ready
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Modal Bottom Bar */}
        <div className="px-5 py-3 bg-[#0D1828]/95 border-t border-white/10 flex items-center justify-between text-[11px] font-mono text-slate-400 flex-shrink-0">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            NEXORA AI Engine • SIH26002
          </span>
          <span className="text-slate-500">Press ESC or click outside to close</span>
        </div>
      </div>
    </div>
  );
}
