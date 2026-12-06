import { AlertCircle, ArrowRight, Edit3, Eraser, FileText, Loader2, Sparkles } from 'lucide-react';
import { useMemo } from 'react';
import type { AnalysisResult, ReviewItem, TextSegment } from '../types/brief.ts';
import { buildHighlightedSegments } from '../utils/quoteVerifier.ts';

export const MAX_REQUEST_CHARS = 3000;

interface RequestInputPanelProps {
  requestText: string;
  onChangeRequestText: (val: string) => void;
  replyText: string;
  onChangeReplyText: (val: string) => void;
  result: AnalysisResult | null;
  isLoading: boolean;
  isEditingOriginal: boolean;
  onToggleEditOriginal: (editing: boolean) => void;
  onReview: () => void;
  onReplyUpdate: () => void;
  onClear: () => void;
  errorMessage: string | null;
  onStartDemo: () => void;
  activeItemId: string | null;
  onHoverItem: (itemId: string | null) => void;
  onSelectQuote: (itemId: string) => void;
  isDemoActive: boolean;
  showHighlightsInDemo: boolean;
}

function HighlightedTextBlock({
  segments,
  activeItemId,
  onHoverItem,
  onSelectQuote,
  emptyFallback,
}: {
  segments: TextSegment[];
  activeItemId: string | null;
  onHoverItem: (id: string | null) => void;
  onSelectQuote: (id: string) => void;
  emptyFallback: string;
}) {
  if (segments.length === 0) {
    return <p className="text-sm text-[#4A5568]">{emptyFallback}</p>;
  }

  return (
    <div className="text-[15px] leading-relaxed text-[#0F1B2D] whitespace-pre-wrap break-words">
      {segments.map((seg, idx) => {
        if (seg.spans.length === 0) {
          return <span key={idx}>{seg.text}</span>;
        }

        const activeSpan = seg.spans.find((s) => s.itemId === activeItemId);
        const primarySpan = activeSpan ?? seg.spans[0];
        const isHighlightedActive = Boolean(activeSpan);

        const baseClass =
          primarySpan.status === 'confirmed'
            ? isHighlightedActive
              ? 'quote-mark-confirmed quote-mark-confirmed-active'
              : 'quote-mark-confirmed'
            : isHighlightedActive
              ? 'quote-mark-unclear quote-mark-unclear-active'
              : 'quote-mark-unclear';

        return (
          <mark
            key={idx}
            tabIndex={0}
            role="button"
            aria-label={`${primarySpan.status === 'confirmed' ? 'Confirmed' : 'Unclear'}: ${primarySpan.field}`}
            title={`${primarySpan.status === 'confirmed' ? 'Confirmed' : 'Unclear'} · ${primarySpan.field}`}
            onMouseEnter={() => onHoverItem(primarySpan.itemId)}
            onMouseLeave={() => onHoverItem(null)}
            onFocus={() => onHoverItem(primarySpan.itemId)}
            onBlur={() => onHoverItem(null)}
            onClick={() => onSelectQuote(primarySpan.itemId)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectQuote(primarySpan.itemId);
              }
            }}
            className={`${baseClass} cursor-pointer text-[#0F1B2D] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]`}
          >
            {seg.text}
          </mark>
        );
      })}
    </div>
  );
}

export function RequestInputPanel({
  requestText,
  onChangeRequestText,
  replyText,
  onChangeReplyText,
  result,
  isLoading,
  isEditingOriginal,
  onToggleEditOriginal,
  onReview,
  onReplyUpdate,
  onClear,
  errorMessage,
  onStartDemo,
  activeItemId,
  onHoverItem,
  onSelectQuote,
  isDemoActive,
  showHighlightsInDemo,
}: RequestInputPanelProps) {
  const charCount = requestText.length;
  const isOverLimit = charCount > MAX_REQUEST_CHARS;
  const replyCharCount = replyText.length;

  const showAnnotatedOriginal = Boolean(
    result && !isEditingOriginal && (!isDemoActive || showHighlightsInDemo),
  );

  const itemsForHighlight: ReviewItem[] = result?.items ?? [];

  const originalSegments = useMemo(
    () =>
      showAnnotatedOriginal
        ? buildHighlightedSegments(requestText, itemsForHighlight, 'original')
        : [],
    [showAnnotatedOriginal, requestText, itemsForHighlight],
  );

  const replySegments = useMemo(
    () =>
      result && replyText.trim() && result.version >= 2
        ? buildHighlightedSegments(replyText, itemsForHighlight, 'reply')
        : [],
    [result, replyText, itemsForHighlight],
  );

  return (
    <div className="space-y-4">
      <section className="bg-white border border-[#E4DFD4] rounded-xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="font-serif text-lg font-semibold text-[#0F1B2D]">
              Client request
            </h2>
            <p className="text-xs text-[#4A5568] mt-0.5">
              {showAnnotatedOriginal
                ? 'Verified quotes are highlighted below. Click any phrase to jump to its review card.'
                : 'Paste an email, chat message, or voice-note transcript from your client.'}
            </p>
          </div>

          {showAnnotatedOriginal && !isDemoActive && (
            <button
              type="button"
              onClick={() => onToggleEditOriginal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium text-[#0F1B2D] bg-[#F4F0E8] border border-[#D8D1C5] rounded-lg hover:bg-[#EAE3D5] transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Edit text</span>
            </button>
          )}
        </div>

        {showAnnotatedOriginal ? (
          <div className="space-y-3">
            <div className="bg-[#FBF9F5] border border-[#E4DFD4] rounded-lg p-4">
              <HighlightedTextBlock
                segments={originalSegments}
                activeItemId={activeItemId}
                onHoverItem={onHoverItem}
                onSelectQuote={onSelectQuote}
                emptyFallback={requestText}
              />
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[#4A5568]">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-3.5 h-2.5 rounded-sm quote-mark-confirmed" aria-hidden="true" />
                <span>Confirmed quote</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-3.5 h-2.5 rounded-sm quote-mark-unclear" aria-hidden="true" />
                <span>Unclear or vague phrasing</span>
              </span>
            </div>
          </div>
        ) : (
          <div>
            <label htmlFor="client-request-input" className="sr-only">
              Paste client project request
            </label>
            <textarea
              id="client-request-input"
              value={requestText}
              onChange={(e) => {
                const next = e.target.value;
                if (next.length <= MAX_REQUEST_CHARS) {
                  onChangeRequestText(next);
                } else {
                  onChangeRequestText(next.slice(0, MAX_REQUEST_CHARS));
                }
              }}
              readOnly={isDemoActive}
              rows={8}
              placeholder="Example: Hi, I need a modern website for my bakery, quickly. It should have a menu page and a contact page, and maybe online ordering..."
              className="w-full rounded-lg border border-[#D8D1C5] bg-[#FBF9F5] px-3.5 py-3 text-[15px] leading-relaxed text-[#0F1B2D] placeholder:text-[#7A8494] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20 resize-y"
            />
            <div className="mt-2 flex items-center justify-between gap-2 text-xs">
              <span className={isOverLimit ? 'text-[#B91C1C] font-medium' : 'text-[#4A5568]'}>
                Any project type works: web, design, events, video, or translation.
              </span>
              <span
                className={`font-mono tabular-nums shrink-0 ${
                  charCount >= MAX_REQUEST_CHARS ? 'text-[#B45309] font-semibold' : 'text-[#4A5568]'
                }`}
              >
                {charCount.toLocaleString()} / {MAX_REQUEST_CHARS.toLocaleString()}
              </span>
            </div>
          </div>
        )}

        <p className="mt-3 text-xs text-[#4A5568] bg-[#F4F0E8]/70 border border-[#E4DFD4] rounded-lg px-3 py-2">
          Your text is sent to an AI model to create this review. Do not paste confidential details. Nothing is stored.
        </p>

        {errorMessage && (
          <div
            role="alert"
            className="mt-3 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-3 text-sm text-[#991B1B]"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
              <div className="flex-1">
                <p>{errorMessage}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onReview}
                    disabled={isLoading || !requestText.trim()}
                    className="px-3 py-1.5 text-xs font-semibold bg-white border border-[#FCA5A5] text-[#991B1B] rounded-md hover:bg-[#FEE2E2] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                  >
                    Retry review
                  </button>
                  <button
                    type="button"
                    onClick={onStartDemo}
                    className="px-3 py-1.5 text-xs font-semibold bg-[#0F1B2D] text-white rounded-md hover:bg-[#1E293B] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                  >
                    Try offline Demo
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {!isDemoActive && (
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onReview}
              disabled={isLoading || !requestText.trim() || isOverLimit}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F1B2D]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Reviewing request...</span>
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4" aria-hidden="true" />
                  <span>Review request</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClear}
              disabled={isLoading || (!requestText && !result && !replyText)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] text-sm font-medium text-[#0F1B2D] bg-white border border-[#D8D1C5] rounded-lg hover:bg-[#F4F0E8] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              <Eraser className="w-4 h-4 text-[#4A5568]" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>
        )}
      </section>

      {result && !isDemoActive && (
        <section className="bg-white border border-[#E4DFD4] rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h3 className="font-serif text-base font-semibold text-[#0F1B2D]">
              Reply update mode (Version {result.version >= 2 ? result.version : 2})
            </h3>
            {result.version >= 2 && (
              <span className="text-xs font-mono font-medium text-[#15803D]">
                Updated to v{result.version}
              </span>
            )}
          </div>
          <p className="text-xs text-[#4A5568] mb-3">
            Once your client replies to your questions, paste their answer here to flip unresolved items to Confirmed.
          </p>

          {result.version >= 2 && replySegments.length > 0 && (
            <div className="mb-3 bg-[#FBF9F5] border border-[#E4DFD4] rounded-lg p-3.5">
              <div className="text-xs font-medium text-[#4A5568] mb-1.5">
                Client follow-up reply (quotes highlighted)
              </div>
              <HighlightedTextBlock
                segments={replySegments}
                activeItemId={activeItemId}
                onHoverItem={onHoverItem}
                onSelectQuote={onSelectQuote}
                emptyFallback={replyText}
              />
            </div>
          )}

          <label htmlFor="client-reply-input" className="sr-only">
            Paste client reply
          </label>
          <textarea
            id="client-reply-input"
            value={replyText}
            onChange={(e) => {
              const next = e.target.value;
              onChangeReplyText(next.slice(0, MAX_REQUEST_CHARS));
            }}
            rows={4}
            placeholder="Paste the client's reply here (e.g., Yes to online ordering, budget is $1,500, photos by Friday...)"
            className="w-full rounded-lg border border-[#D8D1C5] bg-[#FBF9F5] px-3.5 py-2.5 text-sm leading-relaxed text-[#0F1B2D] placeholder:text-[#7A8494] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20 resize-y"
          />

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono text-[#4A5568] tabular-nums">
              {replyCharCount.toLocaleString()} / {MAX_REQUEST_CHARS.toLocaleString()}
            </span>
            <button
              type="button"
              onClick={onReplyUpdate}
              disabled={isLoading || !replyText.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-sm font-semibold text-white bg-[#0F1B2D] rounded-lg hover:bg-[#1E293B] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Updating brief...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>Update brief with reply</span>
                </>
              )}
            </button>
          </div>

          {result.whatChanged && result.whatChanged.length > 0 && (
            <div className="mt-4 pt-3.5 border-t border-[#E4DFD4]">
              <h4 className="text-xs font-semibold text-[#0F1B2D] mb-2">
                What changed in Version {result.version}
              </h4>
              <ul className="space-y-1.5">
                {result.whatChanged.map((change, idx) => (
                  <li
                    key={idx}
                    className="text-xs text-[#0F1B2D] flex flex-wrap items-center gap-1.5 bg-[#FBF9F5] border border-[#E4DFD4] rounded-md px-2.5 py-1.5"
                  >
                    <span className="font-semibold">{change.field}:</span>
                    <span className="text-[#4A5568] capitalize">{change.from}</span>
                    <ArrowRight className="w-3 h-3 text-[#1D4ED8]" aria-hidden="true" />
                    <span className="text-[#15803D] font-semibold capitalize">
                      {change.to}
                    </span>
                    <span className="text-[#4A5568]">— {change.summary}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
