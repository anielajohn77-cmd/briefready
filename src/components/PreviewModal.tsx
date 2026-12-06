import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  MessageSquare,
  Minus,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  DEMO_REQUEST_TEXT,
  DEMO_RESULT_V1,
  PREVIEW_CLIENT_REPLY,
  PREVIEW_RESULT_V2,
  PREVIEW_STEPS,
} from '../data/samplesAndScripts.ts';

interface PreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PreviewModal({ isOpen, onClose }: PreviewModalProps) {
  const [step, setStep] = useState(1);
  const [showNonAssumptions, setShowNonAssumptions] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentInfo = PREVIEW_STEPS[step - 1];
  const isV2 = step >= 6;
  const activeResult = isV2 ? PREVIEW_RESULT_V2 : DEMO_RESULT_V1;
  const nonAssumptions = activeResult.nonAssumptions ?? [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
      className="fixed inset-0 z-50 bg-[#FBF9F5] flex flex-col overflow-hidden"
    >
      {/* Top Preview Header */}
      <header className="border-b border-[#E4DFD4] bg-white px-4 sm:px-6 lg:px-8 py-3.5 shrink-0">
        <div className="max-w-[1320px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A5568]">
              <span className="font-mono font-medium text-[#1D4ED8] tabular-nums">
                Step {step} of 7
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#0F1B2D]">
                {currentInfo.actorLabel}
              </span>
            </div>
            <h2
              id="preview-modal-title"
              className="font-serif text-lg sm:text-xl font-semibold text-[#0F1B2D] truncate"
            >
              How BriefReady is used in real life
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowNonAssumptions((prev) => !prev)}
              aria-pressed={showNonAssumptions}
              className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                showNonAssumptions
                  ? 'bg-[#0F1B2D] text-white border-[#0F1B2D]'
                  : 'bg-[#F4F0E8] text-[#0F1B2D] border-[#D8D1C5] hover:bg-[#EAE3D5]'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Show what BriefReady did NOT assume</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-semibold text-[#0F1B2D] bg-white border border-[#D8D1C5] rounded-lg hover:bg-[#F4F0E8] transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
              <span>Close preview</span>
            </button>
          </div>
        </div>
      </header>

      {/* Step Narrator Strip */}
      <div className="border-b border-[#E4DFD4] bg-[#F4F0E8]/70 px-4 sm:px-6 lg:px-8 py-2.5 shrink-0">
        <div className="max-w-[1320px] mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <span className="text-sm font-semibold text-[#0F1B2D]">
              {currentInfo.title}
            </span>
            <span className="hidden md:inline text-[#CBD5E1] mx-2" aria-hidden="true">
              —
            </span>
            <span className="block md:inline text-xs sm:text-sm text-[#4A5568]">
              {currentInfo.description}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              disabled={step <= 1}
              className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] text-xs font-semibold bg-white border border-[#D8D1C5] text-[#0F1B2D] rounded-lg hover:bg-[#F4F0E8] disabled:opacity-40 transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back</span>
            </button>

            <button
              type="button"
              onClick={() => setStep((s) => Math.min(7, s + 1))}
              disabled={step >= 7}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 min-h-[36px] text-xs font-semibold bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF] disabled:opacity-40 transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F1B2D]"
            >
              <span>{step === 7 ? 'Finished' : 'Next'}</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Split View */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-5">
        <div className="max-w-[1320px] mx-auto space-y-4">
          {showNonAssumptions && (
            <div className="rounded-xl border border-[#0F1B2D] bg-[#0F1B2D] text-white p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#93C5FD]">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>What BriefReady refused to assume ({isV2 ? 'Version 2' : 'Version 1'})</span>
              </div>
              <ul className="mt-2 grid sm:grid-cols-2 gap-2 text-xs text-[#E2E8F0]">
                {nonAssumptions.map((line, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Minus className="w-3.5 h-3.5 mt-0.5 text-[#93C5FD] shrink-0" aria-hidden="true" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Chat Window */}
            <section
              aria-label="Client and builder chat"
              className="lg:col-span-5 bg-white border border-[#E4DFD4] rounded-xl overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-[#E4DFD4] bg-[#F4F0E8]/60 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
                  <span className="text-sm font-semibold text-[#0F1B2D]">
                    Client chat thread
                  </span>
                </div>
                <span className="text-xs text-[#4A5568]">
                  Meera &amp; You
                </span>
              </div>

              <div className="p-4 space-y-4">
                {/* Message 1: Meera initial vague request */}
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-[#4A5568]">
                    Client (Meera) · 10:04 AM
                  </div>
                  <div className="rounded-xl rounded-tl-sm bg-[#F4F0E8] border border-[#E4DFD4] px-3.5 py-3 text-sm text-[#0F1B2D] leading-relaxed">
                    {DEMO_REQUEST_TEXT}
                  </div>
                </div>

                {/* Message 2: Builder questions (step >= 4) */}
                {step >= 4 && (
                  <div className="space-y-1 flex flex-col items-end">
                    <div className="text-xs font-semibold text-[#1D4ED8]">
                      Builder (You) · 10:09 AM
                    </div>
                    <div className="rounded-xl rounded-tr-sm bg-[#1D4ED8] text-white px-3.5 py-3 text-xs sm:text-sm leading-relaxed max-w-[95%] space-y-1.5">
                      <p className="font-medium">
                        Thanks Meera! Before I quote and start, could you clarify these 6 points?
                      </p>
                      <ol className="list-decimal list-inside space-y-1 text-[#EFF6FF]">
                        {DEMO_RESULT_V1.questions.map((q) => (
                          <li key={q.id}>{q.question}</li>
                        ))}
                      </ol>
                    </div>
                  </div>
                )}

                {/* Message 3: Meera reply (step >= 5) */}
                {step >= 5 && (
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-[#4A5568]">
                      Client (Meera) · 10:22 AM
                    </div>
                    <div className="rounded-xl rounded-tl-sm bg-[#F4F0E8] border border-[#E4DFD4] px-3.5 py-3 text-sm text-[#0F1B2D] leading-relaxed">
                      {PREVIEW_CLIENT_REPLY}
                    </div>
                  </div>
                )}

                {/* Message 4: Final agreement (step === 7) */}
                {step === 7 && (
                  <div className="space-y-1 flex flex-col items-end">
                    <div className="text-xs font-semibold text-[#15803D]">
                      Builder (You) · 10:26 AM
                    </div>
                    <div className="rounded-xl rounded-tr-sm bg-[#0F1B2D] text-white px-3.5 py-3 text-xs sm:text-sm leading-relaxed max-w-[95%]">
                      Perfect—here is our Version 2 project brief (7 of 8 fields confirmed, hosting &amp; domain noted as To be confirmed). Ready to begin once you give the thumbs up!
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Right: BriefReady Interface */}
            <section
              aria-label="BriefReady live interface state"
              className="lg:col-span-7 bg-white border border-[#E4DFD4] rounded-xl p-4 sm:p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4DFD4]">
                <div>
                  <h3 className="font-serif text-base font-semibold text-[#0F1B2D]">
                    BriefReady Workspace
                  </h3>
                  <p className="text-xs text-[#4A5568]">
                    {step === 1 && 'Waiting for the builder to paste Meera’s message...'}
                    {step === 2 && 'Original message pasted—ready to review.'}
                    {step >= 3 && step <= 5 && 'Version 1 · 4 of 8 key fields confirmed · Verified quotes: 9 of 9'}
                    {step >= 6 && 'Version 2 · 7 of 8 key fields confirmed · Verified quotes: 8 of 8'}
                  </p>
                </div>

                {step >= 3 && (
                  <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold px-2.5 py-1 rounded bg-[#F4F0E8] border border-[#E4DFD4] text-[#0F1B2D] tabular-nums">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                    <span>{isV2 ? '7 / 8 confirmed' : '4 / 8 confirmed'}</span>
                  </div>
                )}
              </div>

              {step === 1 && (
                <div className="rounded-lg border border-dashed border-[#D8D1C5] bg-[#FBF9F5] p-8 text-center text-sm text-[#4A5568]">
                  Meera just sent her request in chat. Click <strong>Next</strong> to paste it into BriefReady.
                </div>
              )}

              {step === 2 && (
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-[#0F1B2D]">
                    Pasted client request
                  </div>
                  <div className="rounded-lg border border-[#D8D1C5] bg-[#FBF9F5] p-4 text-sm text-[#0F1B2D] leading-relaxed">
                    {DEMO_REQUEST_TEXT}
                  </div>
                  <div className="text-xs text-[#4A5568]">
                    Click <strong>Next</strong> to see BriefReady separate facts from assumptions.
                  </div>
                </div>
              )}

              {step >= 3 && step <= 5 && (
                <div className="space-y-4">
                  {/* Health Bar */}
                  <div className="h-2 w-full bg-[#EFEAE0] rounded-full overflow-hidden">
                    <div className="h-full bg-[#1D4ED8] w-1/2 rounded-full transition-all duration-300" />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {DEMO_RESULT_V1.items.slice(0, 8).map((item) => (
                      <div
                        key={item.id}
                        className="rounded-lg border border-[#E4DFD4] bg-[#FBF9F5] p-3 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#0F1B2D]">
                            {item.field}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 font-semibold ${
                              item.status === 'confirmed'
                                ? 'text-[#15803D]'
                                : item.status === 'unclear'
                                  ? 'text-[#B45309]'
                                  : 'text-[#475569]'
                            }`}
                          >
                            {item.status === 'confirmed' && <Check className="w-3 h-3" aria-hidden="true" />}
                            {item.status === 'unclear' && <HelpCircle className="w-3 h-3" aria-hidden="true" />}
                            {item.status === 'missing' && <Minus className="w-3 h-3" aria-hidden="true" />}
                            <span className="capitalize">{item.status}</span>
                          </span>
                        </div>
                        {item.quote && (
                          <div className="font-serif italic text-[#0F1B2D]">
                            “{item.quote}”
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="rounded-lg border border-[#E4DFD4] bg-white p-3.5 text-xs space-y-1.5">
                    <div className="font-semibold text-[#0F1B2D]">
                      Draft Brief v1 (Snapshot)
                    </div>
                    <div>
                      <span className="text-[#4A5568]">Budget: </span>
                      <span className="italic text-[#B45309] font-medium">To be confirmed</span>
                    </div>
                    <div>
                      <span className="text-[#4A5568]">Revisions &amp; Approval: </span>
                      <span className="italic text-[#B45309] font-medium">To be confirmed</span>
                    </div>
                    <div>
                      <span className="text-[#4A5568]">Requirements: </span>
                      <span className="italic text-[#B45309] font-medium">To be confirmed</span>
                    </div>
                  </div>
                </div>
              )}

              {step >= 6 && (
                <div className="space-y-4">
                  {/* Health Bar 7/8 */}
                  <div className="h-2 w-full bg-[#EFEAE0] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#15803D] rounded-full transition-all duration-500"
                      style={{ width: '87.5%' }}
                    />
                  </div>

                  {step === 7 && (
                    <div className="rounded-xl border border-[#BBF7D0] bg-[#DCFCE7]/50 px-4 py-3.5 flex items-center gap-3">
                      <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0" aria-hidden="true" />
                      <div>
                        <div className="text-sm font-semibold text-[#0F1B2D]">
                          Both sides now agree before work begins.
                        </div>
                        <div className="text-xs text-[#4A5568]">
                          Version 2 brief is verified against Meera’s exact words, with remaining gaps clearly marked.
                        </div>
                      </div>
                    </div>
                  )}

                  {/* What changed */}
                  {PREVIEW_RESULT_V2.whatChanged && (
                    <div className="rounded-lg border border-[#E4DFD4] bg-[#FBF9F5] p-3.5 space-y-2">
                      <div className="text-xs font-semibold text-[#0F1B2D]">
                        Updated from Meera’s reply (v1 → v2)
                      </div>
                      <ul className="space-y-1.5">
                        {PREVIEW_RESULT_V2.whatChanged.map((c, idx) => (
                          <li key={idx} className="text-xs flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-[#0F1B2D]">{c.field}:</span>
                            <span className="text-[#4A5568] capitalize">{c.from}</span>
                            <ArrowRight className="w-3 h-3 text-[#1D4ED8]" aria-hidden="true" />
                            <span className="text-[#15803D] font-semibold capitalize">{c.to}</span>
                            <span className="text-[#4A5568]">— {c.summary}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Final Brief v2 table */}
                  <dl className="divide-y divide-[#E4DFD4] border border-[#E4DFD4] rounded-lg bg-white text-xs">
                    {[
                      ['Project', PREVIEW_RESULT_V2.brief.project],
                      ['Deliverables', PREVIEW_RESULT_V2.brief.deliverables],
                      ['Deadline', PREVIEW_RESULT_V2.brief.deadline],
                      ['Budget', PREVIEW_RESULT_V2.brief.budget],
                      ['Materials supplied by', PREVIEW_RESULT_V2.brief.materialsSuppliedBy],
                      ['Revisions & approval', PREVIEW_RESULT_V2.brief.revisionsAndApproval],
                      ['Hosting & domain', 'To be confirmed'],
                      ['Definition of done', PREVIEW_RESULT_V2.brief.definitionOfDone],
                    ].map(([label, val]) => {
                      const isTbc = val === 'To be confirmed';
                      return (
                        <div key={label} className="px-3.5 py-2.5 grid sm:grid-cols-3 gap-1">
                          <dt className="font-semibold text-[#0F1B2D]">{label}</dt>
                          <dd
                            className={`sm:col-span-2 ${
                              isTbc ? 'italic text-[#B45309] font-medium' : 'text-[#0F1B2D]'
                            }`}
                          >
                            {val}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
