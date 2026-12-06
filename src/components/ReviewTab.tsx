import { AlertTriangle, Check, HelpCircle, Minus, ShieldAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ReviewItem, ReviewStatus } from '../types/brief.ts';

interface ReviewTabProps {
  items: ReviewItem[];
  languageNote?: string;
  vagueWordsFound: string[];
  activeItemId: string | null;
  onHoverItem: (id: string | null) => void;
  onSelectItem: (id: string) => void;
  visibleCardCount?: number;
}

const STATUS_CONFIG: Record<
  ReviewStatus,
  {
    label: string;
    badgeClass: string;
    borderActiveClass: string;
    Icon: typeof Check;
  }
> = {
  confirmed: {
    label: 'Confirmed',
    badgeClass: 'text-[#15803D] bg-[#DCFCE7]/70 border-[#BBF7D0]',
    borderActiveClass: 'border-[#15803D] ring-2 ring-[#15803D]/20',
    Icon: Check,
  },
  unclear: {
    label: 'Unclear',
    badgeClass: 'text-[#B45309] bg-[#FEF3C7]/80 border-[#FDE68A]',
    borderActiveClass: 'border-[#B45309] ring-2 ring-[#D97706]/25',
    Icon: HelpCircle,
  },
  missing: {
    label: 'Missing',
    badgeClass: 'text-[#475569] bg-[#F1F5F9] border-[#CBD5E1]',
    borderActiveClass: 'border-[#0F1B2D] ring-2 ring-[#0F1B2D]/15',
    Icon: Minus,
  },
};

export function ReviewTab({
  items,
  languageNote,
  vagueWordsFound,
  activeItemId,
  onHoverItem,
  onSelectItem,
  visibleCardCount,
}: ReviewTabProps) {
  const [filter, setFilter] = useState<'all' | ReviewStatus>('all');
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (activeItemId && cardRefs.current[activeItemId]) {
      cardRefs.current[activeItemId]?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }, [activeItemId]);

  const displayedItems =
    typeof visibleCardCount === 'number'
      ? items.slice(0, visibleCardCount)
      : items;

  const counts = {
    all: displayedItems.length,
    confirmed: displayedItems.filter((i) => i.status === 'confirmed').length,
    unclear: displayedItems.filter((i) => i.status === 'unclear').length,
    missing: displayedItems.filter((i) => i.status === 'missing').length,
  };

  const filtered =
    filter === 'all'
      ? displayedItems
      : displayedItems.filter((i) => i.status === filter);

  return (
    <div className="space-y-4">
      {languageNote && (
        <div className="rounded-lg border border-[#D8D1C5] bg-[#F4F0E8] px-3.5 py-2.5 text-xs text-[#0F1B2D]">
          {languageNote}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Filter review items by status"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F4F0E8] border border-[#E4DFD4] rounded-lg"
        >
          {(
            [
              { key: 'all', label: 'All' },
              { key: 'confirmed', label: 'Confirmed' },
              { key: 'unclear', label: 'Unclear' },
              { key: 'missing', label: 'Missing' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setFilter(opt.key)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                filter === opt.key
                  ? 'bg-white text-[#0F1B2D] shadow-xs'
                  : 'text-[#4A5568] hover:text-[#0F1B2D]'
              }`}
            >
              {opt.label} ({counts[opt.key]})
            </button>
          ))}
        </div>

        {vagueWordsFound.length === 0 && counts.confirmed > 0 && (
          <span className="text-xs text-[#15803D] font-medium">
            No vague phrasing detected
          </span>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-[#E4DFD4] bg-[#FBF9F5] p-6 text-center text-sm text-[#4A5568]">
          No items match this filter yet.
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => {
            const cfg = STATUS_CONFIG[item.status];
            const StatusIcon = cfg.Icon;
            const isActive = activeItemId === item.id;
            const hasQuote = item.status !== 'missing' && Boolean(item.quote);

            return (
              <div
                key={item.id}
                ref={(el) => {
                  cardRefs.current[item.id] = el;
                }}
                tabIndex={0}
                onMouseEnter={() => hasQuote && onHoverItem(item.id)}
                onMouseLeave={() => hasQuote && onHoverItem(null)}
                onFocus={() => hasQuote && onHoverItem(item.id)}
                onBlur={() => hasQuote && onHoverItem(null)}
                onClick={() => hasQuote && onSelectItem(item.id)}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && hasQuote) {
                    e.preventDefault();
                    onSelectItem(item.id);
                  }
                }}
                className={`rounded-xl border bg-white p-3.5 sm:p-4 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                  hasQuote ? 'cursor-pointer' : ''
                } ${
                  isActive
                    ? cfg.borderActiveClass
                    : 'border-[#E4DFD4] hover:border-[#C9C0B0]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold rounded border ${cfg.badgeClass}`}
                    >
                      <StatusIcon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{cfg.label}</span>
                    </span>
                    <h3 className="text-sm font-semibold text-[#0F1B2D]">
                      {item.field}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-[#4A5568]">
                    {item.isContradiction && (
                      <span className="inline-flex items-center gap-1 font-medium text-[#B45309]">
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Contradiction</span>
                      </span>
                    )}
                    {item.unverifiedNotice && (
                      <span className="inline-flex items-center gap-1 font-medium text-[#991B1B]">
                        <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{item.unverifiedNotice}</span>
                      </span>
                    )}
                  </div>
                </div>

                {hasQuote && (
                  <div className="mt-2.5 space-y-1.5">
                    <blockquote className="text-sm text-[#0F1B2D] bg-[#FBF9F5] border border-[#E4DFD4] rounded-md px-3 py-2 font-serif italic">
                      “{item.quote}”
                    </blockquote>
                    {item.secondaryQuote && (
                      <blockquote className="text-sm text-[#0F1B2D] bg-[#FBF9F5] border border-[#E4DFD4] rounded-md px-3 py-2 font-serif italic">
                        “{item.secondaryQuote}”
                      </blockquote>
                    )}
                  </div>
                )}

                <p className="mt-2 text-xs sm:text-[13px] leading-relaxed text-[#4A5568]">
                  {item.reason}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
