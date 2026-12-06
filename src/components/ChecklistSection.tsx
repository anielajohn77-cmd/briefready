import { Check, CheckSquare, Copy, HelpCircle, Minus, Square } from 'lucide-react';
import type { BriefFields, ChecklistGroup, ChecklistItem } from '../types/brief.ts';

interface ChecklistSectionProps {
  checklist: ChecklistItem[];
  brief: BriefFields | null;
  onToggleChecklistItem: (id: string) => void;
  onChangeChecklistText: (id: string, text: string) => void;
  onChangeBriefField: (key: keyof BriefFields, val: string) => void;
  onCopyChecklist: () => void;
  onCopyBrief: () => void;
  copiedChecklist: boolean;
  copiedBrief: boolean;
  highlightSection?: boolean;
}

const BRIEF_FIELD_DEFS: { key: keyof BriefFields; label: string; rows?: number }[] = [
  { key: 'project', label: 'Project' },
  { key: 'deliverables', label: 'Deliverables', rows: 2 },
  { key: 'scope', label: 'Scope', rows: 2 },
  { key: 'requirements', label: 'Requirements', rows: 2 },
  { key: 'deadline', label: 'Deadline' },
  { key: 'budget', label: 'Budget' },
  { key: 'materialsSuppliedBy', label: 'Materials supplied by', rows: 2 },
  { key: 'revisionsAndApproval', label: 'Revisions and approval', rows: 2 },
  { key: 'definitionOfDone', label: 'Definition of done', rows: 2 },
];

const GROUP_META: {
  group: ChecklistGroup;
  title: string;
  subtitle: string;
  badgeText: string;
  badgeClass: string;
  Icon: typeof Check;
}[] = [
  {
    group: 'must_have',
    title: 'Must have',
    subtitle: 'Clear facts confirmed by the client',
    badgeText: 'Clear',
    badgeClass: 'text-[#15803D]',
    Icon: Check,
  },
  {
    group: 'needs_confirmation',
    title: 'Needs confirmation',
    subtitle: 'Mentioned vaguely — confirm details before starting',
    badgeText: 'To be confirmed',
    badgeClass: 'text-[#B45309]',
    Icon: HelpCircle,
  },
  {
    group: 'still_to_decide',
    title: 'Still to decide',
    subtitle: 'Missing details the client did not state yet',
    badgeText: 'To be confirmed',
    badgeClass: 'text-[#475569]',
    Icon: Minus,
  },
];

export function ChecklistSection({
  checklist,
  brief,
  onToggleChecklistItem,
  onChangeChecklistText,
  onChangeBriefField,
  onCopyChecklist,
  onCopyBrief,
  copiedChecklist,
  copiedBrief,
  highlightSection = false,
}: ChecklistSectionProps) {
  return (
    <section
      id="section-checklist"
      aria-labelledby="checklist-heading"
      className={`scroll-mt-24 bg-white border rounded-xl p-5 sm:p-6 transition-all ${
        highlightSection ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/15' : 'border-[#E4DFD4]'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E4DFD4]">
        <div>
          <h2
            id="checklist-heading"
            className="font-serif text-xl sm:text-2xl font-semibold text-[#0F1B2D]"
          >
            2. Checklist
          </h2>
          <p className="text-sm text-[#4A5568] mt-1">
            Only Clear points are treated as facts. Everything else stays marked “To be confirmed”.
          </p>
        </div>

        {brief && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onCopyChecklist}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                copiedChecklist
                  ? 'bg-[#15803D] text-white border-[#15803D]'
                  : 'bg-[#F4F0E8] text-[#0F1B2D] border-[#D8D1C5] hover:bg-[#EAE3D5]'
              }`}
            >
              {copiedChecklist ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>Copy checklist</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onCopyBrief}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                copiedBrief
                  ? 'bg-[#15803D] text-white border-[#15803D]'
                  : 'bg-white text-[#0F1B2D] border-[#D8D1C5] hover:bg-[#F4F0E8]'
              }`}
            >
              {copiedBrief ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>Copy brief</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {!brief ? (
        <div className="py-10 text-center text-sm text-[#4A5568]">
          Your prioritised checklist and editable brief summary will appear here once you review a request.
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Prioritised Checklist */}
          <div className="lg:col-span-6 space-y-5">
            {GROUP_META.map(({ group, title, subtitle, badgeText, badgeClass, Icon }) => {
              const items = checklist.filter((c) => c.group === group);
              return (
                <div key={group} className="space-y-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <h3 className="font-serif text-base font-semibold text-[#0F1B2D] flex items-center gap-1.5">
                        <Icon className={`w-4 h-4 ${badgeClass}`} aria-hidden="true" />
                        <span>{title}</span>
                      </h3>
                      <p className="text-xs text-[#4A5568]">{subtitle}</p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#4A5568] tabular-nums">
                      {items.length}
                    </span>
                  </div>

                  {items.length === 0 ? (
                    <div className="rounded-lg border border-[#E4DFD4] bg-[#FBF9F5] px-3.5 py-3 text-xs text-[#4A5568]">
                      Nothing in {title.toLowerCase()}.
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {items.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-start gap-2.5 rounded-lg border border-[#E4DFD4] bg-[#FBF9F5] px-3 py-2.5"
                        >
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={item.checked}
                            aria-label={`Toggle checklist item: ${item.text}`}
                            onClick={() => onToggleChecklistItem(item.id)}
                            className="mt-0.5 text-[#1D4ED8] hover:text-[#1E40AF] shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
                          >
                            {item.checked ? (
                              <CheckSquare className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              <Square className="w-4 h-4 text-[#4A5568]" aria-hidden="true" />
                            )}
                          </button>

                          <div className="flex-1 min-w-0">
                            <input
                              type="text"
                              value={item.text}
                              aria-label="Edit checklist item"
                              onChange={(e) => onChangeChecklistText(item.id, e.target.value)}
                              className={`w-full bg-transparent text-sm focus:outline-none focus-visible:ring-1 focus-visible:ring-[#1D4ED8] rounded px-1 -mx-1 ${
                                item.checked
                                  ? 'line-through text-[#4A5568]'
                                  : group === 'must_have'
                                    ? 'text-[#0F1B2D] font-medium'
                                    : 'text-[#0F1B2D]'
                              }`}
                            />
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[#4A5568]">
                              <span className={`font-semibold ${badgeClass}`}>
                                {badgeText}
                              </span>
                              {item.sourceQuote && (
                                <span>· Quote: “{item.sourceQuote}”</span>
                              )}
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right: Editable Brief Summary */}
          <div className="lg:col-span-6 bg-[#FBF9F5] border border-[#E4DFD4] rounded-xl p-4 sm:p-5 space-y-3.5">
            <div>
              <h3 className="font-serif text-base font-semibold text-[#0F1B2D]">
                Editable brief summary
              </h3>
              <p className="text-xs text-[#4A5568]">
                Every field is editable. Unknown fields stay “To be confirmed”.
              </p>
            </div>

            <div className="space-y-3">
              {BRIEF_FIELD_DEFS.map(({ key, label, rows }) => {
                const val = brief[key];
                const isTbc = val.trim().toLowerCase() === 'to be confirmed';

                return (
                  <div key={key} className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor={`brief-field-${key}`}
                        className="text-xs font-semibold text-[#0F1B2D]"
                      >
                        {label}
                      </label>
                      {isTbc && (
                        <span className="text-[11px] font-medium text-[#B45309]">
                          Unconfirmed
                        </span>
                      )}
                    </div>

                    {rows && rows > 1 ? (
                      <textarea
                        id={`brief-field-${key}`}
                        rows={rows}
                        value={val}
                        onChange={(e) => onChangeBriefField(key, e.target.value)}
                        className={`w-full rounded-lg border px-3 py-2 text-sm leading-relaxed focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20 resize-y ${
                          isTbc
                            ? 'bg-[#F4F0E8]/70 border-[#E4DFD4] text-[#4A5568] italic'
                            : 'bg-white border-[#D8D1C5] text-[#0F1B2D]'
                        }`}
                      />
                    ) : (
                      <input
                        id={`brief-field-${key}`}
                        type="text"
                        value={val}
                        onChange={(e) => onChangeBriefField(key, e.target.value)}
                        className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20 ${
                          isTbc
                            ? 'bg-[#F4F0E8]/70 border-[#E4DFD4] text-[#4A5568] italic'
                            : 'bg-white border-[#D8D1C5] text-[#0F1B2D]'
                        }`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
