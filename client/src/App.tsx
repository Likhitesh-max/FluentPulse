import {
  BarChart3,
  Bookmark,
  Check,
  ChevronDown,
  Download,
  Headphones,
  Home,
  Loader2,
  Mic,
  Moon,
  RotateCcw,
  Settings,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AuthPage } from './components/AuthPage';
import { CoachingReport } from './components/CoachingReport';
import { ProgressDashboard } from './components/ProgressDashboard';
import { ScenarioSelector } from './components/ScenarioSelector';
import { VoiceSession } from './components/VoiceSession';
import { SCENARIOS } from './data/scenarios';
import {
  analyzeConversation,
  fetchBackendStatus,
  loadAiSettings,
  saveAiSettings,
  type AiEngineSettings,
} from './services/api';
import { getCurrentUser, logoutUser, type AuthUser } from './services/auth';
import {
  addSavedPhrase,
  loadSavedPhrases,
  loadSessions,
  removeSavedPhrase,
  saveSession,
} from './services/storage';
import { applyTheme, getInitialTheme, type ThemeMode } from './services/theme';
import type {
  BackendStatus,
  CefrLevel,
  CoachingReport as CoachingReportType,
  SavedPhrase,
  Scenario,
  SessionRecord,
  TranscriptTurn,
} from './types';

type Tab = 'practice' | 'progress';
type PracticeStage = 'select' | 'session' | 'analyzing' | 'report';

export function App() {
  const [user, setUser] = useState<AuthUser | null>(() => getCurrentUser());
  const [tab, setTab] = useState<Tab>('practice');
  const [stage, setStage] = useState<PracticeStage>('select');
  const [selectedScenario, setSelectedScenario] = useState<Scenario>(SCENARIOS[0]);
  const [customTopic, setCustomTopic] = useState<string | undefined>(undefined);
  const [selectedLevel, setSelectedLevel] = useState<CefrLevel>(
    () => getCurrentUser()?.targetLevel || 'B1-B2'
  );

  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'));

  const [aiSettings, setAiSettings] = useState<AiEngineSettings>(() => loadAiSettings());
  const [draftAiSettings, setDraftAiSettings] = useState<AiEngineSettings>(() => loadAiSettings());
  const [providerMenuOpen, setProviderMenuOpen] = useState(false);

  const [backendStatus, setBackendStatus] = useState<BackendStatus>({
    fishAudioConfigured: false,
    elevenlabsConfigured: false,
    elevenlabsAgentId: null,
    openaiConfigured: false,
    aiProvider: 'demo',
    openaiModel: 'demo',
  });

  const [currentReport, setCurrentReport] = useState<CoachingReportType | null>(null);
  const [sessions, setSessions] = useState<SessionRecord[]>(() => loadSessions());
  const [savedPhrases, setSavedPhrases] = useState<SavedPhrase[]>(() => loadSavedPhrases());
  const [toast, setToast] = useState<string | null>(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<'profile' | 'settings' | null>(null);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    fetchBackendStatus()
      .then(setBackendStatus)
      .catch(() => {
        // Keep defaults if backend is still starting
      });
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  if (!user) {
    return <AuthPage onAuthenticated={setUser} theme={theme} onToggleTheme={toggleTheme} />;
  }

  const handleStartSession = (topic?: string) => {
    setCustomTopic(topic);
    setStage('session');
  };

  const handleEndAndAnalyze = async (transcript: TranscriptTurn[], durationSeconds: number) => {
    setStage('analyzing');
    const title = customTopic ? `${selectedScenario.title}: ${customTopic}` : selectedScenario.title;
    try {
      const report = await analyzeConversation({
        scenarioTitle: title,
        level: selectedLevel,
        transcript,
      });
      setCurrentReport(report);
      const updated = saveSession({
        id: crypto.randomUUID(),
        scenarioTitle: title,
        level: selectedLevel,
        durationSeconds,
        turnCount: transcript.length,
        report,
        createdAt: new Date().toISOString(),
      });
      setSessions(updated);
      setStage('report');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Analysis failed');
      setStage('select');
    }
  };

  const handleSavePhrase = (phrase: string, note: string) => {
    setSavedPhrases(addSavedPhrase(phrase, note));
    showToast('Saved phrase to your vocabulary bank');
  };

  const handleLogout = () => {
    logoutUser();
    setUser(null);
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      user: { name: user.name, email: user.email, targetLevel: selectedLevel },
      sessions,
      savedPhrases,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fluentpulse-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported sessions & vocabulary JSON');
  };

  const handleResetDemo = () => {
    localStorage.removeItem('fluentpulse_sessions_v1');
    localStorage.removeItem('fluentpulse_phrases_v1');
    setSessions([]);
    setSavedPhrases([]);
    setCurrentReport(null);
    setProfileMenuOpen(false);
    showToast('Cleared local practice history');
  };

  const handleSaveAiSettings = () => {
    saveAiSettings(draftAiSettings);
    setAiSettings(draftAiSettings);
    setActiveModal(null);
    setProviderMenuOpen(false);
    fetchBackendStatus()
      .then((status) => {
        setBackendStatus(status);
        showToast(`AI Engine updated: ${status.aiProvider.toUpperCase()}`);
      })
      .catch(() => {
        showToast('Saved AI settings');
      });
  };

  const liveModelLabel =
    backendStatus.aiProvider === 'groq'
      ? `Groq AI (${backendStatus.openaiModel})`
      : backendStatus.aiProvider === 'gemini'
        ? `Gemini (${backendStatus.openaiModel})`
        : 'Demo Coach (Offline)';

  return (
    <div className="min-h-screen text-stone-900 transition-colors duration-300 dark:text-slate-100">
      {/* Floating Pill Navbar inside a half-blurred rounded outer bar */}
      <header className="sticky top-0 z-30 px-4 pt-4">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 rounded-[2rem] border border-[#B89F80]/60 bg-[#FAF4E8]/65 px-3.5 py-2 shadow-[0_8px_32px_rgba(62,42,25,0.08)] backdrop-blur-xl transition-colors dark:border-cyan-400/20 dark:bg-[#0F1320]/70 dark:shadow-[0_8px_32px_rgba(34,211,238,0.08)]">
          {/* Brand Pill */}
          <div className="flex items-center gap-2 rounded-full border border-[#C9B79E]/70 bg-white/85 px-3.5 py-1.5 shadow-xs dark:border-cyan-400/20 dark:bg-[#151A2B]/90">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#4E3520] to-[#2B1C10] text-[#FAF5EC] dark:from-cyan-400 dark:to-violet-500 dark:text-slate-950">
              <Headphones className="h-3.5 w-3.5" />
            </div>
            <span className="text-sm font-semibold tracking-tight text-[#2B1C10] dark:text-slate-100">
              FluentPulse
            </span>
            <span className="rounded-md bg-gradient-to-r from-[#4E3520] to-[#2B1C10] px-1.5 py-0.5 text-[10px] font-bold text-[#FAF5EC] dark:from-cyan-400/20 dark:to-violet-400/20 dark:text-cyan-300 dark:ring-1 dark:ring-cyan-400/30">
              AI
            </span>
          </div>

          {/* Center Navigation Pill */}
          <nav
            aria-label="Primary"
            className="flex items-center gap-1 rounded-full border border-[#C9B79E]/70 bg-white/85 p-1.5 shadow-xs dark:border-cyan-400/20 dark:bg-[#151A2B]/90"
          >
            <button
              type="button"
              onClick={() => {
                setTab('practice');
                setStage('select');
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                tab === 'practice' && stage === 'select'
                  ? 'bg-stone-900 text-[#FAF7F2] dark:bg-cyan-400/15 dark:text-cyan-300 dark:ring-1 dark:ring-cyan-400/40'
                  : 'text-stone-600 hover:bg-[#F3EDE2] hover:text-stone-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-slate-100'
              }`}
            >
              <Home className="h-3.5 w-3.5" />
              Home
            </button>

            <button
              type="button"
              onClick={() => {
                setTab('practice');
                setStage('session');
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                tab === 'practice' && stage === 'session'
                  ? 'bg-stone-900 text-[#FAF7F2] dark:bg-cyan-400/15 dark:text-cyan-300 dark:ring-1 dark:ring-cyan-400/40'
                  : 'text-stone-600 hover:bg-[#F3EDE2] hover:text-stone-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-slate-100'
              }`}
            >
              <Mic className="h-3.5 w-3.5" />
              Voice Studio
            </button>

            <button
              type="button"
              onClick={() => setTab('progress')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                tab === 'progress'
                  ? 'bg-stone-900 text-[#FAF7F2] dark:bg-cyan-400/15 dark:text-cyan-300 dark:ring-1 dark:ring-cyan-400/40'
                  : 'text-stone-600 hover:bg-[#F3EDE2] hover:text-stone-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-slate-100'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Progress
            </button>

            <button
              type="button"
              onClick={() => setTab('progress')}
              className="hidden items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-stone-600 transition hover:bg-[#F3EDE2] hover:text-stone-900 sm:inline-flex dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-slate-100"
            >
              <Bookmark className="h-3.5 w-3.5" />
              My Vocab ({savedPhrases.length})
            </button>
          </nav>

          {/* Right AI Settings, Theme Toggle & Profile Dropdown */}
          <div className="relative flex items-center gap-2" ref={profileMenuRef}>
            <button
              type="button"
              onClick={() => {
                setDraftAiSettings(aiSettings);
                setProviderMenuOpen(false);
                setActiveModal('settings');
              }}
              className="hidden items-center gap-1.5 rounded-full border border-[#B89F80]/70 bg-[#F5EDE0]/95 px-3 py-1.5 text-xs font-semibold text-[#2B1C10] shadow-xs transition hover:bg-[#E5D7C0] sm:inline-flex dark:border-cyan-400/25 dark:bg-[#151A2B]/90 dark:text-slate-200 dark:hover:border-cyan-400/50 dark:hover:text-cyan-300"
            >
              <Settings className="h-3.5 w-3.5" />
              <span>AI Settings</span>
            </button>

            {/* Smooth Sun / Moon Theme Toggler beside Profile */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Cream Mode'}
              className="relative flex h-9 w-16 items-center rounded-full border border-[#B89F80]/70 bg-[#EFE5D4] p-1 shadow-inner transition-colors duration-300 dark:border-cyan-400/30 dark:bg-[#151A2B]"
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full shadow-sm transition-all duration-300 ${
                  theme === 'dark'
                    ? 'translate-x-7 bg-gradient-to-br from-cyan-400 to-violet-500 text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.45)]'
                    : 'translate-x-0 bg-gradient-to-br from-[#FFFDF9] to-[#F3E6D0] text-amber-700'
                }`}
              >
                {theme === 'dark' ? (
                  <Moon className="h-3.5 w-3.5" />
                ) : (
                  <Sun className="h-3.5 w-3.5" />
                )}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setProfileMenuOpen((open) => !open)}
              aria-expanded={profileMenuOpen}
              aria-label="Open profile menu"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#B89F80]/70 bg-sky-600 text-white shadow-sm transition hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-stone-900/20 dark:border-cyan-400/40 dark:bg-gradient-to-br dark:from-cyan-500 dark:to-indigo-600 dark:shadow-[0_0_14px_rgba(34,211,238,0.25)]"
            >
              <User className="h-4 w-4" />
            </button>

            {profileMenuOpen && (
              <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-[#B89F80]/70 bg-[#FAF5EC] p-2 shadow-xl shadow-stone-900/15 dark:border-cyan-400/25 dark:bg-[#121625] dark:shadow-[0_12px_36px_rgba(0,0,0,0.6)]">
                <div className="flex items-center justify-between rounded-xl border border-[#D8CEC0] bg-white px-3 py-2.5 dark:border-white/10 dark:bg-[#181D30]">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-stone-900 dark:text-slate-100">
                      {user.name}
                    </div>
                    <div className="truncate text-xs text-stone-500 dark:text-slate-400">
                      {user.email}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      handleLogout();
                    }}
                    className="ml-2 shrink-0 text-xs font-semibold text-rose-600 hover:underline dark:text-rose-400"
                  >
                    Sign Out
                  </button>
                </div>

                {/* Live AI Model Status Card */}
                <div className="mt-2 flex items-center gap-2 rounded-xl border border-[#D8CEC0] bg-white px-3 py-2 text-xs font-semibold text-stone-800 dark:border-cyan-400/20 dark:bg-[#181D30] dark:text-slate-200">
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                      backendStatus.openaiConfigured
                        ? 'bg-emerald-500 dark:shadow-[0_0_8px_rgba(16,185,129,0.7)]'
                        : 'bg-amber-500'
                    }`}
                  />
                  <span className="truncate">{liveModelLabel}</span>
                </div>

                <div className="mt-1.5 space-y-0.5">
                  <a
                    href="#profile"
                    onClick={(e) => {
                      e.preventDefault();
                      setProfileMenuOpen(false);
                      setActiveModal('profile');
                    }}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-stone-700 transition hover:bg-[#EDE2CF] hover:text-stone-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-cyan-300"
                  >
                    <User className="h-4 w-4 text-stone-500 dark:text-slate-400" />
                    <span>Profile</span>
                  </a>

                  <a
                    href="#settings"
                    onClick={(e) => {
                      e.preventDefault();
                      setProfileMenuOpen(false);
                      setDraftAiSettings(aiSettings);
                      setProviderMenuOpen(false);
                      setActiveModal('settings');
                    }}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-stone-700 transition hover:bg-[#EDE2CF] hover:text-stone-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-cyan-300"
                  >
                    <Settings className="h-4 w-4 text-stone-500 dark:text-slate-400" />
                    <span>AI Settings</span>
                  </a>
                </div>

                <div className="mt-1.5 flex items-center justify-between border-t border-[#DFD6C7] pt-2 text-xs font-semibold dark:border-white/10">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-stone-700 hover:bg-[#EDE2CF] dark:text-slate-300 dark:hover:bg-white/5"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export JSON
                  </button>
                  <button
                    type="button"
                    onClick={handleResetDemo}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Demo
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-20 pt-6">
        <div className="rounded-[2rem] border border-[#B89F80]/55 bg-[#FAF4E8]/75 p-4 shadow-[0_16px_48px_rgba(62,42,25,0.07)] backdrop-blur-sm transition-colors sm:p-6 dark:border-cyan-400/20 dark:bg-[#0F1320]/75 dark:shadow-[0_16px_48px_rgba(34,211,238,0.06)]">
          {tab === 'progress' ? (
            <ProgressDashboard
              sessions={sessions}
              savedPhrases={savedPhrases}
              onRemovePhrase={(id) => setSavedPhrases(removeSavedPhrase(id))}
            />
          ) : stage === 'select' ? (
            <ScenarioSelector
              selectedScenario={selectedScenario}
              selectedLevel={selectedLevel}
              onSelectScenario={setSelectedScenario}
              onSelectLevel={setSelectedLevel}
              onStartSession={handleStartSession}
            />
          ) : stage === 'session' ? (
            <VoiceSession
              userName={user.name}
              scenario={selectedScenario}
              customTopic={customTopic}
              level={selectedLevel}
              backendStatus={backendStatus}
              onEndAndAnalyze={handleEndAndAnalyze}
              onCancel={() => setStage('select')}
            />
          ) : stage === 'analyzing' ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-[#D8CEC0] bg-white py-20 shadow-xs">
              <Loader2 className="h-9 w-9 animate-spin text-indigo-600" />
              <h2 className="mt-4 text-lg font-semibold text-stone-900">
                Analyzing your English conversation...
              </h2>
              <p className="mt-1 text-sm text-stone-500">
                Checking grammar, vocabulary, and natural phrasing.
              </p>
            </div>
          ) : (
            currentReport && (
              <CoachingReport
                report={currentReport}
                scenarioTitle={
                  customTopic ? `${selectedScenario.title}: ${customTopic}` : selectedScenario.title
                }
                onSavePhrase={handleSavePhrase}
                onPracticeAgain={() => setStage('select')}
              />
            )
          )}
        </div>
      </main>

      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/30 px-4 backdrop-blur-xs dark:bg-black/60">
          <div className="w-full max-w-md rounded-3xl border border-[#B89F80]/70 bg-white p-6 shadow-xl dark:border-cyan-400/25 dark:bg-[#121625] dark:shadow-[0_0_40px_rgba(34,211,238,0.12)]">
            <div className="flex items-center justify-between border-b border-[#EFE8DC] pb-3 dark:border-white/10">
              <h3 className="text-base font-semibold text-stone-900 dark:text-slate-100">
                {activeModal === 'profile' ? 'Learner Profile' : 'AI Engine Settings'}
              </h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Close dialog"
                className="rounded-lg p-1 text-stone-400 hover:bg-[#F5EFE6] hover:text-stone-900 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {activeModal === 'profile' ? (
              <div className="mt-4 space-y-3 text-sm">
                <div className="rounded-2xl border border-[#EAE2D6] bg-[#FAF7F2] p-3.5 dark:border-white/10 dark:bg-[#181D30]">
                  <div className="text-xs text-stone-500 dark:text-slate-400">Name</div>
                  <div className="font-semibold text-stone-900 dark:text-slate-100">{user.name}</div>
                </div>
                <div className="rounded-2xl border border-[#EAE2D6] bg-[#FAF7F2] p-3.5 dark:border-white/10 dark:bg-[#181D30]">
                  <div className="text-xs text-stone-500 dark:text-slate-400">Email</div>
                  <div className="font-semibold text-stone-900 dark:text-slate-100">{user.email}</div>
                </div>
                {user.learningGoal && (
                  <div className="rounded-2xl border border-[#EAE2D6] bg-[#FAF7F2] p-3.5 dark:border-white/10 dark:bg-[#181D30]">
                    <div className="text-xs text-stone-500 dark:text-slate-400">Learning Goal</div>
                    <div className="font-semibold text-stone-900 dark:text-slate-100">{user.learningGoal}</div>
                  </div>
                )}
                <div className="rounded-2xl border border-[#EAE2D6] bg-[#FAF7F2] p-3.5 dark:border-white/10 dark:bg-[#181D30]">
                  <div className="text-xs text-stone-500 dark:text-slate-400">Completed Sessions</div>
                  <div className="font-semibold text-stone-900 dark:text-slate-100">{sessions.length}</div>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-4 text-sm">
                <p className="text-xs leading-relaxed text-stone-600 dark:text-slate-400">
                  By default, FluentPulse uses the built-in server AI engine (Groq + Fish Audio).
                  Switch providers or optionally provide your own API key (stored locally in your browser).
                </p>

                <div className="relative">
                  <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                    AI Provider
                  </label>
                  <button
                    type="button"
                    onClick={() => setProviderMenuOpen((o) => !o)}
                    className="flex w-full items-center justify-between rounded-xl border border-[#7A593A]/70 bg-[#FAF7F2] px-3.5 py-2.5 text-left text-sm font-medium text-stone-900 dark:border-cyan-400/30 dark:bg-[#181D30] dark:text-slate-100"
                  >
                    <span>
                      {draftAiSettings.provider === 'auto'
                        ? 'Server Default (Groq AI · gpt-oss-20b)'
                        : draftAiSettings.provider === 'groq'
                          ? 'Groq AI (openai/gpt-oss-20b)'
                          : draftAiSettings.provider === 'gemini'
                            ? 'Google Gemini (gemini-2.5-flash)'
                            : 'Demo Coach (Built-in, Offline)'}
                    </span>
                    <ChevronDown className="h-4 w-4 text-stone-500 dark:text-slate-400" />
                  </button>

                  {providerMenuOpen && (
                    <div className="absolute left-0 right-0 z-30 mt-1.5 rounded-2xl border border-[#6E4F33] bg-white p-1.5 shadow-xl dark:border-cyan-400/30 dark:bg-[#181D30]">
                      {[
                        { id: 'auto' as const, label: 'Server Default (Groq AI · gpt-oss-20b)' },
                        { id: 'groq' as const, label: 'Groq AI (openai/gpt-oss-20b)' },
                        { id: 'gemini' as const, label: 'Google Gemini (gemini-2.5-flash)' },
                        { id: 'demo' as const, label: 'Demo Coach (Built-in, Offline)' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setDraftAiSettings((s) => ({ ...s, provider: opt.id }));
                            setProviderMenuOpen(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                            draftAiSettings.provider === opt.id
                              ? 'bg-[#F5EFE6] text-stone-900 dark:bg-cyan-400/15 dark:text-cyan-300'
                              : 'text-stone-700 hover:bg-[#F5EFE6] dark:text-slate-300 dark:hover:bg-white/5'
                          }`}
                        >
                          <span>{opt.label}</span>
                          {draftAiSettings.provider === opt.id && (
                            <Check className="h-3.5 w-3.5 text-[#3E2A19] dark:text-cyan-300" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                    API Key (Optional Override)
                  </label>
                  <input
                    type="password"
                    value={draftAiSettings.apiKey}
                    onChange={(e) =>
                      setDraftAiSettings((s) => ({ ...s, apiKey: e.target.value }))
                    }
                    placeholder="gsk_... or AQ..."
                    className="w-full rounded-xl border border-[#D8CEC0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:outline-none dark:border-white/15 dark:bg-[#181D30] dark:text-slate-100 dark:focus:border-cyan-400"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="rounded-xl border border-[#D8CEC0] px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-[#F5EFE6] dark:border-white/15 dark:text-slate-300 dark:hover:bg-white/5"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveAiSettings}
                    className="rounded-xl bg-[#3E2A19] px-4 py-2 text-xs font-semibold text-[#F5EDE0] hover:bg-[#2B1C10] dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
                  >
                    Save Settings
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl border border-[#D8CEC0] bg-stone-900 px-4 py-2.5 text-sm text-[#FAF7F2] shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
