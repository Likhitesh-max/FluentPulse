import { useConversation } from '@elevenlabs/react';
import {
  Check,
  ChevronDown,
  Lightbulb,
  Loader2,
  Mic,
  PhoneOff,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getVoicesForLevel, type VoicePreset } from '../data/voices';
import {
  fetchElevenLabsSignedUrl,
  fetchHintSuggestions,
  sendFallbackTurn,
  synthesizeSpeech,
  transcribeAudio,
} from '../services/api';
import type {
  BackendStatus,
  CefrLevel,
  HintSuggestion,
  Scenario,
  TranscriptTurn,
} from '../types';
import { VoiceOrbVisualizer, type OrbState } from './VoiceOrbVisualizer';

interface VoiceSessionProps {
  userName: string;
  scenario: Scenario;
  customTopic?: string;
  level: CefrLevel;
  backendStatus: BackendStatus;
  onEndAndAnalyze: (transcript: TranscriptTurn[], durationSeconds: number) => void;
  onCancel: () => void;
}

function getTimeOfDayGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'Good Morning';
  if (hour >= 12 && hour < 17) return 'Good Afternoon';
  if (hour >= 17 && hour < 21) return 'Good Evening';
  return 'Good Night';
}

// Mic recording uses MediaRecorder + Groq Whisper STT (/api/voice/stt) for universal browser support.

export function VoiceSession({
  userName,
  scenario,
  customTopic,
  level,
  backendStatus,
  onEndAndAnalyze,
  onCancel,
}: VoiceSessionProps) {
  const [useElevenLabs, setUseElevenLabs] = useState(backendStatus.elevenlabsConfigured);

  if (useElevenLabs && backendStatus.elevenlabsAgentId) {
    return (
      <ElevenLabsSessionInner
        scenario={scenario}
        customTopic={customTopic}
        level={level}
        onSwitchToFallback={() => setUseElevenLabs(false)}
        onEndAndAnalyze={onEndAndAnalyze}
        onCancel={onCancel}
      />
    );
  }

  return (
    <FishAndGroqSession
      userName={userName}
      scenario={scenario}
      customTopic={customTopic}
      level={level}
      fishAudioConfigured={backendStatus.fishAudioConfigured}
      elevenlabsAvailable={backendStatus.elevenlabsConfigured}
      onSwitchToElevenLabs={() => setUseElevenLabs(true)}
      onEndAndAnalyze={onEndAndAnalyze}
      onCancel={onCancel}
    />
  );
}

function ElevenLabsSessionInner({
  scenario,
  customTopic,
  level,
  onSwitchToFallback,
  onEndAndAnalyze,
  onCancel,
}: {
  scenario: Scenario;
  customTopic?: string;
  level: CefrLevel;
  onSwitchToFallback: () => void;
  onEndAndAnalyze: (transcript: TranscriptTurn[], durationSeconds: number) => void;
  onCancel: () => void;
}) {
  const [micMuted, setMicMuted] = useState(false);
  const [transcript, setTranscript] = useState<TranscriptTurn[]>([]);
  const [hints, setHints] = useState<HintSuggestion[]>([]);
  const [loadingHints, setLoadingHints] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const startTimeRef = useRef<number>(Date.now());

  const effectiveTitle = customTopic ? `${scenario.title}: ${customTopic}` : scenario.title;

  const appendTurn = (speaker: 'user' | 'assistant', text: string) => {
    if (!text.trim()) return;
    setTranscript((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        speaker,
        text: text.trim(),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  const conversation = useConversation({
    micMuted,
    onConnect: () => {
      conversation.sendContextualUpdate(
        `You are an English speaking practice partner for a CEFR ${level} learner. Scenario: ${effectiveTitle}. ${scenario.starterPrompt}`
      );
    },
    onMessage: (msg) => {
      if (msg?.message) {
        appendTurn(msg.source === 'user' ? 'user' : 'assistant', msg.message);
      }
    },
    onError: (err) => {
      setError(typeof err === 'string' ? err : 'ElevenLabs connection error');
    },
  });

  const { status, isSpeaking } = conversation;

  const handleConnect = async () => {
    setError(null);
    try {
      const { signedUrl } = await fetchElevenLabsSignedUrl();
      startTimeRef.current = Date.now();
      await conversation.startSession({ signedUrl });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start ElevenLabs session');
    }
  };

  const handleFinish = async () => {
    if (status === 'connected') {
      await conversation.endSession();
    }
    const duration = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
    if (transcript.length === 0) {
      onCancel();
      return;
    }
    onEndAndAnalyze(transcript, duration);
  };

  const handleRequestHints = async () => {
    setLoadingHints(true);
    try {
      const res = await fetchHintSuggestions({
        scenarioTitle: effectiveTitle,
        level,
        recentTurns: transcript,
      });
      setHints(res.suggestions);
    } catch {
      setHints([]);
    } finally {
      setLoadingHints(false);
    }
  };

  return (
    <SessionShell
      modeLabel="ElevenLabs Live Voice"
      scenarioTitle={effectiveTitle}
      level={level}
      statusText={
        status === 'connected'
          ? isSpeaking
            ? 'AI is speaking...'
            : 'Listening to you...'
          : status === 'connecting'
            ? 'Connecting...'
            : 'Ready to connect'
      }
      isActive={status === 'connected'}
      orbState={
        status === 'connecting'
          ? 'thinking'
          : status === 'connected'
            ? isSpeaking
              ? 'speaking'
              : 'listening'
            : 'idle'
      }
      getVolume={() =>
        status === 'connected'
          ? isSpeaking
            ? conversation.getOutputVolume()
            : conversation.getInputVolume()
          : 0
      }
      isMuted={micMuted}
      onToggleMute={() => setMicMuted((m) => !m)}
      onPrimaryAction={status === 'connected' ? handleFinish : handleConnect}
      primaryLabel={status === 'connected' ? 'End & Analyze' : 'Connect Voice'}
      hints={hints}
      loadingHints={loadingHints}
      onRequestHints={handleRequestHints}
      error={error}
      onSwitchMode={onSwitchToFallback}
      switchLabel="Use Fish Audio + Groq"
      onCancel={onCancel}
    />
  );
}

function FishAndGroqSession({
  userName,
  scenario,
  customTopic,
  level,
  fishAudioConfigured,
  elevenlabsAvailable,
  onSwitchToElevenLabs,
  onEndAndAnalyze,
  onCancel,
}: {
  userName: string;
  scenario: Scenario;
  customTopic?: string;
  level: CefrLevel;
  fishAudioConfigured: boolean;
  elevenlabsAvailable: boolean;
  onSwitchToElevenLabs: () => void;
  onEndAndAnalyze: (transcript: TranscriptTurn[], durationSeconds: number) => void;
  onCancel: () => void;
}) {
  const effectiveTitle = customTopic ? `${scenario.title}: ${customTopic}` : scenario.title;
  const effectivePrompt = customTopic
    ? `${scenario.starterPrompt} Focus specifically on: ${customTopic}.`
    : scenario.starterPrompt;

  const firstName = userName.trim().split(/\s+/)[0] || 'there';
  const personalizedOpener = `Hey ${firstName}, ${getTimeOfDayGreeting()}! ${scenario.aiOpener}`;

  const [transcript, setTranscript] = useState<TranscriptTurn[]>([
    {
      id: crypto.randomUUID(),
      speaker: 'assistant',
      text: personalizedOpener,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [isListening, setIsListening] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const availableVoices = getVoicesForLevel(level, fishAudioConfigured);
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>(
    () => availableVoices[0]?.id || 'a1-browser-us'
  );
  const selectedVoice: VoicePreset =
    availableVoices.find((v) => v.id === selectedVoiceId) || availableVoices[0];

  const [voiceMenuOpen, setVoiceMenuOpen] = useState(false);
  const voiceMenuRef = useRef<HTMLDivElement | null>(null);
  const [hints, setHints] = useState<HintSuggestion[]>([]);

  useEffect(() => {
    const nextVoices = getVoicesForLevel(level, fishAudioConfigured);
    if (!nextVoices.some((v) => v.id === selectedVoiceId) && nextVoices[0]) {
      setSelectedVoiceId(nextVoices[0].id);
    }
  }, [level, fishAudioConfigured, selectedVoiceId]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (voiceMenuRef.current && !voiceMenuRef.current.contains(e.target as Node)) {
        setVoiceMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);
  const [loadingHints, setLoadingHints] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micChunksRef = useRef<Blob[]>([]);
  const micAnalyserRef = useRef<AnalyserNode | null>(null);
  const micFreqDataRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const peakMicVolumeRef = useRef<number>(0);
  const micStartTimeRef = useRef<number>(0);
  const startTimeRef = useRef<number>(Date.now());
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const freqDataRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const speakRequestIdRef = useRef<number>(0);
  const selectedVoiceRef = useRef<VoicePreset>(selectedVoice);
  selectedVoiceRef.current = selectedVoice;

  const stopAudioPlayback = () => {
    speakRequestIdRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const getLiveAudioVolume = (): number => {
    if (isListening && micAnalyserRef.current && micFreqDataRef.current) {
      micAnalyserRef.current.getByteFrequencyData(micFreqDataRef.current);
      let sum = 0;
      const len = micFreqDataRef.current.length;
      for (let i = 0; i < len; i++) {
        sum += micFreqDataRef.current[i];
      }
      const vol = Math.min(1, sum / Math.max(1, len) / 80);
      if (vol > peakMicVolumeRef.current) {
        peakMicVolumeRef.current = vol;
      }
      return vol;
    }

    if (!isSpeaking || !analyserRef.current || !freqDataRef.current) {
      return 0;
    }
    analyserRef.current.getByteFrequencyData(freqDataRef.current);
    let sum = 0;
    const len = freqDataRef.current.length;
    for (let i = 0; i < len; i++) {
      sum += freqDataRef.current[i];
    }
    const avg = sum / Math.max(1, len);
    return Math.min(1, avg / 85);
  };

  const speakWithBrowserFallback = (
    text: string,
    lang: 'en-US' | 'en-GB' = 'en-US'
  ) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 1.0;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const speakText = async (text: string, forceEnable = false) => {
    if (!ttsEnabled && !forceEnable) return;
    stopAudioPlayback();
    const requestId = speakRequestIdRef.current;
    const activeVoice = selectedVoiceRef.current;

    if (activeVoice.engine !== 'fish' || !fishAudioConfigured) {
      speakWithBrowserFallback(text, activeVoice.lang);
      return;
    }

    try {
      const blob = await synthesizeSpeech(text);
      if (requestId !== speakRequestIdRef.current) return;

      const url = URL.createObjectURL(blob);
      objectUrlRef.current = url;

      const audio = new Audio(url);
      audio.playbackRate = 1.0;
      audioRef.current = audio;

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = audioCtxRef.current || new AudioCtx();
        audioCtxRef.current = ctx;
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }
        if (requestId !== speakRequestIdRef.current) {
          URL.revokeObjectURL(url);
          return;
        }
        const source = ctx.createMediaElementSource(audio);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        source.connect(analyser);
        analyser.connect(ctx.destination);
        analyserRef.current = analyser;
        freqDataRef.current = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      }

      audio.onplay = () => setIsSpeaking(true);
      audio.onended = () => {
        setIsSpeaking(false);
        if (objectUrlRef.current) {
          URL.revokeObjectURL(objectUrlRef.current);
          objectUrlRef.current = null;
        }
      };
      audio.onerror = () => {
        setIsSpeaking(false);
        if (requestId === speakRequestIdRef.current) {
          speakWithBrowserFallback(text, 'en-US');
        }
      };

      if (requestId === speakRequestIdRef.current) {
        await audio.play();
      }
    } catch {
      if (requestId === speakRequestIdRef.current) {
        speakWithBrowserFallback(text, 'en-US');
      }
    }
  };

  const stopMicStream = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    micStreamRef.current?.getTracks().forEach((t) => t.stop());
    micStreamRef.current = null;
    micAnalyserRef.current = null;
    setIsListening(false);
  };

  useEffect(() => {
    void speakText(personalizedOpener);
    return () => {
      stopAudioPlayback();
      stopMicStream();
    };
  }, []);

  const submitUserMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isThinking) return;

    const userTurn: TranscriptTurn = {
      id: crypto.randomUUID(),
      speaker: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = [...transcript, userTurn];
    setTranscript(nextHistory);
    setHints([]);
    setIsThinking(true);
    setError(null);

    try {
      const res = await sendFallbackTurn({
        userName: firstName,
        scenarioTitle: effectiveTitle,
        scenarioPrompt: effectivePrompt,
        level,
        history: nextHistory,
        userMessage: trimmed,
      });

      const aiTurn: TranscriptTurn = {
        id: crypto.randomUUID(),
        speaker: 'assistant',
        text: res.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setTranscript((prev) => [...prev, aiTurn]);
      void speakText(res.reply);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get AI response');
    } finally {
      setIsThinking(false);
    }
  };

  const toggleMic = async () => {
    if (isListening) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Microphone access is not available in this browser. You can type below.');
      return;
    }

    stopAudioPlayback();
    setError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = audioCtxRef.current || new AudioCtx();
        audioCtxRef.current = ctx;
        if (ctx.state === 'suspended') await ctx.resume();
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        source.connect(analyser);
        micAnalyserRef.current = analyser;
        micFreqDataRef.current = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      }

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      micChunksRef.current = [];
      peakMicVolumeRef.current = 0;
      micStartTimeRef.current = Date.now();

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) micChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        micStreamRef.current = null;
        micAnalyserRef.current = null;
        setIsListening(false);

        const recordedMs = Date.now() - micStartTimeRef.current;
        const blob = new Blob(micChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size < 600 || recordedMs < 450 || peakMicVolumeRef.current < 0.04) {
          setError("I didn't hear clear speech — tap Speak and say a full phrase.");
          return;
        }

        setIsThinking(true);
        try {
          const text = await transcribeAudio(blob);
          setIsThinking(false);
          const cleaned = text.replace(/[^\w\s]/g, '').trim();
          if (cleaned.length >= 2) {
            await submitUserMessage(text);
          } else {
            setError("I only heard background noise — please speak clearly and try again.");
          }
        } catch (err) {
          setIsThinking(false);
          setError(err instanceof Error ? err.message : 'Transcription failed');
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsListening(true);
    } catch (err) {
      setError(
        err instanceof Error ? `Microphone permission error: ${err.message}` : 'Unable to access microphone'
      );
      setIsListening(false);
    }
  };

  const handleRequestHints = async () => {
    setLoadingHints(true);
    try {
      const res = await fetchHintSuggestions({
        scenarioTitle: effectiveTitle,
        level,
        recentTurns: transcript,
      });
      setHints(res.suggestions);
    } catch {
      setHints([]);
    } finally {
      setLoadingHints(false);
    }
  };

  const handleFinish = () => {
    const userWords = transcript
      .filter((t) => t.speaker === 'user')
      .map((t) => t.text.trim())
      .join(' ')
      .split(/\s+/)
      .filter((w) => /[a-zA-Z0-9]/.test(w)).length;

    if (userWords < 3) {
      setError('Speak at least one short sentence (3+ words) before ending to get your AI coaching report.');
      return;
    }
    stopMicStream();
    stopAudioPlayback();
    const duration = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
    onEndAndAnalyze(transcript, duration);
  };

  return (
    <SessionShell
      modeLabel={fishAudioConfigured ? 'Fish Audio + Groq AI' : 'Browser Speech + AI'}
      scenarioTitle={effectiveTitle}
      level={level}
      statusText={
        isThinking
          ? 'Thinking of a reply...'
          : isSpeaking
            ? 'AI is speaking...'
            : isListening
              ? "Listening... Tap 'Stop & Send' when you finish"
              : 'Tap Speak and take your time — I will wait for you to finish'
      }
      isActive={isListening}
      orbState={
        isThinking
          ? 'thinking'
          : isSpeaking
            ? 'speaking'
            : isListening
              ? 'listening'
              : 'idle'
      }
      getVolume={getLiveAudioVolume}
      isMuted={!ttsEnabled}
      onToggleMute={() => {
        if (ttsEnabled) stopAudioPlayback();
        setTtsEnabled((v) => !v);
      }}
      voiceControl={
        <div className="relative flex items-center gap-1.5 rounded-2xl border border-[#8D6C4C] bg-[#EFE5D4] px-2.5 py-1.5 text-xs" ref={voiceMenuRef}>
          <button
            type="button"
            onClick={() => setVoiceMenuOpen((o) => !o)}
            aria-expanded={voiceMenuOpen}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-medium text-stone-800 transition hover:bg-[#E5D7C0]"
          >
            <span>{selectedVoice.label}</span>
            <span className="rounded-md bg-[#E2D4BD] px-1.5 py-0.5 text-[10px] font-semibold text-[#3E2A19]">
              {selectedVoice.paceTag}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-stone-600" />
          </button>

          <button
            type="button"
            onClick={() => void speakText("Hi there! I'm your English practice assistant.", true)}
            title="Preview selected AI voice"
            className="inline-flex items-center gap-1 rounded-xl bg-[#3E2A19] px-2.5 py-1 text-[11px] font-semibold text-[#F5EDE0] transition hover:bg-[#2B1C10]"
          >
            <Play className="h-3 w-3 fill-current" />
            Preview
          </button>

          {voiceMenuOpen && (
            <div className="absolute right-0 top-full z-30 mt-2 w-60 rounded-2xl border border-[#D8CEC0] bg-white p-1.5 shadow-xl shadow-stone-900/10">
              <div className="border-b border-[#EFE8DC] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                {level} Fluency Voices
              </div>
              <div className="pt-1">
                {availableVoices.map((opt) => {
                  const selected = selectedVoice.id === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setSelectedVoiceId(opt.id);
                        setVoiceMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                        selected
                          ? 'bg-[#F5EFE6] text-stone-900'
                          : 'text-stone-700 hover:bg-[#F5EFE6] hover:text-stone-900'
                      }`}
                    >
                      <div>
                        <div>{opt.label}</div>
                        <div className="text-[10px] text-stone-500">{opt.paceTag}</div>
                      </div>
                      {selected && <Check className="h-3.5 w-3.5 text-[#3E2A19]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      }
      onPrimaryAction={toggleMic}
      primaryLabel={isListening ? 'Stop & Send' : 'Speak'}
      onEndSession={handleFinish}
      hints={hints}
      loadingHints={loadingHints}
      onRequestHints={handleRequestHints}
      error={error}
      onSwitchMode={elevenlabsAvailable ? onSwitchToElevenLabs : undefined}
      switchLabel="Switch to ElevenLabs"
      onCancel={() => {
        stopAudioPlayback();
        onCancel();
      }}
    />
  );
}

interface SessionShellProps {
  modeLabel: string;
  scenarioTitle: string;
  level: CefrLevel;
  statusText: string;
  isActive: boolean;
  orbState: OrbState;
  getVolume?: () => number;
  isMuted: boolean;
  onToggleMute: () => void;
  voiceControl?: React.ReactNode;
  onPrimaryAction: () => void;
  primaryLabel: string;
  onEndSession?: () => void;
  hints: HintSuggestion[];
  loadingHints: boolean;
  onRequestHints: () => void;
  error: string | null;
  onSwitchMode?: () => void;
  switchLabel?: string;
  onCancel: () => void;
}

function SessionShell({
  modeLabel,
  scenarioTitle,
  level,
  statusText,
  isActive,
  orbState,
  getVolume,
  isMuted,
  onToggleMute,
  voiceControl,
  onPrimaryAction,
  primaryLabel,
  onEndSession,
  hints,
  loadingHints,
  onRequestHints,
  error,
  onSwitchMode,
  switchLabel,
  onCancel,
}: SessionShellProps) {

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-3xl border border-[#B89F80]/55 bg-gradient-to-b from-[#FFFDF9] to-[#F7F0E3] px-5 py-3.5 shadow-xs dark:border-cyan-400/20 dark:bg-gradient-to-b dark:from-[#151A2B] dark:to-[#111524]">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#F3EDE2] px-2.5 py-0.5 text-[11px] font-medium text-stone-700 dark:bg-cyan-400/15 dark:text-cyan-300">
              {modeLabel}
            </span>
            <span className="text-xs text-stone-500 dark:text-slate-400">{level}</span>
          </div>
          <h2 className="mt-1 text-base font-semibold text-stone-900 dark:text-slate-100">
            {scenarioTitle}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {onSwitchMode && switchLabel && (
            <button
              type="button"
              onClick={onSwitchMode}
              className="rounded-xl border border-[#DFD6C7] px-3 py-1.5 text-xs font-medium text-stone-600 hover:border-stone-900 hover:text-stone-900 dark:border-white/15 dark:text-slate-300 dark:hover:border-cyan-400/40 dark:hover:text-cyan-300"
            >
              {switchLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-[#E7DFD3] px-3 py-1.5 text-xs font-medium text-stone-500 hover:bg-[#F3EDE2] hover:text-stone-900 dark:border-white/15 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white"
          >
            Back
          </button>
        </div>
      </div>

      {/* Voice Orb Stage */}
      <div className="flex flex-col items-center rounded-3xl border border-[#B89F80]/55 bg-gradient-to-b from-[#FFFDF9] to-[#F5ECDD] p-6 shadow-[0_12px_36px_rgba(62,42,25,0.08)] dark:border-cyan-400/20 dark:bg-gradient-to-b dark:from-[#151A2B] dark:to-[#0E1220] dark:shadow-[0_0_32px_rgba(34,211,238,0.07)]">
        {voiceControl && <div className="mb-3 flex w-full justify-end">{voiceControl}</div>}
        <div className="flex flex-col items-center justify-center rounded-3xl bg-gradient-to-b from-[#121024] to-[#090814] px-10 py-5 shadow-inner dark:ring-1 dark:ring-cyan-400/20">
          <VoiceOrbVisualizer state={orbState} getVolume={getVolume} size={176} />
        </div>
        <p className="mt-3 text-sm font-medium text-stone-700 dark:text-slate-300">{statusText}</p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onPrimaryAction}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              isActive
                ? 'bg-rose-600 text-white hover:bg-rose-500'
                : 'bg-stone-900 text-[#FAF7F2] hover:bg-stone-800'
            }`}
          >
            <Mic className="h-4 w-4" />
            {primaryLabel}
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label="Toggle audio"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD6C7] bg-[#FCFBF8] px-3 py-2.5 text-sm text-stone-700 hover:border-stone-900"
          >
            {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onRequestHints}
            disabled={loadingHints}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD6C7] bg-[#FCFBF8] px-3.5 py-2.5 text-sm font-medium text-amber-700 hover:border-amber-500 disabled:opacity-50"
          >
            {loadingHints ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Lightbulb className="h-4 w-4" />
            )}
            Hint
          </button>

          {onEndSession && (
            <button
              type="button"
              onClick={onEndSession}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-600"
            >
              <PhoneOff className="h-4 w-4" />
              End & Analyze
            </button>
          )}
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}
      </div>

      {/* Hints */}
      {hints.length > 0 && (
        <div className="rounded-3xl border border-amber-200 bg-amber-50/70 p-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-amber-800">
            Suggested Ways to Respond
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {hints.map((h, i) => (
              <div key={i} className="rounded-2xl border border-amber-200/80 bg-white p-3">
                <div className="text-sm font-medium text-stone-900">"{h.phrase}"</div>
                <div className="mt-0.5 text-[11px] text-stone-500">{h.tone}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
