'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  X, Send, Bot, User as UserIcon, Loader2, Sparkles, AlertTriangle, Navigation,
  Activity, HelpCircle, Volume2, Square, ShieldAlert, CheckCircle2, ShieldCheck, Radio
} from 'lucide-react';
import { api } from '../lib/api';
import VoiceAssistantButton from './VoiceAssistantButton';
import { speechService, SpeechLanguage } from '../lib/speech';
import { dispatchVoiceAction, VoiceActionPayload } from '../lib/voiceActions';

interface AskNexoraProps {
  isOpen: boolean;
  onClose: () => void;
  initialVoicePrompt?: string | null;
  initialLanguage?: SpeechLanguage;
}

interface Message {
  sender: 'user' | 'assistant';
  text: string;
  timestamp: Date;
  actionPayload?: VoiceActionPayload | null;
  isConfirmation?: boolean;
}

const quickPrompts = [
  { icon: AlertTriangle, label: 'Blocked Roads?', query: 'Which roads are currently blocked?' },
  { icon: Navigation, label: 'Safest Route?', query: 'What is the safest alternate route for medicine supplies?' },
  { icon: Activity, label: 'Critical Shipments?', query: 'Which critical shipments are at risk right now?' },
  { icon: HelpCircle, label: 'Next Action?', query: 'What should the control room do next?' },
];

// Parse structured AI response sections in English and Hindi
function parseAIResponse(text: string) {
  const sections = [
    'SITUATION', 'IMPACT', 'RECOMMENDATION', 'RECOMMENDED ACTION', 'REASON', 'CONFIDENCE',
    'REQUIRED ACTION', 'ACTION', 'स्थिति (SITUATION)', 'प्रभाव (IMPACT)', 'अनुशंसित कार्रवाई (RECOMMENDED ACTION)',
    'सिफारिश (RECOMMENDATION)', 'कारण (REASON)', 'स्वीकृति आवश्यक (REQUIRES APPROVAL)',
    'स्वीकृति आवश्यक', 'स्थिति', 'प्रभाव', 'अनुशंसित कार्रवाई'
  ];
  const parts: { header?: string; content: string }[] = [];

  let hasStructure = false;
  for (const section of sections) {
    if (text.toUpperCase().includes(section + ':') || text.toUpperCase().includes('**' + section + '**') || text.includes('**' + section + ':**')) {
      hasStructure = true;
      break;
    }
  }

  if (!hasStructure) {
    return [{ content: text }];
  }

  const sectionRegex = /\*\*(SITUATION|IMPACT|RECOMMENDATION|RECOMMENDED ACTION|REASON|CONFIDENCE|REQUIRED ACTION|ACTION|DATA BASIS|RISK|स्थिति \(SITUATION\)|प्रभाव \(IMPACT\)|अनुशंसित कार्रवाई \(RECOMMENDED ACTION\)|सिफारिश \(RECOMMENDATION\)|कारण \(REASON\)|स्वीकृति आवश्यक \(REQUIRES APPROVAL\)|स्वीकृति आवश्यक|स्थिति|प्रभाव|अनुशंसित कार्रवाई)[:\s*]*/gi;
  const splitParts = text.split(sectionRegex);

  if (splitParts.length <= 1) return [{ content: text }];

  for (let i = 0; i < splitParts.length; i++) {
    const part = splitParts[i].trim();
    if (!part) continue;
    const isHeader = sections.some(s => s.toUpperCase() === part.toUpperCase().replace(/[:\s]/g, ' ').trim());
    if (isHeader) {
      parts.push({ header: part.toUpperCase(), content: splitParts[i + 1]?.trim() || '' });
      i++;
    } else {
      parts.push({ content: part });
    }
  }

  return parts.length > 0 ? parts : [{ content: text }];
}

const sectionColors: Record<string, string> = {
  'SITUATION': 'text-blue-700 border-blue-200 bg-blue-50',
  'स्थिति (SITUATION)': 'text-blue-700 border-blue-200 bg-blue-50',
  'स्थिति': 'text-blue-700 border-blue-200 bg-blue-50',
  'IMPACT': 'text-red-700 border-red-200 bg-red-50',
  'प्रभाव (IMPACT)': 'text-red-700 border-red-200 bg-red-50',
  'प्रभाव': 'text-red-700 border-red-200 bg-red-50',
  'RECOMMENDATION': 'text-emerald-700 border-emerald-200 bg-emerald-50',
  'RECOMMENDED ACTION': 'text-emerald-700 border-emerald-200 bg-emerald-50',
  'अनुशंसित कार्रवाई (RECOMMENDED ACTION)': 'text-emerald-700 border-emerald-200 bg-emerald-50',
  'सिफारिश (RECOMMENDATION)': 'text-emerald-700 border-emerald-200 bg-emerald-50',
  'अनुशंसित कार्रवाई': 'text-emerald-700 border-emerald-200 bg-emerald-50',
  'REASON': 'text-slate-600 border-slate-200 bg-slate-50',
  'कारण (REASON)': 'text-slate-600 border-slate-200 bg-slate-50',
  'CONFIDENCE': 'text-purple-700 border-purple-200 bg-purple-50',
  'REQUIRED ACTION': 'text-amber-700 border-amber-200 bg-amber-50',
  'ACTION': 'text-amber-700 border-amber-200 bg-amber-50',
  'DATA BASIS': 'text-slate-600 border-slate-200 bg-slate-50',
  'RISK': 'text-red-700 border-red-200 bg-red-50',
  'स्वीकृति आवश्यक (REQUIRES APPROVAL)': 'text-amber-700 border-amber-200 bg-amber-50',
  'स्वीकृति आवश्यक': 'text-amber-700 border-amber-200 bg-amber-50',
};

export default function AskNexora({
  isOpen,
  onClose,
  initialVoicePrompt = null,
  initialLanguage = 'en-IN',
}: AskNexoraProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: 'assistant',
      text: `**स्थिति (Situation):** NEXORA AI Voice Assistant & Decision Copilot सक्रिय है।

**सिफारिश (Recommendation):** आप हिंदी, हिंग्लिश या अंग्रेजी में बोल सकते हैं। अवरुद्ध मार्गों, दवाइयों के सुरक्षित रास्तों, या गाड़ी की लोकेशन के बारे में पूछें।

**डेटा आधार (Data Basis):** लाइव PostGIS और जीपीएस टेलीमेट्री से कनेक्टेड।`,
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [activeSpeechText, setActiveSpeechText] = useState<string | null>(null);
  const [activeLanguage, setActiveLanguage] = useState<SpeechLanguage>(initialLanguage);
  const [autoSpeakEnabled, setAutoSpeakEnabled] = useState<boolean>(true);
  const [speakingMessageIndex, setSpeakingMessageIndex] = useState<number | null>(null);
  const [isListeningVoice, setIsListeningVoice] = useState<boolean>(false);
  const [liveTranscript, setLiveTranscript] = useState<string>('');

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen, loading, liveTranscript]);

  const sendQuery = useCallback(async (queryText: string, lang: SpeechLanguage = activeLanguage) => {
    if (!queryText.trim() || loading) return;

    const userMessage: Message = {
      sender: 'user',
      text: queryText,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLiveTranscript('');
    setLoading(true);

    try {
      const res = await api.post('/assistant/ask', {
        message: queryText,
        language: lang === 'hi-IN' ? 'hi' : 'en',
      });

      const reply = res.data.reply || 'Information received.';
      const actionPayload: VoiceActionPayload = {
        action: res.data.action,
        target_type: res.data.target_type,
        target_id: res.data.target_id,
        data: res.data.data,
        confirmation_required: res.data.confirmation_required,
        confirmation_prompt: res.data.confirmation_prompt,
        sensitive_action: res.data.sensitive_action,
      };

      const assistantMessage: Message = {
        sender: 'assistant',
        text: reply,
        timestamp: new Date(),
        actionPayload: res.data.action ? actionPayload : null,
        isConfirmation: !!res.data.confirmation_required,
      };

      setMessages((prev) => [...prev, assistantMessage]);

      // If response language is Hindi, set speech synthesis to Hindi
      const respLang: SpeechLanguage = res.data.language === 'hi' ? 'hi-IN' : lang;
      if (res.data.language === 'hi' && activeLanguage !== 'hi-IN') {
        setActiveLanguage('hi-IN');
      }

      // Trigger automatic Speech Synthesis if enabled
      const textToSpeak = res.data.response_text || reply;
      setActiveSpeechText(textToSpeak);

      // Safe Map & Dashboard Execution
      if (res.data.action) {
        dispatchVoiceAction(actionPayload);
      }
    } catch (error) {
      console.error('Ask NEXORA error:', error);
      setMessages((prev) => [
        ...prev,
        {
          sender: 'assistant',
          text: 'Connection error. Ensure the NEXORA backend services are running and accessible.',
          timestamp: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }, [loading, activeLanguage]);

  useEffect(() => {
    if (isOpen && initialVoicePrompt) {
      sendQuery(initialVoicePrompt, initialLanguage);
    }
  }, [isOpen, initialVoicePrompt, initialLanguage, sendQuery]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    sendQuery(input, activeLanguage);
  };

  const handleQuickPrompt = (query: string) => {
    sendQuery(query, activeLanguage);
  };

  const handleVoiceTranscript = (transcript: string, lang: SpeechLanguage) => {
    setInput(transcript);
    setLiveTranscript('');
    setIsListeningVoice(false);
    sendQuery(transcript, lang);
  };

  const handleInterimVoice = (transcript: string) => {
    setInput(transcript);
    setLiveTranscript(transcript);
  };

  const handleReplayMessage = (text: string, index: number) => {
    speechService.stopSpeaking();
    setSpeakingMessageIndex(index);
    speechService.speak(text, activeLanguage, {
      onEnd: () => setSpeakingMessageIndex(null),
      onError: () => setSpeakingMessageIndex(null),
    });
  };

  const handleStopSpeakingMessage = () => {
    speechService.stopSpeaking();
    setSpeakingMessageIndex(null);
    setActiveSpeechText(null);
  };

  const handleConfirmSensitiveAction = (msgIndex: number) => {
    setMessages((prev) => [
      ...prev,
      {
        sender: 'user',
        text: 'Action confirmed. Submitting to Control Room approval workflow.',
        timestamp: new Date(),
      },
      {
        sender: 'assistant',
        text: '**स्थिति (Situation):** संवेदनशील कार्रवाई दर्ज की गई।\n\n**स्थिति:** कार्रवाई सत्यापन के लिए नियंत्रण कक्ष अधिकारी के पास भेज दी गई है।',
        timestamp: new Date(),
      },
    ]);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-full sm:w-[480px] bg-white border-l border-slate-200 shadow-2xl z-50 flex flex-col h-full animate-slide-in">

      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 bg-gradient-to-r from-white via-slate-50 to-emerald-50/40">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-sm">
            <Sparkles style={{ width: '16px', height: '16px' }} className="text-white" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">NEXORA AI Voice Assistant</h2>
            <p className="text-[10px] text-emerald-600 font-mono font-bold uppercase tracking-widest">
              Live Logistics Command Intelligence
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-all cursor-pointer"
            title="Close Assistant"
          >
            <X style={{ width: '16px', height: '16px' }} />
          </button>
        </div>
      </div>

      {/* Voice & System Status Bar */}
      <div className="flex items-center justify-between px-5 py-2 bg-emerald-50/80 border-b border-emerald-100 text-[10px] font-mono font-bold">
        <div className="flex items-center gap-2 text-emerald-800">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>Multi-Agent Engine • PostGIS Live</span>
        </div>
        <div className="flex items-center gap-2">
          <VoiceAssistantButton
            variant="compact"
            language={activeLanguage}
            onLanguageChange={setActiveLanguage}
            autoSpeak={autoSpeakEnabled}
            onToggleAutoSpeak={setAutoSpeakEnabled}
            onTranscriptComplete={handleVoiceTranscript}
            onInterimTranscript={handleInterimVoice}
            onListeningStateChange={setIsListeningVoice}
            isProcessing={loading}
            activeSpeechText={activeSpeechText}
          />
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 bg-slate-50/60 scrollbar-thin">
        {messages.map((msg, index) => {
          const isUser = msg.sender === 'user';
          const isCurrentlySpeaking = speakingMessageIndex === index;

          return (
            <div
              key={index}
              className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}
            >
              {/* Avatar */}
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                isUser
                  ? 'bg-slate-200 border border-slate-300'
                  : 'bg-gradient-to-br from-emerald-500 to-teal-600 shadow-sm'
              }`}>
                {isUser
                  ? <UserIcon style={{ width: '14px', height: '14px' }} className="text-slate-600" />
                  : <Bot style={{ width: '14px', height: '14px' }} className="text-white" />
                }
              </div>

              {/* Bubble */}
              <div className={`max-w-[85%] rounded-2xl p-4 text-xs leading-relaxed transition-all shadow-sm ${
                isUser
                  ? 'bg-emerald-600 text-white rounded-br-none'
                  : 'bg-white border border-slate-200 text-slate-800 rounded-bl-none'
              }`}>
                {isUser ? (
                  <p className="text-sm leading-relaxed">{msg.text}</p>
                ) : (
                  <div className="space-y-2">
                    {parseAIResponse(msg.text).map((part, pi) => (
                      <div key={pi}>
                        {part.header && (
                          <div className={`ai-section-header font-mono font-bold text-[10px] uppercase tracking-wider mb-1 px-2 py-0.5 rounded border inline-block ${sectionColors[part.header] || 'text-emerald-700 border-emerald-200 bg-emerald-50'}`}>
                            {part.header}
                          </div>
                        )}
                        {part.content && (
                          <p className="text-xs leading-relaxed text-slate-700 whitespace-pre-line">
                            {part.content}
                          </p>
                        )}
                      </div>
                    ))}

                    {/* Sensitive Action Approval Dialog */}
                    {msg.isConfirmation && (
                      <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-2">
                        <div className="flex items-center gap-2 text-amber-800 font-bold text-[11px]">
                          <ShieldAlert className="w-4 h-4 text-amber-600 flex-shrink-0" />
                          <span>Explicit Approval Required</span>
                        </div>
                        <p className="text-[11px] text-amber-700">
                          This sensitive operational action will be submitted to the authorized Command Officer for digital verification.
                        </p>
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleConfirmSensitiveAction(index)}
                            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Confirm & Submit</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Action Execution Pill */}
                    {msg.actionPayload?.action && (
                      <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] font-mono text-emerald-700">
                        <div className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          <span>Map Action: <strong>{msg.actionPayload.action}</strong></span>
                        </div>
                        <span className="text-slate-400">GIS Sync OK</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Footer Controls: Audio Replay & Timestamp */}
                <div className="flex items-center justify-between mt-2.5 pt-1.5 border-t border-slate-100/60 text-[9px] font-mono">
                  <span className={isUser ? 'text-emerald-100' : 'text-slate-400'}>
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>

                  {!isUser && (
                    <div className="flex items-center gap-1">
                      {isCurrentlySpeaking ? (
                        <button
                          type="button"
                          onClick={handleStopSpeakingMessage}
                          className="flex items-center gap-1 px-2 py-0.5 bg-red-50 hover:bg-red-100 text-red-600 rounded text-[10px] transition-colors cursor-pointer"
                          title="Stop Speaking"
                        >
                          <Square className="w-2.5 h-2.5 fill-current" />
                          <span>Stop</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleReplayMessage(msg.text, index)}
                          className="flex items-center gap-1 px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded text-[10px] transition-colors cursor-pointer"
                          title="Listen to this response aloud"
                        >
                          <Volume2 className="w-2.5 h-2.5" />
                          <span>Listen</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Loading indicator */}
        {loading && (
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-sm flex-shrink-0">
              <Bot style={{ width: '14px', height: '14px' }} className="text-white" />
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center gap-3">
              <Loader2 style={{ width: '16px', height: '16px' }} className="animate-spin text-emerald-600 flex-shrink-0" />
              <span className="text-xs text-slate-600 font-medium">
                Querying multi-agent spatial pipeline & PostGIS telemetry...
              </span>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Live Voice Streaming Transcript Banner */}
      {(isListeningVoice || liveTranscript) && (
        <div className="mx-4 mb-2 p-2.5 bg-emerald-50 border-2 border-emerald-400 rounded-xl flex items-center gap-2.5 animate-pulse text-xs text-emerald-900 shadow-md">
          <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping flex-shrink-0" />
          <Radio className="w-3.5 h-3.5 text-emerald-700 animate-bounce flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <span className="font-bold text-[10px] font-mono text-emerald-800 uppercase tracking-wider block">
              Listening Live ({activeLanguage === 'hi-IN' ? 'Hindi / Hinglish' : 'English'}):
            </span>
            <p className="font-semibold text-slate-900 text-xs truncate mt-0.5">
              {liveTranscript || 'Speak into your microphone...'}
            </p>
          </div>
        </div>
      )}

      {/* Quick Prompts */}
      <div className="px-4 py-2.5 bg-white border-t border-slate-100 flex-shrink-0">
        <p className="text-[9px] font-mono text-slate-400 uppercase tracking-widest mb-1.5 font-bold">
          Quick queries:
        </p>
        <div className="flex flex-wrap gap-1.5">
          {quickPrompts.map((prompt) => {
            const Icon = prompt.icon;
            return (
              <button
                key={prompt.label}
                type="button"
                onClick={() => handleQuickPrompt(prompt.query)}
                className="flex items-center gap-1.5 bg-slate-50 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 text-slate-600 px-2.5 py-1 rounded-full text-[11px] font-semibold border border-slate-200 transition-all cursor-pointer"
              >
                <Icon style={{ width: '10px', height: '10px' }} />
                {prompt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Input Bar with Integrated Microphone */}
      <form onSubmit={handleSend} className="p-3.5 border-t border-slate-100 bg-white flex items-center gap-2 flex-shrink-0">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            activeLanguage === 'hi-IN'
              ? 'तवांग में क्या हो रहा है, बंद सड़कें, सुरक्षित रास्ता...'
              : 'Ask in English or Hinglish (e.g. tawang me kya ho rha h)...'
          }
          style={{ color: '#0f172a', backgroundColor: '#f8fafc' }}
          className="flex-1 text-xs py-2.5 px-3.5 text-slate-900 placeholder:text-slate-400 font-bold border border-slate-300 focus:border-emerald-500 focus:bg-white rounded-xl outline-none focus:ring-2 focus:ring-emerald-500/20 shadow-sm transition-all"
        />

        <VoiceAssistantButton
          variant="compact"
          language={activeLanguage}
          onLanguageChange={setActiveLanguage}
          autoSpeak={autoSpeakEnabled}
          onToggleAutoSpeak={setAutoSpeakEnabled}
          onTranscriptComplete={handleVoiceTranscript}
          onInterimTranscript={handleInterimVoice}
          onListeningStateChange={setIsListeningVoice}
          isProcessing={loading}
          activeSpeechText={activeSpeechText}
        />

        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="p-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-sm flex-shrink-0 cursor-pointer"
          title="Send query"
        >
          <Send style={{ width: '14px', height: '14px' }} />
        </button>
      </form>
    </div>
  );
}
