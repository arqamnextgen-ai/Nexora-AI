'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Mic, Volume2, VolumeX, Square, RefreshCw, AlertCircle, Radio
} from 'lucide-react';
import { speechService, SpeechLanguage } from '../lib/speech';

export type VoiceState = 'IDLE' | 'LISTENING' | 'PROCESSING' | 'SPEAKING' | 'ERROR';

export interface VoiceAssistantButtonProps {
  onTranscriptComplete?: (transcript: string, language: SpeechLanguage) => void;
  onInterimTranscript?: (transcript: string) => void;
  onListeningStateChange?: (isListening: boolean) => void;
  isProcessing?: boolean;
  activeSpeechText?: string | null;
  className?: string;
  variant?: 'compact' | 'full' | 'floating';
  language?: SpeechLanguage;
  onLanguageChange?: (lang: SpeechLanguage) => void;
  autoSpeak?: boolean;
  onToggleAutoSpeak?: (enabled: boolean) => void;
}

export default function VoiceAssistantButton({
  onTranscriptComplete,
  onInterimTranscript,
  onListeningStateChange,
  isProcessing = false,
  activeSpeechText = null,
  className = '',
  variant = 'compact',
  language = 'en-IN',
  onLanguageChange,
  autoSpeak = true,
  onToggleAutoSpeak,
}: VoiceAssistantButtonProps) {
  const [state, setState] = useState<VoiceState>('IDLE');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState<boolean>(true);
  const [currentLang, setCurrentLang] = useState<SpeechLanguage>(language);
  const [isAutoSpeak, setIsAutoSpeak] = useState<boolean>(autoSpeak);
  const [transcriptBuffer, setTranscriptBuffer] = useState<string>('');

  const mountedRef = useRef<boolean>(true);
  const transcriptBufferRef = useRef<string>('');

  useEffect(() => {
    mountedRef.current = true;
    const supported = speechService.isRecognitionSupported();
    setIsSupported(supported);
    return () => {
      mountedRef.current = false;
      speechService.stopListening();
      speechService.stopSpeaking();
    };
  }, []);

  useEffect(() => {
    setCurrentLang(language);
  }, [language]);

  useEffect(() => {
    setIsAutoSpeak(autoSpeak);
  }, [autoSpeak]);

  useEffect(() => {
    if (isProcessing) {
      setState('PROCESSING');
      onListeningStateChange?.(false);
    } else if (state === 'PROCESSING') {
      setState('IDLE');
    }
  }, [isProcessing, onListeningStateChange, state]);

  // Handle speaking trigger if text changes
  useEffect(() => {
    if (activeSpeechText && isAutoSpeak && speechService.isSynthesisSupported()) {
      setState('SPEAKING');
      speechService.speak(activeSpeechText, currentLang, {
        onStart: () => {
          if (mountedRef.current) setState('SPEAKING');
        },
        onEnd: () => {
          if (mountedRef.current) setState('IDLE');
        },
        onError: () => {
          if (mountedRef.current) setState('IDLE');
        },
      });
    }
  }, [activeSpeechText, isAutoSpeak, currentLang]);

  const handleToggleListening = useCallback(() => {
    if (!isSupported) {
      setErrorMessage('Speech recognition is not supported in this browser. Please use Chrome or Edge.');
      setState('ERROR');
      return;
    }

    if (state === 'SPEAKING') {
      speechService.stopSpeaking();
      setState('IDLE');
      return;
    }

    if (state === 'LISTENING') {
      speechService.stopListening();
      setState('IDLE');
      onListeningStateChange?.(false);
      const pendingText = transcriptBufferRef.current.trim();
      if (pendingText) {
        setState('PROCESSING');
        onTranscriptComplete?.(pendingText, currentLang);
      }
      return;
    }

    setErrorMessage(null);
    setTranscriptBuffer('');
    transcriptBufferRef.current = '';

    const started = speechService.startListening(
      {
        onStart: () => {
          if (mountedRef.current) {
            setState('LISTENING');
            onListeningStateChange?.(true);
          }
        },
        onTranscript: (transcript, isFinal) => {
          if (!mountedRef.current) return;
          setTranscriptBuffer(transcript);
          transcriptBufferRef.current = transcript;
          onInterimTranscript?.(transcript);

          if (isFinal && transcript.trim()) {
            setState('PROCESSING');
            onListeningStateChange?.(false);
            onTranscriptComplete?.(transcript.trim(), currentLang);
          }
        },
        onError: (err, type) => {
          if (!mountedRef.current) return;
          setErrorMessage(err);
          setState('ERROR');
          onListeningStateChange?.(false);
          setTimeout(() => {
            if (mountedRef.current) {
              setState((prev) => {
                if (prev === 'ERROR') {
                  setErrorMessage(null);
                  return 'IDLE';
                }
                return prev;
              });
            }
          }, 4000);
        },
        onEnd: () => {
          if (mountedRef.current) {
            setState((prev) => (prev === 'LISTENING' ? 'IDLE' : prev));
            onListeningStateChange?.(false);
          }
        },
      },
      currentLang
    );

    if (!started) {
      setState('ERROR');
    }
  }, [state, isSupported, currentLang, onTranscriptComplete, onInterimTranscript, onListeningStateChange]);

  const handleStopSpeaking = () => {
    speechService.stopSpeaking();
    setState('IDLE');
  };

  const handleLangToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextLang: SpeechLanguage = currentLang === 'en-IN' ? 'hi-IN' : 'en-IN';
    setCurrentLang(nextLang);
    onLanguageChange?.(nextLang);
  };

  const handleAutoSpeakToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextAuto = !isAutoSpeak;
    setIsAutoSpeak(nextAuto);
    onToggleAutoSpeak?.(nextAuto);
    if (!nextAuto) {
      speechService.stopSpeaking();
      if (state === 'SPEAKING') setState('IDLE');
    }
  };

  return (
    <div className={`relative inline-flex items-center gap-2 ${className}`}>
      {/* Unsupported Browser Warning Pill */}
      {!isSupported && (
        <div className="flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 border border-amber-200 rounded-lg text-amber-700 text-[10px] font-mono font-semibold" title="Web Speech API unavailable in this browser">
          <AlertCircle className="w-3 h-3 text-amber-500 flex-shrink-0" />
          <span>Voice requires Chrome/Edge</span>
        </div>
      )}

      {/* Main Action Button */}
      <button
        type="button"
        onClick={handleToggleListening}
        disabled={!isSupported}
        aria-label={
          state === 'LISTENING'
            ? 'Stop Listening & Send'
            : state === 'SPEAKING'
            ? 'Stop Speaking'
            : state === 'PROCESSING'
            ? 'Processing Voice Command'
            : 'Start Voice Assistant'
        }
        className={`group relative flex items-center justify-center transition-all duration-200 select-none cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
          variant === 'floating'
            ? 'w-13 h-13 rounded-2xl shadow-xl'
            : variant === 'full'
            ? 'px-4 py-2.5 rounded-xl text-xs font-bold'
            : 'w-10 h-10 rounded-xl'
        } ${
          state === 'LISTENING'
            ? 'bg-red-500 text-white shadow-lg shadow-red-500/30 scale-105 animate-pulse'
            : state === 'PROCESSING'
            ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/20'
            : state === 'SPEAKING'
            ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-500/30'
            : state === 'ERROR'
            ? 'bg-red-100 text-red-600 border border-red-300'
            : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
        }`}
        title={
          state === 'LISTENING'
            ? 'Listening to your voice... Click to finish and send'
            : state === 'PROCESSING'
            ? 'Analyzing live operational intelligence...'
            : state === 'SPEAKING'
            ? 'Speaking response. Click to mute'
            : 'Click to speak to NEXORA Command Center (English / Hindi)'
        }
      >
        {/* Animated Pulse Waves for LISTENING */}
        {state === 'LISTENING' && (
          <>
            <span className="absolute inset-0 rounded-xl bg-red-400 opacity-60 animate-ping" />
            <span className="absolute -inset-1 rounded-2xl border-2 border-red-400 opacity-75 animate-pulse" />
          </>
        )}

        {/* Orbiting Beacon for PROCESSING */}
        {state === 'PROCESSING' && (
          <span className="absolute inset-0 rounded-xl border border-amber-300 animate-spin" />
        )}

        {/* Sound Waves for SPEAKING */}
        {state === 'SPEAKING' && (
          <span className="absolute -top-1 -right-1 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-cyan-500" />
          </span>
        )}

        {/* Icon based on state */}
        <div className="relative z-10 flex items-center gap-2">
          {state === 'LISTENING' ? (
            <Radio className="w-4 h-4 animate-pulse" />
          ) : state === 'PROCESSING' ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : state === 'SPEAKING' ? (
            <Volume2 className="w-4 h-4 animate-bounce" />
          ) : state === 'ERROR' ? (
            <AlertCircle className="w-4 h-4" />
          ) : (
            <Mic className="w-4 h-4 group-hover:scale-110 transition-transform" />
          )}

          {variant === 'full' && (
            <span className="font-mono tracking-wide uppercase">
              {state === 'LISTENING'
                ? 'Listening...'
                : state === 'PROCESSING'
                ? 'Processing...'
                : state === 'SPEAKING'
                ? 'Speaking...'
                : 'Voice Command'}
            </span>
          )}
        </div>
      </button>

      {/* Language Toggle Badge */}
      {isSupported && (
        <button
          type="button"
          onClick={handleLangToggle}
          title={`Switch Voice Language (Current: ${currentLang === 'en-IN' ? 'English (India)' : 'Hindi / Hinglish (India)'})`}
          className={`px-2 py-1 text-[10px] font-mono font-bold rounded-lg border transition-colors cursor-pointer ${
            currentLang === 'hi-IN'
              ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
              : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
          }`}
        >
          {currentLang === 'en-IN' ? 'EN-IN' : 'HI-IN'}
        </button>
      )}

      {/* Stop Speaking / Audio Toggle Button */}
      {state === 'SPEAKING' ? (
        <button
          type="button"
          onClick={handleStopSpeaking}
          title="Stop Spoken Audio"
          className="p-2 rounded-lg bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 transition-all border border-slate-200 cursor-pointer"
        >
          <Square className="w-3.5 h-3.5 fill-current" />
        </button>
      ) : (
        <button
          type="button"
          onClick={handleAutoSpeakToggle}
          title={isAutoSpeak ? 'Voice Audio Output ON (Click to Mute)' : 'Voice Audio Output OFF (Click to Enable)'}
          className={`p-2 rounded-lg transition-all border cursor-pointer ${
            isAutoSpeak
              ? 'bg-slate-100 hover:bg-slate-200 text-emerald-700 border-slate-200'
              : 'bg-slate-100 hover:bg-slate-200 text-slate-400 border-slate-200'
          }`}
        >
          {isAutoSpeak ? <Volume2 className="w-3.5 h-3.5 text-emerald-600" /> : <VolumeX className="w-3.5 h-3.5 text-slate-400" />}
        </button>
      )}

      {/* Error Tooltip */}
      {state === 'ERROR' && errorMessage && (
        <div className="absolute top-full left-0 mt-2 z-50 w-64 p-2.5 bg-red-900/90 backdrop-blur-md text-white text-[11px] rounded-xl shadow-xl border border-red-700 leading-snug animate-fade-in font-sans">
          <p className="font-bold flex items-center gap-1.5 text-red-200">
            <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
            Voice Notice
          </p>
          <p className="mt-1 text-slate-100">{errorMessage}</p>
        </div>
      )}
    </div>
  );
}
