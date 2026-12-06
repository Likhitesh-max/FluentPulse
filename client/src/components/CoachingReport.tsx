import { ArrowRight, BookmarkPlus, CheckCircle2, Download, RotateCcw, Sparkles } from 'lucide-react';
import type { CoachingReport as CoachingReportType } from '../types';

interface CoachingReportProps {
  report: CoachingReportType;
  scenarioTitle: string;
  onSavePhrase: (phrase: string, note: string) => void;
  onPracticeAgain: () => void;
}

function ScoreCard({ label, value }: { label: string; value: number }) {
  const color =
    value >= 80 ? 'text-emerald-700' : value >= 65 ? 'text-amber-700' : 'text-rose-700';
  const barColor =
    value >= 80 ? 'bg-emerald-500' : value >= 65 ? 'bg-amber-500' : 'bg-rose-500';

  return (
    <div className="rounded-2xl border border-[#B89F80]/55 bg-gradient-to-b from-[#FFFDF9] to-[#F7F0E3] p-4 text-center shadow-xs dark:border-cyan-400/20 dark:bg-gradient-to-b dark:from-[#151A2B] dark:to-[#111524]">
      <div className={`text-2xl font-bold ${color}`}>{value}</div>
      <div className="mt-0.5 text-xs font-medium text-stone-600 dark:text-slate-400">{label}</div>
      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E6DAC4] dark:bg-white/10">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
    </div>
  );
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function printReportAsPdf(report: CoachingReportType, scenarioTitle: string) {
  const win = window.open('', '_blank', 'width=860,height=920');
  if (!win) {
    window.print();
    return;
  }

  const correctionsHtml = report.corrections.length
    ? report.corrections
        .map(
          (c) => `
      <div class="card">
        <div><span class="bad">${escapeHtml(c.original)}</span> &rarr; <span class="good">${escapeHtml(c.corrected)}</span></div>
        <p class="muted">${escapeHtml(c.explanation)}</p>
      </div>`
        )
        .join('')
    : '<p class="muted">No major grammar corrections needed in this session.</p>';

  const upgradesHtml = report.upgradedPhrases.length
    ? report.upgradedPhrases
        .map(
          (u) => `
      <div class="card">
        <div class="muted">Instead of: "${escapeHtml(u.basic)}"</div>
        <div><strong>Try: "${escapeHtml(u.natural)}"</strong></div>
        <p class="muted">${escapeHtml(u.context)}</p>
      </div>`
        )
        .join('')
    : '';

  const stepsHtml = report.nextSteps
    .map((s) => `<li>${escapeHtml(s)}</li>`)
    .join('');

  win.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>FluentPulse Report - ${escapeHtml(scenarioTitle)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #1c1917; padding: 32px; max-width: 780px; margin: 0 auto; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #6E4F33; padding-bottom: 16px; margin-bottom: 20px; }
    .score-box { background: #F5EDE0; border: 2px solid #6E4F33; border-radius: 14px; padding: 12px 22px; text-align: center; }
    .score-num { font-size: 28px; font-weight: 800; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 22px; }
    .mini { border: 1px solid #C5B39B; background: #FAF7F2; border-radius: 12px; padding: 12px; text-align: center; }
    .card { border: 1px solid #D8CEC0; background: #FAF7F2; border-radius: 10px; padding: 10px 14px; margin-bottom: 10px; }
    .bad { color: #be123c; text-decoration: line-through; }
    .good { color: #047857; font-weight: 600; }
    .muted { color: #57534e; font-size: 13px; margin: 4px 0 0; }
    h2 { font-size: 14px; text-transform: uppercase; letter-spacing: 0.06em; color: #6E4F33; margin: 22px 0 10px; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div style="font-size:12px;color:#6E4F33;font-weight:700;">FLUENTPULSE AI · SESSION COACHING REPORT</div>
      <h1 style="margin:4px 0 6px;font-size:22px;">${escapeHtml(scenarioTitle)}</h1>
      <div class="muted">${new Date().toLocaleString()}</div>
    </div>
    <div class="score-box">
      <div class="score-num">${report.overallScore}</div>
      <div style="font-size:11px;color:#57534e;">Overall Score</div>
    </div>
  </div>
  <p>${escapeHtml(report.summary)}</p>
  <div class="grid">
    <div class="mini"><div style="font-size:20px;font-weight:700;">${report.scores.grammar}</div><div class="muted">Grammar</div></div>
    <div class="mini"><div style="font-size:20px;font-weight:700;">${report.scores.vocabulary}</div><div class="muted">Vocabulary</div></div>
    <div class="mini"><div style="font-size:20px;font-weight:700;">${report.scores.fluency}</div><div class="muted">Fluency</div></div>
  </div>
  <h2>Grammar & Phrasing Corrections</h2>
  ${correctionsHtml}
  ${upgradesHtml ? `<h2>Natural Phrase Upgrades</h2>${upgradesHtml}` : ''}
  <h2>Next Practice Steps</h2>
  <ul>${stepsHtml}</ul>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`);
  win.document.close();
}

export function CoachingReport({
  report,
  scenarioTitle,
  onSavePhrase,
  onPracticeAgain,
}: CoachingReportProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#B89F80]/60 bg-gradient-to-b from-[#FFFDF9] to-[#F7F0E3] p-5 shadow-[0_8px_24px_rgba(62,42,25,0.06)] sm:flex-row sm:items-center dark:border-cyan-400/20 dark:bg-gradient-to-b dark:from-[#151A2B] dark:to-[#111524]">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#F3EDE2] px-2.5 py-0.5 text-xs font-medium text-stone-700 dark:bg-cyan-400/15 dark:text-cyan-300">
              {report.mode === 'live' ? 'AI Coach Analysis' : 'Demo Analysis'}
            </span>
            <span className="text-xs text-stone-500 dark:text-slate-400">{scenarioTitle}</span>
          </div>
          <h2 className="mt-2 text-xl font-bold text-stone-900 dark:text-slate-100">
            Session Coaching Report
          </h2>
          <p className="mt-1 text-sm text-stone-600 dark:text-slate-300">{report.summary}</p>
        </div>

        <div className="flex shrink-0 flex-col items-center justify-center rounded-2xl border border-[#DFD6C7] bg-[#F5EFE6] px-6 py-4 dark:border-cyan-400/30 dark:bg-[#0D101B]">
          <div className="text-3xl font-extrabold text-stone-900 dark:text-cyan-300">
            {report.overallScore}
          </div>
          <div className="text-xs font-medium text-stone-500 dark:text-slate-400">Overall Score</div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <ScoreCard label="Grammar" value={report.scores.grammar} />
        <ScoreCard label="Vocabulary" value={report.scores.vocabulary} />
        <ScoreCard label="Fluency" value={report.scores.fluency} />
      </div>

      {report.corrections.length > 0 && (
        <section className="rounded-3xl border border-[#B89F80]/55 bg-gradient-to-b from-[#FFFDF9] to-[#F7F0E3] p-5 shadow-xs">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
            Grammar & Phrasing Corrections
          </h3>
          <div className="mt-3 space-y-3">
            {report.corrections.map((item, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-[#EAE2D6] bg-[#FCFBF8] p-3.5 text-sm"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-rose-600 line-through">{item.original}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-stone-400" />
                  <span className="font-medium text-emerald-700">{item.corrected}</span>
                </div>
                <p className="mt-1.5 text-xs text-stone-500">{item.explanation}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {report.upgradedPhrases.length > 0 && (
        <section className="rounded-3xl border border-[#B89F80]/55 bg-gradient-to-b from-[#FFFDF9] to-[#F7F0E3] p-5 shadow-xs">
          <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
            <Sparkles className="h-4 w-4 text-amber-600" />
            Natural Phrase Upgrades
          </h3>
          <div className="mt-3 space-y-3">
            {report.upgradedPhrases.map((item, idx) => (
              <div
                key={idx}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-[#EAE2D6] bg-[#FCFBF8] p-3.5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="text-xs text-stone-400">Instead of: "{item.basic}"</div>
                  <div className="mt-0.5 text-sm font-semibold text-stone-900">
                    Try: "{item.natural}"
                  </div>
                  <div className="mt-1 text-xs text-stone-500">{item.context}</div>
                </div>
                <button
                  type="button"
                  onClick={() => onSavePhrase(item.natural, item.context)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#DFD6C7] bg-white px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:border-stone-900 hover:text-stone-900"
                >
                  <BookmarkPlus className="h-3.5 w-3.5" />
                  Save Phrase
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="rounded-3xl border border-[#B89F80]/55 bg-gradient-to-b from-[#FFFDF9] to-[#F7F0E3] p-5 shadow-xs">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
          Next Practice Steps
        </h3>
        <ul className="mt-3 space-y-2">
          {report.nextSteps.map((step, idx) => (
            <li key={idx} className="flex items-start gap-2 text-sm text-stone-700">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{step}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={() => printReportAsPdf(report, scenarioTitle)}
          className="inline-flex items-center gap-2 rounded-xl border-2 border-[#6E4F33] bg-[#EFE5D4] px-5 py-2.5 text-sm font-semibold text-stone-900 transition hover:bg-[#E5D7C0]"
        >
          <Download className="h-4 w-4" />
          Download PDF Report
        </button>

        <button
          type="button"
          onClick={onPracticeAgain}
          className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] transition hover:bg-stone-800"
        >
          <RotateCcw className="h-4 w-4" />
          Back to Scenarios
        </button>
      </div>
    </div>
  );
}
