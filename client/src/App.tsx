import {
  BarChart3,
  Bookmark,
  Headphones,
  Home,
  Loader2,
  LogOut,
  Mic,
  Settings,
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
import { analyzeConversation, fetchBackendStatus } from './services/api';
import { getCurrentUser, logoutUser, type AuthUser } from './services/auth';
import {
  addSavedPhrase,
  loadSavedPhrases,
  loadSessions,
  removeSavedPhrase,
  saveSession,
} from './services/storage';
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
  const [selectedLevel, setSelectedLevel] = useState<CefrLevel>('B1-B2');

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
    return <AuthPage onAuthenticated={setUser} />;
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

  return (
    <div className="min-h-screen bg-[#E6DAC4] text-stone-900">
      {/* Floating Pill Navbar inside a half-blurred rounded outer bar */}
      <header className="sticky top-0 z-30 px-4 pt-4">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 rounded-[2rem] border-2 border-[#6E4F33]/70 bg-[#EDE2CF]/55 px-3.5 py-2 shadow-md backdrop-blur-md">
          {/* Brand Pill */}
          <div className="flex items-center gap-2.5 rounded-full border-2 border-[#6E4F33] bg-[#F5EDE0]/95 px-3.5 py-1.5 shadow-sm backdrop-blur-xl">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#3E2A19] text-[#F5EDE0]">
              <Headphones className="h-3.5 w-3.5" />
            </div>
            <span className="text-sm font-semibold tracking-tight text-[#2B1C10]">
              FluentPulse
            </span>
          </div>

          {/* Center Navigation Pill */}
          <nav
            aria-label="Primary"
            className="flex items-center gap-1 rounded-full border-2 border-[#6E4F33] bg-[#F5EDE0]/95 p-1.5 shadow-sm backdrop-blur-xl"
          >
            <button
              type="button"
              onClick={() => {
                setTab('practice');
                setStage('select');
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                tab === 'practice' && stage === 'select'
                  ? 'bg-stone-900 text-[#FAF7F2]'
                  : 'text-stone-600 hover:bg-[#F3EDE2] hover:text-stone-900'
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
                  ? 'bg-stone-900 text-[#FAF7F2]'
                  : 'text-stone-600 hover:bg-[#F3EDE2] hover:text-stone-900'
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
                  ? 'bg-stone-900 text-[#FAF7F2]'
                  : 'text-stone-600 hover:bg-[#F3EDE2] hover:text-stone-900'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Progress
            </button>

            <button
              type="button"
              onClick={() => setTab('progress')}
              className="hidden items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-stone-600 transition hover:bg-[#F3EDE2] hover:text-stone-900 sm:inline-flex"
            >
              <Bookmark className="h-3.5 w-3.5" />
              My Vocab ({savedPhrases.length})
            </button>
          </nav>

          {/* Right Profile Dropdown */}
          <div className="relative" ref={profileMenuRef}>
            <button
              type="button"
              onClick={() => setProfileMenuOpen((open) => !open)}
              aria-expanded={profileMenuOpen}
              aria-label="Open profile menu"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D8CEC0] bg-sky-600 text-white shadow-sm transition hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-stone-900/20"
            >
              <User className="h-4 w-4" />
            </button>

            {profileMenuOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#D8CEC0] bg-white p-1.5 shadow-xl shadow-stone-900/10">
                <div className="border-b border-[#EFE8DC] px-3 py-2">
                  <div className="truncate text-sm font-semibold text-stone-900">{user.name}</div>
                  <div className="truncate text-xs text-stone-500">{user.email}</div>
                </div>

                <div className="py-1">
                  <a
                    href="#profile"
                    onClick={(e) => {
                      e.preventDefault();
                      setProfileMenuOpen(false);
                      setActiveModal('profile');
                    }}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-stone-700 transition hover:bg-[#F5EFE6] hover:text-stone-900"
                  >
                    <User className="h-4 w-4 text-stone-500" />
                    <span>Profile</span>
                  </a>

                  <a
                    href="#settings"
                    onClick={(e) => {
                      e.preventDefault();
                      setProfileMenuOpen(false);
                      setActiveModal('settings');
                    }}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-stone-700 transition hover:bg-[#F5EFE6] hover:text-stone-900"
                  >
                    <Settings className="h-4 w-4 text-stone-500" />
                    <span>Settings</span>
                  </a>
                </div>

                <div className="border-t border-[#EFE8DC] pt-1">
                  <a
                    href="#logout"
                    onClick={(e) => {
                      e.preventDefault();
                      setProfileMenuOpen(false);
                      handleLogout();
                    }}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Logout</span>
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-20 pt-6">
        <div className="rounded-[2rem] border-2 border-[#6E4F33] bg-[#EFE5D4]/90 p-4 shadow-md sm:p-6">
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/30 px-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-[#D8CEC0] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#EFE8DC] pb-3">
              <h3 className="text-base font-semibold text-stone-900">
                {activeModal === 'profile' ? 'Learner Profile' : 'Practice Settings'}
              </h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Close dialog"
                className="rounded-lg p-1 text-stone-400 hover:bg-[#F5EFE6] hover:text-stone-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {activeModal === 'profile' ? (
              <div className="mt-4 space-y-3 text-sm">
                <div className="rounded-2xl border border-[#EAE2D6] bg-[#FAF7F2] p-3.5">
                  <div className="text-xs text-stone-500">Name</div>
                  <div className="font-semibold text-stone-900">{user.name}</div>
                </div>
                <div className="rounded-2xl border border-[#EAE2D6] bg-[#FAF7F2] p-3.5">
                  <div className="text-xs text-stone-500">Email</div>
                  <div className="font-semibold text-stone-900">{user.email}</div>
                </div>
                <div className="rounded-2xl border border-[#EAE2D6] bg-[#FAF7F2] p-3.5">
                  <div className="text-xs text-stone-500">Completed Sessions</div>
                  <div className="font-semibold text-stone-900">{sessions.length}</div>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-3 text-sm">
                <div className="rounded-2xl border border-[#EAE2D6] bg-[#FAF7F2] p-3.5">
                  <div className="text-xs text-stone-500">AI Coaching Engine</div>
                  <div className="font-semibold text-stone-900">
                    {backendStatus.aiProvider.toUpperCase()} ({backendStatus.openaiModel})
                  </div>
                </div>
                <div className="rounded-2xl border border-[#EAE2D6] bg-[#FAF7F2] p-3.5">
                  <div className="text-xs text-stone-500">Voice Synthesis</div>
                  <div className="font-semibold text-stone-900">
                    {backendStatus.fishAudioConfigured ? 'Fish Audio (s2.1-pro-free)' : 'Browser Speech'}
                  </div>
                </div>
                <div className="rounded-2xl border border-[#EAE2D6] bg-[#FAF7F2] p-3.5">
                  <div className="text-xs text-stone-500">Target Level</div>
                  <div className="font-semibold text-stone-900">{selectedLevel}</div>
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
