import { Bookmark, Clock, Flame, Trash2, Trophy } from 'lucide-react';
import { calculateStreakDays } from '../services/storage';
import type { SavedPhrase, SessionRecord } from '../types';

interface ProgressDashboardProps {
  sessions: SessionRecord[];
  savedPhrases: SavedPhrase[];
  onRemovePhrase: (id: string) => void;
}

export function ProgressDashboard({
  sessions,
  savedPhrases,
  onRemovePhrase,
}: ProgressDashboardProps) {
  const streak = calculateStreakDays(sessions);
  const totalMinutes = Math.max(
    Math.round(sessions.reduce((sum, s) => sum + s.durationSeconds, 0) / 60),
    0
  );
  const avgScore =
    sessions.length > 0
      ? Math.round(sessions.reduce((sum, s) => sum + s.report.overallScore, 0) / sessions.length)
      : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-3xl border border-[#B89F80]/55 bg-gradient-to-br from-orange-50/80 to-[#F7F0E3] p-4 shadow-xs dark:border-cyan-400/20 dark:from-[#181D30] dark:to-[#111524]">
          <div className="flex items-center gap-2 text-xs font-medium text-stone-600 dark:text-slate-400">
            <Flame className="h-4 w-4 text-orange-500" />
            Streak
          </div>
          <div className="mt-2 text-2xl font-bold text-stone-900 dark:text-slate-100">{streak}d</div>
        </div>
        <div className="rounded-3xl border border-[#B89F80]/55 bg-gradient-to-br from-sky-50/80 to-[#F7F0E3] p-4 shadow-xs dark:border-cyan-400/20 dark:from-[#181D30] dark:to-[#111524]">
          <div className="flex items-center gap-2 text-xs font-medium text-stone-600 dark:text-slate-400">
            <Clock className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
            Practice
          </div>
          <div className="mt-2 text-2xl font-bold text-stone-900 dark:text-slate-100">{totalMinutes}m</div>
        </div>
        <div className="rounded-3xl border border-[#B89F80]/55 bg-gradient-to-br from-amber-50/80 to-[#F7F0E3] p-4 shadow-xs dark:border-cyan-400/20 dark:from-[#181D30] dark:to-[#111524]">
          <div className="flex items-center gap-2 text-xs font-medium text-stone-600 dark:text-slate-400">
            <Trophy className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            Avg Score
          </div>
          <div className="mt-2 text-2xl font-bold text-stone-900 dark:text-slate-100">{avgScore || '—'}</div>
        </div>
      </div>

      <section className="rounded-3xl border border-[#B89F80]/55 bg-gradient-to-b from-[#FFFDF9] to-[#F7F0E3] p-5 shadow-xs dark:border-cyan-400/20 dark:bg-gradient-to-b dark:from-[#151A2B] dark:to-[#111524]">
        <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
          <Bookmark className="h-4 w-4 text-indigo-600" />
          Saved Vocabulary & Phrases ({savedPhrases.length})
        </h3>
        {savedPhrases.length === 0 ? (
          <p className="mt-3 text-sm text-stone-500">
            Save natural phrases from your coaching reports to review them here.
          </p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {savedPhrases.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-[#EAE2D6] bg-[#FCFBF8] p-3.5"
              >
                <div>
                  <div className="text-sm font-semibold text-stone-900">{item.phrase}</div>
                  {item.note && <div className="mt-0.5 text-xs text-stone-500">{item.note}</div>}
                </div>
                <button
                  type="button"
                  onClick={() => onRemovePhrase(item.id)}
                  aria-label="Remove saved phrase"
                  className="rounded-lg p-1.5 text-stone-400 transition hover:bg-[#F3EDE2] hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-[#B89F80]/55 bg-gradient-to-b from-[#FFFDF9] to-[#F7F0E3] p-5 shadow-xs dark:border-cyan-400/20 dark:bg-gradient-to-b dark:from-[#151A2B] dark:to-[#111524]">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
          Recent Sessions ({sessions.length})
        </h3>
        {sessions.length === 0 ? (
          <p className="mt-3 text-sm text-stone-500">
            No completed sessions yet. Start a practice conversation to see your progress!
          </p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {sessions.map((session) => (
              <div
                key={session.id}
                className="flex items-center justify-between rounded-2xl border border-[#EAE2D6] bg-[#FCFBF8] p-3.5"
              >
                <div>
                  <div className="text-sm font-semibold text-stone-900">{session.scenarioTitle}</div>
                  <div className="mt-0.5 text-xs text-stone-500">
                    {session.level} · {session.turnCount} turns ·{' '}
                    {new Date(session.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <div className="rounded-xl bg-[#F3EDE2] px-3 py-1 text-sm font-bold text-stone-900">
                  {session.report.overallScore}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
