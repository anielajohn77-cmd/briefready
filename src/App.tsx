import { ClipboardCheck, FileText, ListChecks, MessageSquareWarning } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BriefChecklistTab } from './components/BriefChecklistTab.tsx';
import { BriefHealthStrip } from './components/BriefHealthStrip.tsx';
import { DemoControlBar } from './components/DemoControlBar.tsx';
import { HowToUseSection } from './components/HowToUseSection.tsx';
import { PreviewModal } from './components/PreviewModal.tsx';
import { QuestionsTab } from './components/QuestionsTab.tsx';
import { MAX_REQUEST_CHARS, RequestInputPanel } from './components/RequestInputPanel.tsx';
import { ReviewTab } from './components/ReviewTab.tsx';
import { TopBar } from './components/TopBar.tsx';
import {
  DEMO_REQUEST_TEXT,
  DEMO_RESULT_V1,
  SAMPLE_PRESETS,
} from './data/samplesAndScripts.ts';
import type {
  AnalysisResult,
  BriefFields,
  DeliverableChecklistItem,
  QuestionItem,
  SamplePreset,
} from './types/brief.ts';
import { verifyAnalysisResult } from './utils/quoteVerifier.ts';

type WorkspaceTab = 'review' | 'brief' | 'questions';

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function formatBriefForCopy(
  brief: BriefFields,
  checklist: DeliverableChecklistItem[],
  version: number,
): string {
  const lines = [
    `PROJECT BRIEF (Version ${version})`,
    `Generated with BriefReady — Clear briefs. No guessing.`,
    '',
    `Project: ${brief.project}`,
    `Deliverables: ${brief.deliverables}`,
    `Scope / Quantity: ${brief.scopeQuantity}`,
    `Requirements: ${brief.requirements}`,
    `Deadline: ${brief.deadline}`,
    `Budget: ${brief.budget}`,
    `Materials supplied by: ${brief.materialsSuppliedBy}`,
    `Revisions and approval: ${brief.revisionsAndApproval}`,
    `Definition of done: ${brief.definitionOfDone}`,
  ];

  if (checklist.length > 0) {
    lines.push('', 'Confirmed Deliverables Checklist:');
    for (const item of checklist) {
      lines.push(`- [${item.checked ? 'x' : ' '}] ${item.text}`);
    }
  }

  return lines.join('\n');
}

function formatQuestionsForCopy(questions: QuestionItem[]): string {
  const lines = ['Questions to confirm before we begin:', ''];
  questions.forEach((q, idx) => {
    lines.push(`${idx + 1}. [Priority ${q.priority}] ${q.question} (Clarifies: ${q.resolvesField})`);
  });
  return lines.join('\n');
}

export default function App() {
  const [requestText, setRequestText] = useState('');
  const [replyText, setReplyText] = useState('');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [editableBrief, setEditableBrief] = useState<BriefFields | null>(null);
  const [editableChecklist, setEditableChecklist] = useState<DeliverableChecklistItem[]>([]);
  const [editableQuestions, setEditableQuestions] = useState<QuestionItem[]>([]);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('review');
  const [isLoading, setIsLoading] = useState(false);
  const [isEditingOriginal, setIsEditingOriginal] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeItemId, setActiveItemId] = useState<string | null>(null);

  const [copiedBrief, setCopiedBrief] = useState(false);
  const [copiedQuestions, setCopiedQuestions] = useState(false);

  // Offline Preview modal state
  const [previewOpen, setPreviewOpen] = useState(false);

  // Offline Demo walkthrough state
  const [demoActive, setDemoActive] = useState(false);
  const [demoStep, setDemoStep] = useState(1);
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [demoCompleted, setDemoCompleted] = useState(false);
  const [demoSpeed, setDemoSpeed] = useState<1 | 1.5 | 2>(1);
  const [demoVisibleCards, setDemoVisibleCards] = useState<number | undefined>(undefined);
  const [demoAnimateCopy, setDemoAnimateCopy] = useState(false);

  const copyTimeoutRef = useRef<number | null>(null);

  const applyResult = useCallback((nextResult: AnalysisResult) => {
    setResult(nextResult);
    setEditableBrief({ ...nextResult.brief });
    setEditableChecklist(nextResult.deliverablesChecklist.map((d) => ({ ...d })));
    setEditableQuestions(nextResult.questions.map((q) => ({ ...q })));
    setIsEditingOriginal(false);
    setActiveItemId(null);
  }, []);

  const handleClear = useCallback(() => {
    setRequestText('');
    setReplyText('');
    setResult(null);
    setEditableBrief(null);
    setEditableChecklist([]);
    setEditableQuestions([]);
    setErrorMessage(null);
    setActiveItemId(null);
    setIsEditingOriginal(true);
    setActiveTab('review');
  }, []);

  const handleSelectSample = useCallback(
    (sample: SamplePreset) => {
      if (demoActive) {
        setDemoActive(false);
        setDemoPlaying(false);
        setDemoCompleted(false);
        setDemoVisibleCards(undefined);
        setDemoAnimateCopy(false);
      }
      setRequestText(sample.text);
      setReplyText('');
      setResult(null);
      setEditableBrief(null);
      setEditableChecklist([]);
      setEditableQuestions([]);
      setErrorMessage(null);
      setIsEditingOriginal(true);
      setActiveTab('review');
    },
    [demoActive],
  );

  const runAnalysis = useCallback(
    async (withReply: boolean) => {
      const trimmedReq = requestText.trim();
      const trimmedReply = replyText.trim();

      if (!trimmedReq) {
        setErrorMessage('Paste a client request first, or choose one of the samples above.');
        return;
      }

      if (trimmedReq.length > MAX_REQUEST_CHARS) {
        setErrorMessage(`Please keep the request under ${MAX_REQUEST_CHARS} characters.`);
        return;
      }

      if (withReply && !trimmedReply) {
        setErrorMessage('Paste the client’s reply before updating the brief.');
        return;
      }

      setIsLoading(true);
      setErrorMessage(null);

      try {
        const res = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            requestText: trimmedReq,
            replyText: withReply ? trimmedReply : '',
            previousVersion: withReply && result ? result.version : 1,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          setErrorMessage(
            typeof data?.error === 'string'
              ? data.error
              : 'Could not complete the review. Please retry or try the offline Demo.',
          );
          return;
        }

        // Run client-side code-level Quote Verifier as double proof of the Golden Rule
        const doubleVerified = verifyAnalysisResult(
          data as AnalysisResult,
          trimmedReq,
          withReply ? trimmedReply : '',
        );

        applyResult(doubleVerified);
        setActiveTab('review');
      } catch {
        setErrorMessage(
          'Network error while reaching the review service. Please retry or try the offline Demo.',
        );
      } finally {
        setIsLoading(false);
      }
    },
    [requestText, replyText, result, applyResult],
  );

  const handleCopyBrief = useCallback(async () => {
    if (!editableBrief || !result) return;
    const text = formatBriefForCopy(editableBrief, editableChecklist, result.version);
    await copyTextToClipboard(text);
    setCopiedBrief(true);
    if (copyTimeoutRef.current) window.clearTimeout(copyTimeoutRef.current);
    copyTimeoutRef.current = window.setTimeout(() => setCopiedBrief(false), 2200);
  }, [editableBrief, editableChecklist, result]);

  const handleCopyQuestions = useCallback(async () => {
    if (editableQuestions.length === 0) return;
    const text = formatQuestionsForCopy(editableQuestions);
    await copyTextToClipboard(text);
    setCopiedQuestions(true);
    if (copyTimeoutRef.current) window.clearTimeout(copyTimeoutRef.current);
    copyTimeoutRef.current = window.setTimeout(() => setCopiedQuestions(false), 2200);
  }, [editableQuestions]);

  // Demo mode controller
  const enterDemoStep = useCallback(
    (step: number, immediate = false) => {
      setDemoStep(step);
      setErrorMessage(null);

      if (step === 1) {
        setResult(null);
        setEditableBrief(null);
        setEditableChecklist([]);
        setEditableQuestions([]);
        setIsEditingOriginal(true);
        setActiveTab('review');
        setDemoVisibleCards(undefined);
        setDemoAnimateCopy(false);
        setCopiedQuestions(false);
        setDemoCompleted(false);
        if (immediate) {
          setRequestText(DEMO_REQUEST_TEXT);
        } else {
          setRequestText('');
        }
      } else if (step === 2) {
        setRequestText(DEMO_REQUEST_TEXT);
        applyResult(DEMO_RESULT_V1);
        setActiveTab('review');
        setDemoVisibleCards(0);
        setDemoAnimateCopy(false);
        setCopiedQuestions(false);
        setDemoCompleted(false);
      } else if (step === 3) {
        setRequestText(DEMO_REQUEST_TEXT);
        applyResult(DEMO_RESULT_V1);
        setActiveTab('review');
        setDemoVisibleCards(immediate ? DEMO_RESULT_V1.items.length : 1);
        setDemoAnimateCopy(false);
        setCopiedQuestions(false);
        setDemoCompleted(false);
      } else if (step === 4) {
        setRequestText(DEMO_REQUEST_TEXT);
        applyResult(DEMO_RESULT_V1);
        setDemoVisibleCards(undefined);
        setActiveTab('brief');
        setDemoAnimateCopy(false);
        setCopiedQuestions(false);
        setDemoCompleted(false);
      } else if (step === 5) {
        setRequestText(DEMO_REQUEST_TEXT);
        applyResult(DEMO_RESULT_V1);
        setDemoVisibleCards(undefined);
        setActiveTab('questions');
        setDemoAnimateCopy(false);
        setCopiedQuestions(false);
        setDemoCompleted(false);
      } else if (step === 6) {
        setRequestText(DEMO_REQUEST_TEXT);
        applyResult(DEMO_RESULT_V1);
        setDemoVisibleCards(undefined);
        setActiveTab('questions');
        setDemoAnimateCopy(true);
        setCopiedQuestions(true);
      }
    },
    [applyResult],
  );

  const handleStartDemo = useCallback(() => {
    setReplyText('');
    setDemoActive(true);
    setDemoPlaying(true);
    setDemoCompleted(false);
    enterDemoStep(1, false);
  }, [enterDemoStep]);

  const handleExitDemo = useCallback(() => {
    setDemoActive(false);
    setDemoPlaying(false);
    setDemoCompleted(false);
    setDemoVisibleCards(undefined);
    setDemoAnimateCopy(false);
    setCopiedQuestions(false);
  }, []);

  const handleTryOwnAfterDemo = useCallback(() => {
    handleExitDemo();
    handleClear();
  }, [handleExitDemo, handleClear]);

  // Automated Demo playback timers (strictly offline)
  useEffect(() => {
    if (!demoActive || !demoPlaying) return;

    const factor = 1 / demoSpeed;

    if (demoStep === 1) {
      if (requestText.length < DEMO_REQUEST_TEXT.length) {
        const timer = window.setTimeout(() => {
          const chunk = Math.min(requestText.length + 3, DEMO_REQUEST_TEXT.length);
          setRequestText(DEMO_REQUEST_TEXT.slice(0, chunk));
        }, Math.max(12, Math.round(28 * factor)));
        return () => window.clearTimeout(timer);
      }
      const advance = window.setTimeout(() => enterDemoStep(2, false), Math.round(800 * factor));
      return () => window.clearTimeout(advance);
    }

    if (demoStep === 2) {
      const advance = window.setTimeout(() => enterDemoStep(3, false), Math.round(1900 * factor));
      return () => window.clearTimeout(advance);
    }

    if (demoStep === 3) {
      const total = DEMO_RESULT_V1.items.length;
      const shown = demoVisibleCards ?? 0;
      if (shown < total) {
        const timer = window.setTimeout(() => {
          setDemoVisibleCards(shown + 1);
        }, Math.round(220 * factor));
        return () => window.clearTimeout(timer);
      }
      const advance = window.setTimeout(() => enterDemoStep(4, false), Math.round(1300 * factor));
      return () => window.clearTimeout(advance);
    }

    if (demoStep === 4) {
      const advance = window.setTimeout(() => enterDemoStep(5, false), Math.round(2300 * factor));
      return () => window.clearTimeout(advance);
    }

    if (demoStep === 5) {
      const advance = window.setTimeout(() => enterDemoStep(6, false), Math.round(2100 * factor));
      return () => window.clearTimeout(advance);
    }

    if (demoStep === 6) {
      const finish = window.setTimeout(() => {
        setDemoPlaying(false);
        setDemoCompleted(true);
      }, Math.round(1400 * factor));
      return () => window.clearTimeout(finish);
    }
  }, [demoActive, demoPlaying, demoStep, demoSpeed, requestText, demoVisibleCards, enterDemoStep]);

  const handleSelectQuoteInText = useCallback((itemId: string) => {
    setActiveItemId(itemId);
    setActiveTab('review');
  }, []);

  const hasResult = Boolean(result && editableBrief);

  return (
    <div id="top" className="min-h-screen bg-[#FBF9F5] text-[#0F1B2D] flex flex-col">
      <TopBar
        samples={SAMPLE_PRESETS}
        onSelectSample={handleSelectSample}
        onStartDemo={handleStartDemo}
        onOpenPreview={() => setPreviewOpen(true)}
        isDemoActive={demoActive}
      />

      <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24">
        {/* Editorial Page Intro */}
        <div className="mb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F1B2D] [text-wrap:balance]">
              Turn messy client messages into clear, quote-backed project briefs.
            </h1>
            <p className="mt-1.5 text-sm sm:text-[15px] text-[#4A5568]">
              Every confirmed point cites the client’s exact words. Every unverified gap stays “To be confirmed”.
            </p>
          </div>
        </div>

        {/* Two-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Request Input + Highlighted Original + Reply Update */}
          <div className="lg:col-span-5">
            <RequestInputPanel
              requestText={requestText}
              onChangeRequestText={setRequestText}
              replyText={replyText}
              onChangeReplyText={setReplyText}
              result={result}
              isLoading={isLoading}
              isEditingOriginal={isEditingOriginal}
              onToggleEditOriginal={setIsEditingOriginal}
              onReview={() => runAnalysis(false)}
              onReplyUpdate={() => runAnalysis(true)}
              onClear={handleClear}
              errorMessage={errorMessage}
              onStartDemo={handleStartDemo}
              activeItemId={activeItemId}
              onHoverItem={setActiveItemId}
              onSelectQuote={handleSelectQuoteInText}
              isDemoActive={demoActive}
              showHighlightsInDemo={demoActive && demoStep >= 2}
            />
          </div>

          {/* Right Column: Brief Health + Tabs (Review / Brief & Checklist / Questions) */}
          <div className="lg:col-span-7 space-y-4">
            <BriefHealthStrip result={result} />

            <section
              aria-label="Brief analysis output"
              className="bg-white border border-[#E4DFD4] rounded-xl overflow-hidden"
            >
              {/* Tab Bar */}
              <div
                role="tablist"
                aria-label="Brief sections"
                className="flex items-center border-b border-[#E4DFD4] bg-[#F4F0E8]/50 px-2 sm:px-4 pt-2 gap-1 overflow-x-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'review'}
                  onClick={() => setActiveTab('review')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                    activeTab === 'review'
                      ? 'border-[#1D4ED8] text-[#0F1B2D] bg-white rounded-t-lg'
                      : 'border-transparent text-[#4A5568] hover:text-[#0F1B2D]'
                  }`}
                >
                  <FileText className="w-4 h-4" aria-hidden="true" />
                  <span>Review</span>
                  {result && (
                    <span className="text-xs font-mono text-[#4A5568] tabular-nums">
                      ({result.items.length})
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'brief'}
                  onClick={() => setActiveTab('brief')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                    activeTab === 'brief'
                      ? 'border-[#1D4ED8] text-[#0F1B2D] bg-white rounded-t-lg'
                      : 'border-transparent text-[#4A5568] hover:text-[#0F1B2D]'
                  }`}
                >
                  <ListChecks className="w-4 h-4" aria-hidden="true" />
                  <span>Brief &amp; Checklist</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'questions'}
                  onClick={() => setActiveTab('questions')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                    activeTab === 'questions'
                      ? 'border-[#1D4ED8] text-[#0F1B2D] bg-white rounded-t-lg'
                      : 'border-transparent text-[#4A5568] hover:text-[#0F1B2D]'
                  }`}
                >
                  <MessageSquareWarning className="w-4 h-4" aria-hidden="true" />
                  <span>Questions</span>
                  {result && (
                    <span className="text-xs font-mono text-[#4A5568] tabular-nums">
                      ({editableQuestions.length})
                    </span>
                  )}
                </button>
              </div>

              {/* Tab Content */}
              <div className="p-4 sm:p-5">
                {!hasResult ? (
                  <div className="py-12 px-4 text-center max-w-md mx-auto space-y-3">
                    <div className="w-10 h-10 rounded-full bg-[#F4F0E8] border border-[#E4DFD4] flex items-center justify-center mx-auto text-[#1D4ED8]">
                      <ClipboardCheck className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h3 className="font-serif text-lg font-semibold text-[#0F1B2D]">
                      Ready to audit a client request
                    </h3>
                    <p className="text-sm text-[#4A5568] leading-relaxed">
                      Paste a message on the left and click <strong>Review request</strong>, choose a preset from <strong>Try a sample</strong>, or run the offline <strong>Demo</strong>.
                    </p>
                  </div>
                ) : (
                  <>
                    {activeTab === 'review' && result && (
                      <ReviewTab
                        items={result.items}
                        languageNote={result.languageNote}
                        vagueWordsFound={result.vagueWordsFound}
                        activeItemId={activeItemId}
                        onHoverItem={setActiveItemId}
                        onSelectItem={(id) => setActiveItemId(id)}
                        visibleCardCount={demoActive ? demoVisibleCards : undefined}
                      />
                    )}

                    {activeTab === 'brief' && editableBrief && (
                      <BriefChecklistTab
                        brief={editableBrief}
                        onChangeBriefField={(key, val) =>
                          setEditableBrief((prev) => (prev ? { ...prev, [key]: val } : prev))
                        }
                        checklist={editableChecklist}
                        onToggleChecklistItem={(id) =>
                          setEditableChecklist((prev) =>
                            prev.map((item) =>
                              item.id === id ? { ...item, checked: !item.checked } : item,
                            ),
                          )
                        }
                        onChangeChecklistText={(id, text) =>
                          setEditableChecklist((prev) =>
                            prev.map((item) => (item.id === id ? { ...item, text } : item)),
                          )
                        }
                        onCopyBrief={handleCopyBrief}
                        copiedBrief={copiedBrief}
                      />
                    )}

                    {activeTab === 'questions' && (
                      <QuestionsTab
                        questions={editableQuestions}
                        onChangeQuestion={(id, value) =>
                          setEditableQuestions((prev) =>
                            prev.map((q) => (q.id === id ? { ...q, question: value } : q)),
                          )
                        }
                        onCopyAllQuestions={handleCopyQuestions}
                        onCopyBrief={handleCopyBrief}
                        copiedQuestions={copiedQuestions}
                        copiedBrief={copiedBrief}
                        animateCopyQuestions={demoActive && demoAnimateCopy}
                      />
                    )}
                  </>
                )}
              </div>
            </section>
          </div>
        </div>

        <HowToUseSection />
      </main>

      <footer className="border-t border-[#E4DFD4] bg-white/60 py-4 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1320px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A5568]">
          <span>BriefReady — Clear briefs. No guessing.</span>
          <span>No accounts · No storage · Quote-verified briefs</span>
        </div>
      </footer>

      {demoActive && (
        <DemoControlBar
          currentStep={demoStep}
          isPlaying={demoPlaying}
          isCompleted={demoCompleted}
          speed={demoSpeed}
          onTogglePlay={() => setDemoPlaying((p) => !p)}
          onNext={() => {
            setDemoPlaying(false);
            enterDemoStep(Math.min(6, demoStep + 1), true);
          }}
          onBack={() => {
            setDemoPlaying(false);
            enterDemoStep(Math.max(1, demoStep - 1), true);
          }}
          onCycleSpeed={() =>
            setDemoSpeed((s) => (s === 1 ? 1.5 : s === 1.5 ? 2 : 1))
          }
          onExit={handleExitDemo}
          onTryOwn={handleTryOwnAfterDemo}
        />
      )}

      <PreviewModal isOpen={previewOpen} onClose={() => setPreviewOpen(false)} />
    </div>
  );
}
