import { ArrowRight, Eye, EyeOff, Headphones, Lock, Mail, Moon, Sparkles, Sun, Target, User } from 'lucide-react';
import { useState } from 'react';
import { loginAsGuest, loginUser, signUpUser, type AuthUser } from '../services/auth';
import type { ThemeMode } from '../services/theme';
import type { CefrLevel } from '../types';

interface AuthPageProps {
  onAuthenticated: (user: AuthUser) => void;
  theme?: ThemeMode;
  onToggleTheme?: () => void;
}

export function AuthPage({ onAuthenticated, theme = 'light', onToggleTheme }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [targetLevel, setTargetLevel] = useState<CefrLevel>('B1-B2');
  const [learningGoal, setLearningGoal] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      if (mode === 'login') {
        const user = loginUser({ email, password });
        onAuthenticated(user);
      } else {
        signUpUser({ name, email, password, targetLevel, learningGoal });
        setPassword('');
        setShowPassword(false);
        setMode('login');
        setNotice('Account created! Please sign in to continue.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10 text-stone-900 dark:text-slate-100">
      <div className="w-full max-w-md rounded-3xl border border-[#B89F80]/60 bg-gradient-to-b from-[#FFFDF9] to-[#F7F0E3] p-7 shadow-[0_20px_50px_rgba(62,42,25,0.12)] backdrop-blur-xl dark:border-cyan-400/20 dark:bg-gradient-to-b dark:from-[#141929] dark:to-[#0F1320] dark:shadow-[0_20px_50px_rgba(0,0,0,0.65)]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#4E3520] to-[#2B1C10] text-[#FAF5EC] shadow-md shadow-[#3E2A19]/20 dark:from-cyan-400 dark:to-indigo-500 dark:text-slate-950">
              <Headphones className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-stone-900 dark:text-slate-100">
                  FluentPulse
                </h1>
                <span className="rounded-md bg-[#3E2A19] px-1.5 py-0.5 text-[10px] font-bold text-[#F5EDE0] dark:bg-cyan-400/15 dark:text-cyan-300 dark:ring-1 dark:ring-cyan-400/30">
                  AI
                </span>
              </div>
              <p className="text-xs text-stone-500 dark:text-slate-400">
                Spoken English Practice Studio
              </p>
            </div>
          </div>
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D8CEC0] bg-[#FAF7F2] text-amber-700 transition hover:bg-[#EFE5D4] dark:border-cyan-400/25 dark:bg-[#181D30] dark:text-cyan-300 dark:hover:border-cyan-400/50"
            >
              {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
          )}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-1.5 rounded-2xl border border-[#E7DFD3] bg-[#FAF7F2] p-1 dark:border-white/10 dark:bg-[#0B0E18]">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`rounded-xl py-2 text-sm font-medium transition ${
              mode === 'login'
                ? 'bg-stone-900 text-[#FAF7F2] shadow-xs dark:bg-cyan-400/15 dark:text-cyan-300 dark:ring-1 dark:ring-cyan-400/35'
                : 'text-stone-600 hover:text-stone-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError(null);
            }}
            className={`rounded-xl py-2 text-sm font-medium transition ${
              mode === 'signup'
                ? 'bg-stone-900 text-[#FAF7F2] shadow-xs dark:bg-cyan-400/15 dark:text-cyan-300 dark:ring-1 dark:ring-cyan-400/35'
                : 'text-stone-600 hover:text-stone-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {mode === 'signup' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-600">Full Name</label>
              <div className="relative">
                <User className="absolute left-3.5 top-3 h-4 w-4 text-stone-400" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Likhitesh"
                  className="w-full rounded-xl border border-[#D8CEC0] bg-[#FAF7F2] py-2.5 pl-10 pr-3.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-stone-600">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3 h-4 w-4 text-stone-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#D8CEC0] bg-[#FAF7F2] py-2.5 pl-10 pr-3.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-stone-600">Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-stone-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={4}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#D8CEC0] bg-[#FAF7F2] py-2.5 pl-10 pr-10 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-2.5 rounded-md p-0.5 text-stone-500 transition hover:text-stone-900"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {mode === 'signup' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-stone-600">
                  Target Level
                </label>
                <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#D8CEC0] bg-[#FAF7F2] p-1">
                  {(['A1-A2', 'B1-B2', 'C1-C2'] as CefrLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setTargetLevel(lvl)}
                      className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
                        targetLevel === lvl
                          ? 'bg-[#3E2A19] text-[#F5EDE0]'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-stone-600">
                  Learning Goal
                </label>
                <div className="relative">
                  <Target className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
                  <input
                    type="text"
                    value={learningGoal}
                    onChange={(e) => setLearningGoal(e.target.value)}
                    placeholder="e.g., Job Interview"
                    className="w-full rounded-xl border border-[#D8CEC0] bg-[#FAF7F2] py-2 pl-9 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {notice && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800">
              {notice}
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 py-2.5 text-sm font-semibold text-[#FAF7F2] shadow-sm transition hover:bg-stone-800"
          >
            {mode === 'login' ? 'Sign In to Practice' : 'Create Free Account'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#E7DFD3]" />
          <span className="text-[11px] uppercase tracking-wider text-stone-400">or</span>
          <div className="h-px flex-1 bg-[#E7DFD3]" />
        </div>

        <button
          type="button"
          onClick={() => onAuthenticated(loginAsGuest())}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#D8CEC0] bg-[#FAF7F2] py-2.5 text-sm font-medium text-stone-800 transition hover:border-stone-900 hover:bg-[#F3EDE2]"
        >
          <Sparkles className="h-4 w-4 text-amber-600" />
          Continue as Guest Learner
        </button>

        <p className="mt-4 text-center text-[11px] text-stone-400">
          Template local auth — ready to connect to a database later.
        </p>
      </div>
    </div>
  );
}
