import { ArrowRight, Loader2, Sparkles } from 'lucide-react';
import type { ChangeLogItem } from '../types/brief.ts';
import { MAX_REQUEST_CHARS } from './UnderstandSection.tsx';

interface ReplyUpdateSectionProps {
  replyText: string;
  onChangeReplyText: (val: string) => void;
  onReplyUpdate: () => void;
  isLoading: boolean;
  whatChanged?: ChangeLogItem[];
  currentVersion: number;
  hasV2: boolean;
  activeVersion: 1 | 2;
  onSwitchVersion: (version: 1 | 2) => void;
}

function formatStatusLabel(status: string): string {
  if (status === 'clear') return 'Clear';
  if (status === 'unclear') return 'Unclear';
  return 'Missing';
}

export function ReplyUpdateSection({
  replyText,
  onChangeReplyText,
  onReplyUpdate,
  isLoading,
  whatChanged,
  currentVersion,
  hasV2,
  activeVersion,
  onSwitchVersion,
}: ReplyUpdateSectionProps) {
  return (
    <section
      id="section-reply"
      aria-labelledby="reply-update-heading"
      className="scroll-mt-24 bg-white border border-[#E4DFD4] rounded-xl p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="reply-update-heading"
            className="font-serif text-xl sm:text-2xl font-semibold text-[#0F1B2D]"
          >
            Got a reply? Update the brief
          </h2>
          <p className="text-sm text-[#4A5568] mt-1">
            Paste your client’s answers below to move Unclear or Missing points to Clear with new verified quotes.
          </p>
        </div>

        {hasV2 && (
          <div
            role="group"
            aria-label="Compare brief versions"
            className="inline-flex items-center p-0.5 bg-[#F4F0E8] border border-[#D8D1C5] rounded-lg shrink-0"
          >
            <button
              type="button"
              onClick={() => onSwitchVersion(1)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                activeVersion === 1
                  ? 'bg-white text-[#0F1B2D] shadow-xs'
                  : 'text-[#4A5568] hover:text-[#0F1B2D]'
              }`}
            >
              Version 1
            </button>
            <button
              type="button"
              onClick={() => onSwitchVersion(2)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                activeVersion === 2
                  ? 'bg-white text-[#15803D] shadow-xs'
                  : 'text-[#4A5568] hover:text-[#0F1B2D]'
              }`}
            >
              Version 2
            </button>
          </div>
        )}
      </div>

      <div>
        <label htmlFor="client-reply-input" className="sr-only">
          Paste client reply
        </label>
        <textarea
          id="client-reply-input"
          value={replyText}
          onChange={(e) => onChangeReplyText(e.target.value.slice(0, MAX_REQUEST_CHARS))}
          rows={4}
          placeholder="Paste the client's reply here (e.g., Yes to online ordering, cash on delivery only. Photos by 20 October. Budget is Rs 25,000...)"
          className="w-full rounded-lg border border-[#D8D1C5] bg-[#FBF9F5] px-4 py-3 text-sm sm:text-base leading-relaxed text-[#0F1B2D] placeholder:text-[#7A8494] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20 resize-y"
        />
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-mono text-[#4A5568] tabular-nums">
            {replyText.length.toLocaleString()} / {MAX_REQUEST_CHARS.toLocaleString()}
          </span>
          <button
            type="button"
            onClick={onReplyUpdate}
            disabled={isLoading || !replyText.trim()}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#0F1B2D] rounded-lg hover:bg-[#1E293B] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Updating to Version 2...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>Update the brief (Version {currentVersion >= 2 ? currentVersion : 2})</span>
              </>
            )}
          </button>
        </div>
      </div>

      {whatChanged && whatChanged.length > 0 && (
        <div className="pt-4 border-t border-[#E4DFD4]">
          <h3 className="font-serif text-base font-semibold text-[#0F1B2D] mb-2.5">
            What changed in Version {currentVersion}
          </h3>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {whatChanged.map((change, idx) => (
              <li
                key={idx}
                className="text-xs sm:text-sm text-[#0F1B2D] flex flex-wrap items-center gap-1.5 bg-[#FBF9F5] border border-[#E4DFD4] rounded-lg px-3.5 py-2.5"
              >
                <span className="font-semibold">{change.field}:</span>
                <span className="text-[#4A5568]">{formatStatusLabel(change.from)}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
                <span className="text-[#15803D] font-semibold">
                  {formatStatusLabel(change.to)}
                </span>
                {change.summary && (
                  <span className="text-[#4A5568]">— {change.summary}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
