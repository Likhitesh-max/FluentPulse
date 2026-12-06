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
      <section className="rounded-3xl border-2 border-[#7A593A] bg-[#F7F1E6] p-5 shadow-xs">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
          1. Target Proficiency
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {CEFR_LEVELS.map((lvl) => {
            const active = selectedLevel === lvl.value;
            return (
              <button
                key={lvl.value}
                type="button"
                onClick={() => onSelectLevel(lvl.value)}
                className={`rounded-2xl border p-3.5 text-left transition ${
                  active
                    ? 'border-stone-900 bg-[#F5EFE6] text-stone-900 ring-1 ring-stone-900/10'
                    : 'border-[#EAE2D6] bg-[#FCFBF8] text-stone-700 hover:border-stone-400'
                }`}
              >
                <div className="text-sm font-semibold">{lvl.label}</div>
                <div className="mt-0.5 text-xs text-stone-500">{lvl.subtitle}</div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
            2. Choose a Practice Scenario
          </h2>
          <span className="text-xs text-stone-400">{SCENARIOS.length} scenarios</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SCENARIOS.map((scenario) => {
            const Icon = ICONS[scenario.icon] || Sparkles;
            const active = selectedScenario.id === scenario.id;
            return (
              <button
                key={scenario.id}
                type="button"
                onClick={() => onSelectScenario(scenario)}
                className={`flex flex-col justify-between rounded-3xl border-2 p-4 text-left transition ${
                  active
                    ? 'border-[#4A321F] bg-[#FBF7F0] shadow-sm ring-1 ring-[#4A321F]/20'
                    : 'border-[#8D6C4C] bg-[#F6EFE2] hover:border-[#4A321F] hover:bg-[#FBF7F0]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${
                        active
                          ? 'bg-stone-900 text-[#FAF7F2]'
                          : 'bg-[#F3EDE2] text-stone-700'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="rounded-full bg-[#F3EDE2] px-2.5 py-0.5 text-[11px] font-medium text-stone-600">
                      {scenario.category}
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-stone-900">{scenario.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-stone-500">
                    {scenario.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {selectedScenario.id === 'custom-topic' && (
          <div className="rounded-3xl border border-[#E7DFD3] bg-white p-4 shadow-xs">
            <label htmlFor="custom-topic-input" className="block text-xs font-medium text-stone-600">
              Custom Topic (optional)
            </label>
            <input
              id="custom-topic-input"
              type="text"
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              placeholder="e.g., Explaining my final-year AI project to a recruiter"
              className="mt-2 w-full rounded-xl border border-[#DFD6C7] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:outline-none"
            />
          </div>
        )}
      </section>

      <div className="flex flex-col items-stretch justify-between gap-3 rounded-3xl border-2 border-[#6E4F33] bg-[#E5D7C0] p-5 sm:flex-row sm:items-center">
        <div>
          <div className="text-sm font-semibold text-stone-900">
            Ready: {selectedScenario.title} ({selectedLevel})
          </div>
          <div className="text-xs text-stone-600">
            Speak naturally — hear Fish Audio replies and get AI coaching afterward.
          </div>
        </div>
        <button
          type="button"
          onClick={() => onStartSession(customTopic.trim() || undefined)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-stone-900 px-5 py-3 text-sm font-semibold text-[#FAF7F2] shadow-sm transition hover:bg-stone-800 active:scale-[0.99]"
        >
          <Play className="h-4 w-4 fill-current" />
          Start Practice Session
        </button>
      </div>
    </div>
  );
}
