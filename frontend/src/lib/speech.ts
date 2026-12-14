/**
 * NEXORA Enterprise Voice Architecture — Speech-to-Text & Speech Synthesis
 * Supports English (India), Hindi, and Hinglish.
 * Targets Google Chrome & Microsoft Edge with real-time streaming transcripts.
 */

export type SpeechLanguage = 'en-IN' | 'hi-IN';

export interface SpeechRecognitionHandlers {
  onStart?: () => void;
  onTranscript?: (transcript: string, isFinal: boolean) => void;
  onError?: (error: string, errorType?: string) => void;
  onEnd?: () => void;
}

class SpeechService {
  private recognition: any = null;
  private isListening: boolean = false;
  private activeLanguage: SpeechLanguage = 'en-IN';
  private silenceTimer: any = null;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private lastTranscribedText: string = '';

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      // Preload voices
      this.cachedVoices = window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        this.cachedVoices = window.speechSynthesis.getVoices();
      };
    }
  }

  /**
   * Detects whether the current browser supports Speech Recognition.
   */
  public isRecognitionSupported(): boolean {
    if (typeof window === 'undefined') return false;
    return !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
  }

  /**
   * Detects whether the current browser supports Speech Synthesis (TTS).
   */
  public isSynthesisSupported(): boolean {
    if (typeof window === 'undefined') return false;
    return 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  }

  /**
   * Start listening for voice input with continuous real-time streaming.
   */
  public startListening(
    handlers: SpeechRecognitionHandlers,
    language: SpeechLanguage = 'en-IN'
  ): boolean {
    if (!this.isRecognitionSupported()) {
      handlers.onError?.(
        'Speech Recognition is not supported by your browser. Please use Google Chrome or Microsoft Edge.',
        'not_supported'
      );
      return false;
    }

    try {
      this.stopListening();

      const SpeechRecognitionClass =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      this.recognition = new SpeechRecognitionClass();
      this.activeLanguage = language;
      this.lastTranscribedText = '';

      this.recognition.lang = language;
      this.recognition.continuous = true;
      this.recognition.interimResults = true;
      this.recognition.maxAlternatives = 1;

      this.recognition.onstart = () => {
        this.isListening = true;
        handlers.onStart?.();
      };

      this.recognition.onresult = (event: any) => {
        let accumulatedTranscript = '';
        let hasFinal = false;

        for (let i = 0; i < event.results.length; ++i) {
          const res = event.results[i];
          if (res && res[0]) {
            accumulatedTranscript += res[0].transcript + ' ';
            if (res.isFinal) {
              hasFinal = true;
            }
          }
        }

        const trimmed = accumulatedTranscript.trim();
        if (trimmed) {
          this.lastTranscribedText = trimmed;
          handlers.onTranscript?.(trimmed, false);

          // Clear previous silence timer and set debounce for auto-submit
          if (this.silenceTimer) clearTimeout(this.silenceTimer);
          this.silenceTimer = setTimeout(() => {
            if (this.isListening && this.lastTranscribedText) {
              handlers.onTranscript?.(this.lastTranscribedText, true);
              this.stopListening();
            }
          }, 1800);
        }
      };

      this.recognition.onerror = (event: any) => {
        if (event.error === 'aborted') return;
        this.isListening = false;
        if (this.silenceTimer) clearTimeout(this.silenceTimer);

        let message = 'Speech recognition error occurred.';
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          message = 'Microphone access denied. Please allow microphone permissions in browser settings.';
        } else if (event.error === 'no-speech') {
          message = 'No speech detected. Please speak clearly into your microphone.';
        } else if (event.error === 'network') {
          message = 'Network error during speech recognition.';
        }
        handlers.onError?.(message, event.error);
      };

      this.recognition.onend = () => {
        this.isListening = false;
        if (this.silenceTimer) clearTimeout(this.silenceTimer);
        handlers.onEnd?.();
      };

      this.recognition.start();
      return true;
    } catch (err: any) {
      this.isListening = false;
      handlers.onError?.(err?.message || 'Failed to start voice recognition', 'start_failed');
      return false;
    }
  }

  /**
   * Stop speech recognition and clear timers.
   */
  public stopListening(): void {
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch (e) {
        try {
          this.recognition.abort();
        } catch (e2) {
          // Ignore
        }
      }
      this.recognition = null;
    }
    this.isListening = false;
  }

  /**
   * Returns whether voice recognition is currently active.
   */
  public getIsListening(): boolean {
    return this.isListening;
  }

  /**
   * Clean markdown tags, bold stars, and headers for smooth, natural audio speech in English & Hindi.
   */
  public cleanTextForSpeech(text: string): string {
    if (!text) return '';
    return text
      .replace(/\*\*/g, '')
      .replace(/###/g, '')
      .replace(/##/g, '')
      .replace(/#/g, '')
      .replace(/स्थिति \(Situation\):/gi, '')
      .replace(/प्रभाव \(Impact\):/gi, '')
      .replace(/अनुशंसित कार्रवाई \(Recommended Action\):/gi, '')
      .replace(/सिफारिश \(Recommendation\):/gi, '')
      .replace(/कारण \(Reason\):/gi, '')
      .replace(/स्वीकृति आवश्यक \(Requires Approval\):/gi, '')
      .replace(/SITUATION:/gi, '')
      .replace(/IMPACT:/gi, '')
      .replace(/RECOMMENDATION:/gi, '')
      .replace(/RECOMMENDED ACTION:/gi, '')
      .replace(/REASON:/gi, '')
      .replace(/REQUIRES APPROVAL:/gi, '')
      .replace(/YES/g, 'Yes.')
      .replace(/NO/g, 'No.')
      .replace(/`[^`]*`/g, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/\n+/g, '. ')
      .trim();
  }

  /**
   * Find best matching voice for Hindi or English.
   */
  private getBestVoice(language: string): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;

    const voices =
      this.cachedVoices.length > 0 ? this.cachedVoices : window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;

    const langLower = language.toLowerCase();
    const isHindi = langLower.startsWith('hi') || langLower.includes('hindi');

    if (isHindi) {
      // 1. Exact Hindi voice
      const hindiVoice = voices.find(
        (v) =>
          v.lang.toLowerCase() === 'hi-in' ||
          v.lang.toLowerCase() === 'hi_in' ||
          v.lang.toLowerCase().startsWith('hi') ||
          v.name.toLowerCase().includes('hindi') ||
          v.name.toLowerCase().includes('swara') ||
          v.name.toLowerCase().includes('madhur')
      );
      if (hindiVoice) return hindiVoice;
    }

    // 2. Indian English voice (natural for Hinglish and Indian names)
    const indianEnglishVoice = voices.find(
      (v) =>
        v.lang.toLowerCase() === 'en-in' ||
        v.lang.toLowerCase() === 'en_in' ||
        v.name.toLowerCase().includes('india') ||
        v.name.toLowerCase().includes('neerja') ||
        v.name.toLowerCase().includes('prabhat')
    );
    if (indianEnglishVoice) return indianEnglishVoice;

    // 3. Fallback to standard English voice
    const defaultEng = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    return defaultEng || voices[0] || null;
  }

  /**
   * Speak response using Web Speech Synthesis.
   */
  public speak(
    text: string,
    language: SpeechLanguage = 'en-IN',
    callbacks?: { onStart?: () => void; onEnd?: () => void; onError?: (err: any) => void }
  ): void {
    if (!this.isSynthesisSupported()) return;

    try {
      this.stopSpeaking();

      const cleaned = this.cleanTextForSpeech(text);
      if (!cleaned) return;

      const utterance = new SpeechSynthesisUtterance(cleaned);
      utterance.lang = language;
      utterance.rate = 1.0;
      utterance.pitch = 1.0;

      const matchedVoice = this.getBestVoice(language);
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }

      utterance.onstart = () => {
        callbacks?.onStart?.();
      };

      utterance.onend = () => {
        callbacks?.onEnd?.();
      };

      utterance.onerror = (e) => {
        if (e.error !== 'interrupted' && e.error !== 'canceled') {
          callbacks?.onError?.(e);
        }
      };

      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn('Speech synthesis playback notice:', err);
    }
  }

  /**
   * Cancel any active spoken audio immediately.
   */
  public stopSpeaking(): void {
    if (this.isSynthesisSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {
        // Ignore
      }
    }
  }
}

export const speechService = new SpeechService();
