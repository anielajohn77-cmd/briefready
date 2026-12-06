import { Check, CheckSquare, Copy, Square } from 'lucide-react';
import type { BriefFields, DeliverableChecklistItem } from '../types/brief.ts';

interface BriefChecklistTabProps {
  brief: BriefFields;
  onChangeBriefField: (key: keyof BriefFields, value: string) => void;
  checklist: DeliverableChecklistItem[];
  onToggleChecklistItem: (id: string) => void;
  onChangeChecklistText: (id: string, text: string) => void;
  onCopyBrief: () => void;
  copiedBrief: boolean;
}

const BRIEF_FIELD_DEFS: { key: keyof BriefFields; label: string; rows?: number }[] = [
  { key: 'project', label: 'Project' },
  { key: 'deliverables', label: 'Deliverables', rows: 2 },
  { key: 'scopeQuantity', label: 'Scope / Quantity', rows: 2 },
  { key: 'requirements', label: 'Requirements', rows: 2 },
  { key: 'deadline', label: 'Deadline' },
  { key: 'budget', label: 'Budget' },
  { key: 'materialsSuppliedBy', label: 'Materials supplied by', rows: 2 },
  { key: 'revisionsAndApproval', label: 'Revisions and approval', rows: 2 },
  { key: 'definitionOfDone', label: 'Definition of done', rows: 2 },
];

export function BriefChecklistTab({
  brief,
  onChangeBriefField,
  checklist,
  onToggleChecklistItem,
  onChangeChecklistText,
  onCopyBrief,
  copiedBrief,
}: BriefChecklistTabProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-serif text-base font-semibold text-[#0F1B2D]">
            Editable project brief
          </h3>
          <p className="text-xs text-[#4A5568]">
            Unconfirmed details stay marked “To be confirmed”. Edit any field before copying.
          </p>
        </div>
        <button
          type="button"
          onClick={onCopyBrief}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-semibold rounded-lg border transition-all whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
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
                      ? 'bg-[#F4F0E8]/60 border-[#E4DFD4] text-[#4A5568] italic'
                      : 'bg-[#FBF9F5] border-[#D8D1C5] text-[#0F1B2D]'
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
                      ? 'bg-[#F4F0E8]/60 border-[#E4DFD4] text-[#4A5568] italic'
                      : 'bg-[#FBF9F5] border-[#D8D1C5] text-[#0F1B2D]'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      <div className="pt-4 border-t border-[#E4DFD4]">
        <h3 className="font-serif text-base font-semibold text-[#0F1B2D]">
          Deliverables checklist
        </h3>
        <p className="text-xs text-[#4A5568] mt-0.5 mb-3">
          Built strictly from confirmed items in the client’s message.
        </p>

        {checklist.length === 0 ? (
          <div className="rounded-lg border border-[#E4DFD4] bg-[#FBF9F5] px-4 py-4 text-xs text-[#4A5568]">
            No confirmed deliverables yet. Unconfirmed possibilities are excluded until the client confirms them.
          </div>
        ) : (
          <ul className="space-y-2">
            {checklist.map((item) => (
              <li
                key={item.id}
                className="flex items-start gap-2.5 rounded-lg border border-[#E4DFD4] bg-[#FBF9F5] px-3 py-2.5"
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={item.checked}
                  aria-label={`Toggle deliverable: ${item.text}`}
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
                    aria-label="Edit deliverable item"
                    onChange={(e) => onChangeChecklistText(item.id, e.target.value)}
                    className={`w-full bg-transparent text-sm focus:outline-none focus-visible:ring-1 focus-visible:ring-[#1D4ED8] rounded px-1 -mx-1 ${
                      item.checked ? 'line-through text-[#4A5568]' : 'text-[#0F1B2D] font-medium'
                    }`}
                  />
                  <div className="text-[11px] text-[#4A5568] mt-0.5">
                    Confirmed by: “{item.sourceQuote}”
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
