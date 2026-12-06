import { Check, CheckSquare, Copy, Flag, MessageSquareText, Square } from 'lucide-react';
import type { QuestionItem } from '../types/brief.ts';

interface QuestionsSectionProps {
  questions: QuestionItem[];
  hasResult: boolean;
  onToggleInclude: (id: string) => void;
  onChangeQuestion: (id: string, value: string) => void;
  onCopyAllQuestions: () => void;
  onCopyClientMessage: () => void;
  copiedQuestions: boolean;
  copiedMessage: boolean;
  animateCopyMessage?: boolean;
  highlightSection?: boolean;
}

const PRIORITY_GROUPS: {
  priority: 1 | 2 | 3;
  title: string;
  subtitle: string;
  badgeClass: string;
}[] = [
  {
    priority: 1,
    title: 'Ask first',
    subtitle: 'Blockers needed before you can scope or price accurately',
    badgeClass: 'text-[#991B1B] bg-[#FEE2E2]/70 border-[#FECACA]',
  },
  {
    priority: 2,
    title: 'Ask next',
    subtitle: 'Important details that prevent rework later',
    badgeClass: 'text-[#B45309] bg-[#FEF3C7]/80 border-[#FDE68A]',
  },
  {
    priority: 3,
    title: 'Nice to know',
    subtitle: 'Helpful clarifications to smooth delivery',
    badgeClass: 'text-[#1D4ED8] bg-[#DBEAFE]/70 border-[#BFDBFE]',
  },
];

export function QuestionsSection({
  questions,
  hasResult,
  onToggleInclude,
  onChangeQuestion,
  onCopyAllQuestions,
  onCopyClientMessage,
  copiedQuestions,
  copiedMessage,
  animateCopyMessage = false,
  highlightSection = false,
}: QuestionsSectionProps) {
  const selectedCount = questions.filter((q) => q.included).length;

  return (
    <section
      id="section-questions"
      aria-labelledby="questions-heading"
      className={`scroll-mt-24 bg-white border rounded-xl p-5 sm:p-6 transition-all ${
        highlightSection ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/15' : 'border-[#E4DFD4]'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E4DFD4]">
        <div>
          <h2
            id="questions-heading"
            className="font-serif text-xl sm:text-2xl font-semibold text-[#0F1B2D]"
          >
            3. Questions for the client
          </h2>
          <p className="text-sm text-[#4A5568] mt-1">
            Uncheck any question you want to skip, edit wording if needed, then copy to send.
          </p>
        </div>

        {hasResult && questions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onCopyAllQuestions}
              disabled={selectedCount === 0}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap disabled:opacity-45 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                copiedQuestions
                  ? 'bg-[#15803D] text-white border-[#15803D]'
                  : 'bg-[#F4F0E8] text-[#0F1B2D] border-[#D8D1C5] hover:bg-[#EAE3D5]'
              }`}
            >
              {copiedQuestions ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>Copy all questions</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onCopyClientMessage}
              disabled={selectedCount === 0}
              className={`inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-sm font-semibold rounded-lg transition-all whitespace-nowrap disabled:opacity-45 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F1B2D] ${
                copiedMessage
                  ? 'bg-[#15803D] text-white scale-[1.02]'
                  : animateCopyMessage
                    ? 'bg-[#1D4ED8] text-white ring-4 ring-[#1D4ED8]/25 scale-[1.03]'
                    : 'bg-[#1D4ED8] text-white hover:bg-[#1E40AF]'
              }`}
            >
              {copiedMessage ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <MessageSquareText className="w-4 h-4" aria-hidden="true" />
                  <span>Copy as a message to the client</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {!hasResult ? (
        <div className="py-10 text-center text-sm text-[#4A5568]">
          Prioritised follow-up questions will appear here once you review a request.
        </div>
      ) : questions.length === 0 ? (
        <div className="py-8 text-center text-sm text-[#15803D]">
          No open questions — every key field is already clear.
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {PRIORITY_GROUPS.map(({ priority, title, subtitle, badgeClass }) => {
            const groupQuestions = questions.filter((q) => q.priority === priority);
            if (groupQuestions.length === 0) return null;

            return (
              <div key={priority} className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h3 className="font-serif text-base sm:text-lg font-semibold text-[#0F1B2D] flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold rounded border ${badgeClass}`}
                      >
                        <Flag className="w-3 h-3" aria-hidden="true" />
                        <span>{title}</span>
                      </span>
                    </h3>
                    <p className="text-xs text-[#4A5568] mt-1">{subtitle}</p>
                  </div>
                  <span className="font-mono text-xs text-[#4A5568] tabular-nums">
                    {groupQuestions.filter((q) => q.included).length} / {groupQuestions.length} selected
                  </span>
                </div>

                <ul className="space-y-2.5">
                  {groupQuestions.map((q) => (
                    <li
                      key={q.id}
                      className={`rounded-xl border p-3.5 transition-colors ${
                        q.included
                          ? 'border-[#E4DFD4] bg-[#FBF9F5]'
                          : 'border-[#E4DFD4] bg-[#F4F0E8]/40 opacity-65'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={q.included}
                          aria-label={`Include question about ${q.resolvesField}`}
                          onClick={() => onToggleInclude(q.id)}
                          className="mt-1 text-[#1D4ED8] hover:text-[#1E40AF] shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
                        >
                          {q.included ? (
                            <CheckSquare className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Square className="w-4 h-4 text-[#4A5568]" aria-hidden="true" />
                          )}
                        </button>

                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-block text-xs font-medium text-[#0F1B2D] bg-white border border-[#E4DFD4] rounded px-2 py-0.5">
                              Gap: {q.resolvesField}
                            </span>
                            {q.isProjectTypeSpecific && (
                              <span className="text-[11px] font-medium text-[#1D4ED8]">
                                Project-specific question
                              </span>
                            )}
                          </div>

                          <label htmlFor={`q-text-${q.id}`} className="sr-only">
                            Edit question for {q.resolvesField}
                          </label>
                          <textarea
                            id={`q-text-${q.id}`}
                            rows={2}
                            value={q.question}
                            onChange={(e) => onChangeQuestion(q.id, e.target.value)}
                            className="w-full rounded-lg border border-[#D8D1C5] bg-white px-3 py-2 text-sm text-[#0F1B2D] leading-relaxed focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20 resize-y"
                          />
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
