import { Check, Copy, Flag } from 'lucide-react';
import type { QuestionItem } from '../types/brief.ts';

interface QuestionsTabProps {
  questions: QuestionItem[];
  onChangeQuestion: (id: string, value: string) => void;
  onCopyAllQuestions: () => void;
  onCopyBrief: () => void;
  copiedQuestions: boolean;
  copiedBrief: boolean;
  animateCopyQuestions?: boolean;
}

const PRIORITY_STYLES: Record<
  1 | 2 | 3,
  { label: string; className: string }
> = {
  1: {
    label: 'Priority 1 · Blocker',
    className: 'text-[#991B1B] bg-[#FEE2E2]/70 border-[#FECACA]',
  },
  2: {
    label: 'Priority 2 · Important',
    className: 'text-[#B45309] bg-[#FEF3C7]/80 border-[#FDE68A]',
  },
  3: {
    label: 'Priority 3 · Polish',
    className: 'text-[#1D4ED8] bg-[#DBEAFE]/70 border-[#BFDBFE]',
  },
};

export function QuestionsTab({
  questions,
  onChangeQuestion,
  onCopyAllQuestions,
  onCopyBrief,
  copiedQuestions,
  copiedBrief,
  animateCopyQuestions = false,
}: QuestionsTabProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-serif text-base font-semibold text-[#0F1B2D]">
            Prioritised client questions
          </h3>
          <p className="text-xs text-[#4A5568]">
            Edit any question before copying to send back to your client.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onCopyAllQuestions}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F1B2D] ${
              copiedQuestions
                ? 'bg-[#15803D] text-white scale-[1.02]'
                : animateCopyQuestions
                  ? 'bg-[#1D4ED8] text-white ring-4 ring-[#1D4ED8]/25 scale-[1.03]'
                  : 'bg-[#1D4ED8] text-white hover:bg-[#1E40AF]'
            }`}
          >
            {copiedQuestions ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy all questions</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onCopyBrief}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
              copiedBrief
                ? 'bg-[#15803D] text-white border-[#15803D]'
                : 'bg-white text-[#0F1B2D] border-[#D8D1C5] hover:bg-[#F4F0E8]'
            }`}
          >
            {copiedBrief ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy brief</span>
              </>
            )}
          </button>
        </div>
      </div>

      {questions.length === 0 ? (
        <div className="rounded-lg border border-[#E4DFD4] bg-[#FBF9F5] p-6 text-center text-sm text-[#4A5568]">
          No open questions—every key field appears confirmed.
        </div>
      ) : (
        <ol className="space-y-3">
          {questions.map((q, index) => {
            const pStyle = PRIORITY_STYLES[q.priority];

            return (
              <li
                key={q.id}
                className="rounded-xl border border-[#E4DFD4] bg-white p-3.5 sm:p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#4A5568] tabular-nums">
                      {String(index + 1).padStart(2, '0')}.
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold rounded border ${pStyle.className}`}
                    >
                      <Flag className="w-3 h-3" aria-hidden="true" />
                      <span>{pStyle.label}</span>
                    </span>
                    {q.isProjectTypeSpecific && (
                      <span className="text-[11px] font-medium text-[#1D4ED8]">
                        Project-specific
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-[#4A5568]">
                    Resolves: <strong className="font-medium text-[#0F1B2D]">{q.resolvesField}</strong>
                  </span>
                </div>

                <div>
                  <label htmlFor={`question-input-${q.id}`} className="sr-only">
                    Question {index + 1}
                  </label>
                  <textarea
                    id={`question-input-${q.id}`}
                    rows={2}
                    value={q.question}
                    onChange={(e) => onChangeQuestion(q.id, e.target.value)}
                    className="w-full rounded-lg border border-[#D8D1C5] bg-[#FBF9F5] px-3 py-2 text-sm text-[#0F1B2D] leading-relaxed focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20 resize-y"
                  />
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
