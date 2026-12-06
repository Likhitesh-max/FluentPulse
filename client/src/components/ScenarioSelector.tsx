import {
  Briefcase,
  Coffee,
  GraduationCap,
  Plane,
  Play,
  Presentation,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { CEFR_LEVELS, SCENARIOS } from '../data/scenarios';
import type { CefrLevel, Scenario } from '../types';

const ICONS: Record<string, typeof Coffee> = {
  Coffee,
  Briefcase,
  Plane,
  GraduationCap,
  Presentation,
  Sparkles,
};

const CATEGORY_STYLES: Record<string, { iconBg: string; badge: string }> = {
  Everyday: {
    iconBg: 'bg-amber-100 text-amber-800 border border-amber-200/80',
    badge: 'bg-amber-50 text-amber-800 border border-amber-200/70',
  },
  Career: {
    iconBg: 'bg-indigo-100 text-indigo-800 border border-indigo-200/80',
    badge: 'bg-indigo-50 text-indigo-800 border border-indigo-200/70',
  },
  Travel: {
    iconBg: 'bg-sky-100 text-sky-800 border border-sky-200/80',
    badge: 'bg-sky-50 text-sky-800 border border-sky-200/70',
  },
  'Exam Prep': {
    iconBg: 'bg-emerald-100 text-emerald-800 border border-emerald-200/80',
    badge: 'bg-emerald-50 text-emerald-800 border border-emerald-200/70',
  },
  Workplace: {
    iconBg: 'bg-violet-100 text-violet-800 border border-violet-200/80',
    badge: 'bg-violet-50 text-violet-800 border border-violet-200/70',
  },
  Custom: {
    iconBg: 'bg-rose-100 text-rose-800 border border-rose-200/80',
    badge: 'bg-rose-50 text-rose-800 border border-rose-200/70',
  },
};

interface ScenarioSelectorProps {
  selectedScenario: Scenario;
  selectedLevel: CefrLevel;
  onSelectScenario: (scenario: Scenario) => void;
  onSelectLevel: (level: CefrLevel) => void;
  onStartSession: (customTopic?: string) => void;
}

export function ScenarioSelector({
  selectedScenario,
  selectedLevel,
  onSelectScenario,
  onSelectLevel,
  onStartSession,
}: ScenarioSelectorProps) {
  const [customTopic, setCustomTopic] = useState('');

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-[#B89F80]/55 bg-gradient-to-b from-[#FFFDF9] to-[#F8F2E6] p-5 shadow-[0_8px_24px_rgba(62,42,25,0.05)] dark:border-cyan-400/20 dark:bg-gradient-to-b dark:from-[#151A2B] dark:to-[#111524] dark:shadow-[0_8px_24px_rgba(0,0,0,0.4)]">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#6E4F33] dark:text-cyan-300/90">
            1. Target Proficiency
          </h2>
          <span className="text-[11px] font-medium text-stone-500 dark:text-slate-400">
            Controls AI sentence fluency
          </span>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {CEFR_LEVELS.map((lvl) => {
            const active = selectedLevel === lvl.value;
            return (
              <button
                key={lvl.value}
                type="button"
                onClick={() => onSelectLevel(lvl.value)}
                className={`rounded-2xl border p-3.5 text-left transition-all ${
                  active
                    ? 'border-[#4E3520] bg-gradient-to-br from-[#4E3520] to-[#2E1E10] text-[#FAF5EC] shadow-md shadow-[#3E2A19]/15 dark:border-cyan-400/50 dark:from-cyan-500/20 dark:to-indigo-500/20 dark:text-white dark:shadow-[0_0_16px_rgba(34,211,238,0.12)]'
                    : 'border-[#DFD4C3] bg-white/80 text-stone-800 hover:border-[#8C6D46] hover:bg-white dark:border-white/10 dark:bg-[#0D101B]/80 dark:text-slate-200 dark:hover:border-cyan-400/35'
                }`}
              >
                <div className="text-sm font-semibold">{lvl.label}</div>
                <div
                  className={`mt-0.5 text-xs ${
                    active ? 'text-[#E5D7C0] dark:text-cyan-200/80' : 'text-stone-500 dark:text-slate-400'
                  }`}
                >
                  {lvl.subtitle}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#6E4F33] dark:text-cyan-300/90">
            2. Choose a Practice Scenario
          </h2>
          <span className="rounded-full bg-[#E5D7C0]/70 px-2.5 py-0.5 text-[11px] font-semibold text-[#4E3520] dark:bg-cyan-400/10 dark:text-cyan-300">
            {SCENARIOS.length} scenarios
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {SCENARIOS.map((scenario) => {
            const Icon = ICONS[scenario.icon] || Sparkles;
            const active = selectedScenario.id === scenario.id;
            const style = CATEGORY_STYLES[scenario.category] || CATEGORY_STYLES.Everyday;

            return (
              <button
                key={scenario.id}
                type="button"
                onClick={() => onSelectScenario(scenario)}
                className={`group flex flex-col justify-between rounded-3xl border p-4.5 text-left transition-all duration-200 ${
                  active
                    ? 'border-[#4E3520] bg-gradient-to-b from-[#FFFDF9] to-[#F5ECDD] shadow-[0_12px_28px_rgba(62,42,25,0.12)] ring-1 ring-[#4E3520]/20 -translate-y-0.5 dark:border-cyan-400/60 dark:from-[#182036] dark:to-[#121728] dark:ring-cyan-400/25 dark:shadow-[0_0_22px_rgba(34,211,238,0.12)]'
                    : 'border-[#C9B79E]/70 bg-gradient-to-b from-[#FFFDF9]/95 to-[#F7F0E4]/90 hover:-translate-y-0.5 hover:border-[#7A593A] hover:shadow-md dark:border-white/10 dark:from-[#151A2B]/90 dark:to-[#111524]/90 dark:hover:border-cyan-400/35'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-2xl transition-transform group-hover:scale-105 ${style.iconBg}`}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${style.badge}`}
                    >
                      {scenario.category}
                    </span>
                  </div>
                  <h3 className="mt-3.5 text-base font-semibold tracking-tight text-stone-900 dark:text-slate-100">
                    {scenario.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-stone-500 dark:text-slate-400">
                    {scenario.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {selectedScenario.id === 'custom-topic' && (
          <div className="rounded-3xl border border-[#B89F80]/60 bg-[#FFFDF9] p-4 shadow-xs">
            <label htmlFor="custom-topic-input" className="block text-xs font-semibold text-[#4E3520]">
              Custom Topic (optional)
            </label>
            <input
              id="custom-topic-input"
              type="text"
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              placeholder="e.g., Explaining my final-year AI project to a recruiter"
              className="mt-2 w-full rounded-xl border border-[#C9B79E] bg-[#FAF5EC] px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#4E3520] focus:outline-none"
            />
          </div>
        )}
      </section>

      <div className="flex flex-col items-stretch justify-between gap-4 rounded-3xl border border-[#8C6D46]/60 bg-gradient-to-r from-[#4E3520] via-[#3E2A19] to-[#2B1C10] p-5 text-[#FAF5EC] shadow-[0_12px_32px_rgba(43,28,16,0.22)] sm:flex-row sm:items-center dark:border-cyan-400/30 dark:from-[#161D33] dark:via-[#121728] dark:to-[#0E1220] dark:shadow-[0_0_28px_rgba(34,211,238,0.1)]">
        <div>
          <div className="text-sm font-semibold">
            Ready: {selectedScenario.title} ({selectedLevel})
          </div>
          <div className="mt-0.5 text-xs text-[#DFD0BA] dark:text-slate-400">
            Speak naturally at 1.0x pace — get real-time Fish Audio replies and AI coaching.
          </div>
        </div>
        <button
          type="button"
          onClick={() => onStartSession(customTopic.trim() || undefined)}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#FAF5EC] px-5 py-3 text-sm font-bold text-[#2B1C10] shadow-md transition hover:bg-white active:scale-[0.98] dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300 dark:shadow-[0_0_16px_rgba(34,211,238,0.3)]"
        >
          <Play className="h-4 w-4 fill-current" />
          Start Practice Session
        </button>
      </div>
    </div>
  );
}
