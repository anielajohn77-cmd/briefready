import {
  AlertCircle,
  AlertTriangle,
  Check,
  ChevronDown,
  Edit3,
  Eraser,
  FileText,
  HelpCircle,
  Loader2,
  Minus,
  ShieldAlert,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  AnalysisResult,
  ReviewItem,
  SamplePreset,
  TextSegment,
} from '../types/brief.ts';
import { buildHighlightedSegments } from '../utils/quoteVerifier.ts';

export const MAX_REQUEST_CHARS = 3000;

interface UnderstandSectionProps {
  requestText: string;
  onChangeRequestText: (val: string) => void;
  replyText: string;
  result: AnalysisResult | null;
  samples: SamplePreset[];
  onSelectSample: (sample: SamplePreset) => void;
  isLoading: boolean;
  isEditingOriginal: boolean;
  onToggleEditOriginal: (editing: boolean) => void;
  onReview: () => void;
  onClear: () => void;
  errorMessage: string | null;
  onStartDemo: () => void;
  activeItemId: string | null;
  onHoverItem: (id: string | null) => void;
  onSelectQuote: (id: string) => void;
  isDemoActive: boolean;
  showHighlightsInDemo: boolean;
  showListsInDemo: boolean;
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
    return <p className="text-base text-[#4A5568]">{emptyFallback}</p>;
  }

  return (
    <div className="text-base leading-relaxed text-[#0F1B2D] whitespace-pre-wrap break-words">
      {segments.map((seg, idx) => {
        if (seg.spans.length === 0) {
          return <span key={idx}>{seg.text}</span>;
        }

        const activeSpan = seg.spans.find((s) => s.itemId === activeItemId);
        const primarySpan = activeSpan ?? seg.spans[0];
        const isHighlightedActive = Boolean(activeSpan);

        const baseClass =
          primarySpan.status === 'clear'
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
            aria-label={`${primarySpan.status === 'clear' ? 'Clear' : 'Unclear'}: ${primarySpan.point}`}
            title={`${primarySpan.status === 'clear' ? 'Clear' : 'Unclear'} · ${primarySpan.point}`}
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

export function UnderstandSection({
  requestText,
  onChangeRequestText,
  replyText,
  result,
  samples,
  onSelectSample,
  isLoading,
  isEditingOriginal,
  onToggleEditOriginal,
  onReview,
  onClear,
  errorMessage,
  onStartDemo,
  activeItemId,
  onHoverItem,
  onSelectQuote,
  isDemoActive,
  showHighlightsInDemo,
  showListsInDemo,
}: UnderstandSectionProps) {
  const [sampleOpen, setSampleOpen] = useState(false);
  const sampleRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (sampleRef.current && !sampleRef.current.contains(e.target as Node)) {
        setSampleOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') setSampleOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  useEffect(() => {
    if (activeItemId && cardRefs.current[activeItemId]) {
      cardRefs.current[activeItemId]?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }, [activeItemId]);

  const charCount = requestText.length;
  const isOverLimit = charCount > MAX_REQUEST_CHARS;

  const showAnnotatedOriginal = Boolean(
    result && !isEditingOriginal && (!isDemoActive || showHighlightsInDemo),
  );

  const items: ReviewItem[] = result?.items ?? [];

  const originalSegments = useMemo(
    () =>
      showAnnotatedOriginal
        ? buildHighlightedSegments(requestText, items, 'original')
        : [],
    [showAnnotatedOriginal, requestText, items],
  );

  const replySegments = useMemo(
    () =>
      result && replyText.trim() && result.version >= 2
        ? buildHighlightedSegments(replyText, items, 'reply')
        : [],
    [result, replyText, items],
  );

  const clearItems = items.filter((i) => i.status === 'clear');
  const unclearItems = items.filter((i) => i.status === 'unclear');
  const missingItems = items.filter((i) => i.status === 'missing');

  const showColumns = Boolean(result && (!isDemoActive || showListsInDemo));

  return (
    <section
      id="section-understand"
      aria-labelledby="understand-heading"
      className="scroll-mt-24 space-y-6"
    >
      {/* Request Box Card */}
      <div className="bg-white border border-[#E4DFD4] rounded-xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h2
              id="understand-heading"
              className="font-serif text-xl sm:text-2xl font-semibold text-[#0F1B2D]"
            >
              1. Understand the request
            </h2>
            <p className="text-sm text-[#4A5568] mt-1">
              {showAnnotatedOriginal
                ? 'Whole phrases used as evidence are highlighted below. Click any highlight to jump to its point.'
                : 'Paste your client’s email, chat message, or notes below.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!isDemoActive && (
              <div className="relative" ref={sampleRef}>
                <button
                  type="button"
                  onClick={() => setSampleOpen((prev) => !prev)}
                  aria-expanded={sampleOpen}
                  aria-haspopup="menu"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-sm font-medium text-[#0F1B2D] bg-[#F4F0E8] border border-[#D8D1C5] rounded-lg hover:bg-[#EAE3D5] transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  <span>Try a sample</span>
                  <ChevronDown className="w-4 h-4 text-[#4A5568]" aria-hidden="true" />
                </button>

                {sampleOpen && (
                  <div
                    role="menu"
                    aria-label="Sample client requests"
                    className="absolute right-0 mt-2 w-72 bg-white border border-[#E4DFD4] rounded-lg shadow-lg py-1.5 z-40"
                  >
                    {samples.map((sample) => (
                      <button
                        key={sample.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          onSelectSample(sample);
                          setSampleOpen(false);
                        }}
                        className="w-full text-left px-3.5 py-2.5 hover:bg-[#F4F0E8] transition-colors focus:outline-none focus-visible:bg-[#F4F0E8]"
                      >
                        <div className="text-sm font-semibold text-[#0F1B2D]">
                          {sample.label}
                        </div>
                        <div className="text-xs text-[#4A5568] mt-0.5 line-clamp-2">
                          {sample.text}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {showAnnotatedOriginal && !isDemoActive && (
              <button
                type="button"
                onClick={() => onToggleEditOriginal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-sm font-medium text-[#0F1B2D] bg-white border border-[#D8D1C5] rounded-lg hover:bg-[#F4F0E8] transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
              >
                <Edit3 className="w-4 h-4" aria-hidden="true" />
                <span>Edit request</span>
              </button>
            )}
          </div>
        </div>

        {showAnnotatedOriginal ? (
          <div className="space-y-3">
            <div className="bg-[#FBF9F5] border border-[#E4DFD4] rounded-lg p-4 sm:p-5">
              <HighlightedTextBlock
                segments={originalSegments}
                activeItemId={activeItemId}
                onHoverItem={onHoverItem}
                onSelectQuote={onSelectQuote}
                emptyFallback={requestText}
              />
            </div>

            {result && result.version >= 2 && replySegments.length > 0 && (
              <div className="bg-[#FBF9F5] border border-[#E4DFD4] rounded-lg p-4 sm:p-5">
                <div className="text-xs font-semibold text-[#4A5568] mb-1.5">
                  Client follow-up reply (Version 2 evidence)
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

            <div className="flex flex-wrap items-center gap-5 text-xs text-[#4A5568]">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-4 h-2.5 rounded-sm quote-mark-confirmed" aria-hidden="true" />
                <span>Clear quote</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-4 h-2.5 rounded-sm quote-mark-unclear" aria-hidden="true" />
                <span>Unclear quote</span>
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
                onChangeRequestText(next.slice(0, MAX_REQUEST_CHARS));
              }}
              readOnly={isDemoActive}
              rows={5}
              placeholder="Paste a request above to begin — for example: Hi, I need a modern website for my bakery, quickly. It should have a menu page and a contact page..."
              className="w-full rounded-lg border border-[#D8D1C5] bg-[#FBF9F5] px-4 py-3.5 text-base leading-relaxed text-[#0F1B2D] placeholder:text-[#7A8494] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20 resize-y"
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#4A5568]">
                Works for any project type: websites, logos, events, video, or translation.
              </span>
              <span
                className={`font-mono tabular-nums ${
                  charCount >= MAX_REQUEST_CHARS ? 'text-[#B45309] font-semibold' : 'text-[#4A5568]'
                }`}
              >
                {charCount.toLocaleString()} / {MAX_REQUEST_CHARS.toLocaleString()}
              </span>
            </div>
          </div>
        )}

        <p className="mt-3 text-xs text-[#4A5568] bg-[#F4F0E8]/70 border border-[#E4DFD4] rounded-lg px-3.5 py-2.5">
          Your text is sent to an AI model to create this review. Do not paste confidential details. Nothing is stored.
        </p>

        {errorMessage && (
          <div
            role="alert"
            className="mt-3 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
              <div className="flex-1">
                <p>{errorMessage}</p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onReview}
                    disabled={isLoading || !requestText.trim()}
                    className="px-3.5 py-1.5 text-xs font-semibold bg-white border border-[#FCA5A5] text-[#991B1B] rounded-md hover:bg-[#FEE2E2] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                  >
                    Retry review
                  </button>
                  <button
                    type="button"
                    onClick={onStartDemo}
                    className="px-3.5 py-1.5 text-xs font-semibold bg-[#0F1B2D] text-white rounded-md hover:bg-[#1E293B] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                  >
                    Try offline Demo
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {!isDemoActive && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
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
      </div>

      {/* Three Clearly Separated Lists (Clear / Unclear / Missing) */}
      {!showColumns ? (
        <div className="bg-white border border-dashed border-[#D8D1C5] rounded-xl p-8 text-center">
          <p className="text-base font-medium text-[#0F1B2D]">
            Paste a request above to begin
          </p>
          <p className="text-sm text-[#4A5568] mt-1">
            Click <strong>Review request</strong>, pick a sample from <strong>Try a sample</strong>, or watch the offline <strong>Demo</strong>.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {result?.languageNote && (
            <div className="rounded-lg border border-[#D8D1C5] bg-[#F4F0E8] px-4 py-3 text-sm text-[#0F1B2D]">
              {result.languageNote}
            </div>
          )}

          {/* Summary line + How to read this hint */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
            <div className="text-base font-semibold text-[#0F1B2D] tabular-nums">
              {clearItems.length} clear, {unclearItems.length} unclear, {missingItems.length} missing
            </div>
            <div className="text-xs sm:text-sm text-[#4A5568]">
              How to read this: Clear = said clearly. Unclear = needs details. Missing = not said.
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
            {/* Column 1: Clear */}
            <div className="bg-white border border-[#E4DFD4] rounded-xl p-4 sm:p-5 space-y-3.5">
              <div className="pb-3 border-b border-[#E4DFD4]">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-[#15803D]">
                    <Check className="w-5 h-5" aria-hidden="true" />
                    <h3 className="font-serif text-lg font-semibold text-[#0F1B2D]">
                      Clear
                    </h3>
                  </div>
                  <span className="font-mono text-sm font-semibold text-[#15803D] tabular-nums">
                    {clearItems.length}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#4A5568] mt-1">
                  The client said this clearly.
                </p>
              </div>

              {clearItems.length === 0 ? (
                <p className="text-sm text-[#4A5568] py-2">
                  No clear details were confirmed yet.
                </p>
              ) : (
                <ul className="space-y-3">
                  {clearItems.map((item) => {
                    const isActive = activeItemId === item.id;
                    return (
                      <li key={item.id}>
                        <div
                          ref={(el) => {
                            cardRefs.current[item.id] = el;
                          }}
                          tabIndex={0}
                          onMouseEnter={() => onHoverItem(item.id)}
                          onMouseLeave={() => onHoverItem(null)}
                          onFocus={() => onHoverItem(item.id)}
                          onBlur={() => onHoverItem(null)}
                          onClick={() => onSelectQuote(item.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onSelectQuote(item.id);
                            }
                          }}
                          className={`rounded-lg border p-3.5 cursor-pointer transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                            isActive
                              ? 'border-[#15803D] bg-[#DCFCE7]/30 ring-2 ring-[#15803D]/20'
                              : 'border-[#E4DFD4] bg-[#FBF9F5] hover:border-[#15803D]/60'
                          }`}
                        >
                          <div className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] mb-1">
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Clear</span>
                          </div>
                          <p className="text-[15px] font-medium text-[#0F1B2D] leading-snug">
                            {item.point}
                          </p>
                          {item.quote && (
                            <p className="mt-2 text-xs text-[#4A5568] font-serif italic">
                              “{item.quote}”
                            </p>
                          )}
                          {item.secondaryQuote && (
                            <p className="mt-1 text-xs text-[#4A5568] font-serif italic">
                              “{item.secondaryQuote}”
                            </p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Column 2: Unclear */}
            <div className="bg-white border border-[#E4DFD4] rounded-xl p-4 sm:p-5 space-y-3.5">
              <div className="pb-3 border-b border-[#E4DFD4]">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-[#B45309]">
                    <HelpCircle className="w-5 h-5" aria-hidden="true" />
                    <h3 className="font-serif text-lg font-semibold text-[#0F1B2D]">
                      Unclear
                    </h3>
                  </div>
                  <span className="font-mono text-sm font-semibold text-[#B45309] tabular-nums">
                    {unclearItems.length}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#4A5568] mt-1">
                  The client mentioned this, but it needs details.
                </p>
              </div>

              {unclearItems.length === 0 ? (
                <p className="text-sm text-[#15803D] py-2">
                  No vague or unclear points found.
                </p>
              ) : (
                <ul className="space-y-3">
                  {unclearItems.map((item) => {
                    const isActive = activeItemId === item.id;
                    return (
                      <li key={item.id}>
                        <div
                          ref={(el) => {
                            cardRefs.current[item.id] = el;
                          }}
                          tabIndex={0}
                          onMouseEnter={() => onHoverItem(item.id)}
                          onMouseLeave={() => onHoverItem(null)}
                          onFocus={() => onHoverItem(item.id)}
                          onBlur={() => onHoverItem(null)}
                          onClick={() => onSelectQuote(item.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onSelectQuote(item.id);
                            }
                          }}
                          className={`rounded-lg border p-3.5 cursor-pointer transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                            isActive
                              ? 'border-[#B45309] bg-[#FEF3C7]/45 ring-2 ring-[#D97706]/25'
                              : 'border-[#E4DFD4] bg-[#FBF9F5] hover:border-[#B45309]/60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309]">
                              <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Unclear</span>
                            </span>
                            {item.isContradiction && (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309]">
                                <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Contradiction</span>
                              </span>
                            )}
                          </div>
                          <p className="text-[15px] font-medium text-[#0F1B2D] leading-snug">
                            {item.point}
                          </p>
                          {item.quote && (
                            <p className="mt-2 text-xs text-[#4A5568] font-serif italic">
                              “{item.quote}”
                            </p>
                          )}
                          {item.secondaryQuote && (
                            <p className="mt-1 text-xs text-[#4A5568] font-serif italic">
                              “{item.secondaryQuote}”
                            </p>
                          )}
                          <p className="mt-2 text-xs text-[#4A5568] leading-relaxed">
                            {item.why}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Column 3: Missing */}
            <div className="bg-white border border-[#E4DFD4] rounded-xl p-4 sm:p-5 space-y-3.5">
              <div className="pb-3 border-b border-[#E4DFD4]">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-[#475569]">
                    <Minus className="w-5 h-5" aria-hidden="true" />
                    <h3 className="font-serif text-lg font-semibold text-[#0F1B2D]">
                      Missing
                    </h3>
                  </div>
                  <span className="font-mono text-sm font-semibold text-[#475569] tabular-nums">
                    {missingItems.length}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#4A5568] mt-1">
                  The client did not say this.
                </p>
              </div>

              {missingItems.length === 0 ? (
                <p className="text-sm text-[#15803D] py-2">
                  No major missing items remain.
                </p>
              ) : (
                <ul className="space-y-3">
                  {missingItems.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-lg border border-[#E4DFD4] bg-[#FBF9F5] p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#475569]">
                          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Missing</span>
                        </span>
                        {item.unverifiedNotice && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#991B1B]">
                            <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{item.unverifiedNotice}</span>
                          </span>
                        )}
                      </div>
                      <p className="text-[15px] font-medium text-[#0F1B2D] leading-snug">
                        {item.point}
                      </p>
                      <p className="mt-1.5 text-xs text-[#4A5568] leading-relaxed">
                        {item.why}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
