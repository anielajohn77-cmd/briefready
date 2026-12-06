import { useCallback, useEffect, useRef, useState } from 'react';
import { BriefHealthStrip } from './components/BriefHealthStrip.tsx';
import { ChecklistSection } from './components/ChecklistSection.tsx';
import { DemoControlBar } from './components/DemoControlBar.tsx';
import { HowToUseSection } from './components/HowToUseSection.tsx';
import { PreviewModal } from './components/PreviewModal.tsx';
import { QuestionsSection } from './components/QuestionsSection.tsx';
import { ReplyUpdateSection } from './components/ReplyUpdateSection.tsx';
import { StepNavigationBar } from './components/StepNavigationBar.tsx';
import { TopBar } from './components/TopBar.tsx';
import { MAX_REQUEST_CHARS, UnderstandSection } from './components/UnderstandSection.tsx';
import {
  DEMO_REQUEST_TEXT,
  DEMO_RESULT_V1,
  SAMPLE_PRESETS,
} from './data/samplesAndScripts.ts';
import type {
  AnalysisResult,
  BriefFields,
  ChecklistItem,
  QuestionItem,
  SamplePreset,
} from './types/brief.ts';
import { verifyAnalysisResult } from './utils/quoteVerifier.ts';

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

function formatChecklistForCopy(checklist: ChecklistItem[], version: number): string {
  const groups: { key: ChecklistItem['group']; heading: string }[] = [
    { key: 'must_have', heading: 'Must have (Clear)' },
    { key: 'needs_confirmation', heading: 'Needs confirmation' },
    { key: 'still_to_decide', heading: 'Still to decide' },
  ];

  const lines = [`PROJECT CHECKLIST (Version ${version})`, ''];
  for (const g of groups) {
    const items = checklist.filter((c) => c.group === g.key);
    if (items.length === 0) continue;
    lines.push(`${g.heading}:`);
    for (const item of items) {
      lines.push(`- [${item.checked ? 'x' : ' '}] ${item.text}`);
    }
    lines.push('');
  }
  return lines.join('\n').trim();
}

function formatBriefForCopy(brief: BriefFields, version: number): string {
  return [
    `PROJECT BRIEF (Version ${version})`,
    `Generated with BriefReady — Clear briefs. No guessing.`,
    '',
    `Project: ${brief.project}`,
    `Deliverables: ${brief.deliverables}`,
    `Scope: ${brief.scope}`,
    `Requirements: ${brief.requirements}`,
    `Deadline: ${brief.deadline}`,
    `Budget: ${brief.budget}`,
    `Materials supplied by: ${brief.materialsSuppliedBy}`,
    `Revisions and approval: ${brief.revisionsAndApproval}`,
    `Definition of done: ${brief.definitionOfDone}`,
  ].join('\n');
}

function formatQuestionsForCopy(questions: QuestionItem[]): string {
  const selected = questions.filter((q) => q.included);
  const labelMap: Record<1 | 2 | 3, string> = {
    1: 'Ask first',
    2: 'Ask next',
    3: 'Nice to know',
  };
  return selected
    .map(
      (q, idx) =>
        `${idx + 1}. [${labelMap[q.priority]} · ${q.resolvesField}] ${q.question}`,
    )
    .join('\n');
}

function formatClientMessageForCopy(questions: QuestionItem[]): string {
  const selected = questions.filter((q) => q.included);
  const lines = [
    'Hi there,',
    '',
    'Thanks for sending over your project details! Before I put together a clear plan and quote, could you help confirm a few quick points?',
    '',
  ];
  selected.forEach((q, idx) => {
    lines.push(`${idx + 1}. ${q.question}`);
  });
  lines.push('', 'Thanks so much,', '');
  return lines.join('\n');
}

export default function App() {
  const [requestText, setRequestText] = useState('');
  const [replyText, setReplyText] = useState('');

  // Store Version 1 and Version 2 separately so the user can switch cleanly
  const [resultV1, setResultV1] = useState<AnalysisResult | null>(null);
  const [resultV2, setResultV2] = useState<AnalysisResult | null>(null);
  const [activeVersion, setActiveVersion] = useState<1 | 2>(1);

  const [editableBrief, setEditableBrief] = useState<BriefFields | null>(null);
  const [editableChecklist, setEditableChecklist] = useState<ChecklistItem[]>([]);
  const [editableQuestions, setEditableQuestions] = useState<QuestionItem[]>([]);

  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);
  const [isLoading, setIsLoading] = useState(false);
  const [isEditingOriginal, setIsEditingOriginal] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeItemId, setActiveItemId] = useState<string | null>(null);

  const [copiedChecklist, setCopiedChecklist] = useState(false);
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [copiedQuestions, setCopiedQuestions] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);

  const [previewOpen, setPreviewOpen] = useState(false);

  // Offline Demo walkthrough state
  const [demoActive, setDemoActive] = useState(false);
  const [demoStep, setDemoStep] = useState(1);
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [demoCompleted, setDemoCompleted] = useState(false);
  const [demoSpeed, setDemoSpeed] = useState<1 | 1.5 | 2>(1);
  const [demoAnimateCopy, setDemoAnimateCopy] = useState(false);

  const copyTimeoutRef = useRef<number | null>(null);

  const displayedResult = activeVersion === 2 && resultV2 ? resultV2 : resultV1;

  const loadEditableState = useCallback((res: AnalysisResult) => {
    setEditableBrief({ ...res.brief });
    setEditableChecklist(res.checklist.map((c) => ({ ...c })));
    setEditableQuestions(res.questions.map((q) => ({ ...q })));
    setIsEditingOriginal(false);
    setActiveItemId(null);
  }, []);

  const handleSwitchVersion = useCallback(
    (ver: 1 | 2) => {
      if (ver === 2 && resultV2) {
        setActiveVersion(2);
        loadEditableState(resultV2);
      } else if (ver === 1 && resultV1) {
        setActiveVersion(1);
        loadEditableState(resultV1);
      }
    },
    [resultV1, resultV2, loadEditableState],
  );

  const jumpToSection = useCallback((step: 1 | 2 | 3) => {
    setActiveStep(step);
    const idMap: Record<1 | 2 | 3, string> = {
      1: 'section-understand',
      2: 'section-checklist',
      3: 'section-questions',
    };
    document.getElementById(idMap[step])?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }, []);

  const handleClear = useCallback(() => {
    setRequestText('');
    setReplyText('');
    setResultV1(null);
    setResultV2(null);
    setActiveVersion(1);
    setEditableBrief(null);
    setEditableChecklist([]);
    setEditableQuestions([]);
    setErrorMessage(null);
    setActiveItemId(null);
    setIsEditingOriginal(true);
    setActiveStep(1);
  }, []);

  const handleSelectSample = useCallback(
    (sample: SamplePreset) => {
      if (demoActive) {
        setDemoActive(false);
        setDemoPlaying(false);
        setDemoCompleted(false);
        setDemoAnimateCopy(false);
      }
      setRequestText(sample.text);
      setReplyText('');
      setResultV1(null);
      setResultV2(null);
      setActiveVersion(1);
      setEditableBrief(null);
      setEditableChecklist([]);
      setEditableQuestions([]);
      setErrorMessage(null);
      setIsEditingOriginal(true);
      setActiveStep(1);
    },
    [demoActive],
  );

  const runAnalysis = useCallback(
    async (withReply: boolean) => {
      const trimmedReq = requestText.trim();
      const trimmedReply = replyText.trim();

      if (!trimmedReq) {
        setErrorMessage('Paste a client request first, or choose one of the samples.');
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
            previousVersion: withReply ? 1 : 1,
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

        const verified = verifyAnalysisResult(
          data as AnalysisResult,
          trimmedReq,
          withReply ? trimmedReply : '',
        );

        if (withReply) {
          const v2: AnalysisResult = { ...verified, version: 2 };
          setResultV2(v2);
          setActiveVersion(2);
          loadEditableState(v2);
          document.getElementById('section-understand')?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        } else {
          const v1: AnalysisResult = { ...verified, version: 1 };
          setResultV1(v1);
          setResultV2(null);
          setActiveVersion(1);
          loadEditableState(v1);
        }
      } catch {
        setErrorMessage(
          'Network error while reaching the review service. Please retry or try the offline Demo.',
        );
      } finally {
        setIsLoading(false);
      }
    },
    [requestText, replyText, loadEditableState],
  );

  const triggerCopiedFlag = (setter: (val: boolean) => void) => {
    setter(true);
    if (copyTimeoutRef.current) window.clearTimeout(copyTimeoutRef.current);
    copyTimeoutRef.current = window.setTimeout(() => setter(false), 2200);
  };

  const handleCopyChecklist = useCallback(async () => {
    if (!displayedResult) return;
    await copyTextToClipboard(
      formatChecklistForCopy(editableChecklist, displayedResult.version),
    );
    triggerCopiedFlag(setCopiedChecklist);
  }, [editableChecklist, displayedResult]);

  const handleCopyBrief = useCallback(async () => {
    if (!editableBrief || !displayedResult) return;
    await copyTextToClipboard(
      formatBriefForCopy(editableBrief, displayedResult.version),
    );
    triggerCopiedFlag(setCopiedBrief);
  }, [editableBrief, displayedResult]);

  const handleCopyAllQuestions = useCallback(async () => {
    if (editableQuestions.length === 0) return;
    await copyTextToClipboard(formatQuestionsForCopy(editableQuestions));
    triggerCopiedFlag(setCopiedQuestions);
  }, [editableQuestions]);

  const handleCopyClientMessage = useCallback(async () => {
    if (editableQuestions.length === 0) return;
    await copyTextToClipboard(formatClientMessageForCopy(editableQuestions));
    triggerCopiedFlag(setCopiedMessage);
  }, [editableQuestions]);

  // Demo mode controller (offline, whole-point top-to-bottom flow)
  const enterDemoStep = useCallback(
    (step: number, immediate = false) => {
      setDemoStep(step);
      setErrorMessage(null);

      if (step === 1) {
        setResultV1(null);
        setResultV2(null);
        setActiveVersion(1);
        setEditableBrief(null);
        setEditableChecklist([]);
        setEditableQuestions([]);
        setIsEditingOriginal(true);
        setActiveStep(1);
        setDemoAnimateCopy(false);
        setCopiedMessage(false);
        setDemoCompleted(false);
        setRequestText(immediate ? DEMO_REQUEST_TEXT : '');
        document.getElementById('section-understand')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      } else if (step === 2) {
        setRequestText(DEMO_REQUEST_TEXT);
        setResultV1(DEMO_RESULT_V1);
        setResultV2(null);
        setActiveVersion(1);
        loadEditableState(DEMO_RESULT_V1);
        setActiveStep(1);
        setDemoAnimateCopy(false);
        setCopiedMessage(false);
        setDemoCompleted(false);
        document.getElementById('section-understand')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      } else if (step === 3) {
        setRequestText(DEMO_REQUEST_TEXT);
        setResultV1(DEMO_RESULT_V1);
        setResultV2(null);
        setActiveVersion(1);
        loadEditableState(DEMO_RESULT_V1);
        setActiveStep(1);
        setDemoAnimateCopy(false);
        setCopiedMessage(false);
        setDemoCompleted(false);
      } else if (step === 4) {
        setRequestText(DEMO_REQUEST_TEXT);
        setResultV1(DEMO_RESULT_V1);
        setResultV2(null);
        setActiveVersion(1);
        loadEditableState(DEMO_RESULT_V1);
        setActiveStep(2);
        setDemoAnimateCopy(false);
        setCopiedMessage(false);
        setDemoCompleted(false);
        document.getElementById('section-checklist')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      } else if (step === 5) {
        setRequestText(DEMO_REQUEST_TEXT);
        setResultV1(DEMO_RESULT_V1);
        setResultV2(null);
        setActiveVersion(1);
        loadEditableState(DEMO_RESULT_V1);
        setActiveStep(3);
        setDemoAnimateCopy(false);
        setCopiedMessage(false);
        setDemoCompleted(false);
        document.getElementById('section-questions')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      } else if (step === 6) {
        setRequestText(DEMO_REQUEST_TEXT);
        setResultV1(DEMO_RESULT_V1);
        setResultV2(null);
        setActiveVersion(1);
        loadEditableState(DEMO_RESULT_V1);
        setActiveStep(3);
        setDemoAnimateCopy(true);
        setCopiedMessage(true);
        document.getElementById('section-questions')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }
    },
    [loadEditableState],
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
    setDemoAnimateCopy(false);
    setCopiedMessage(false);
  }, []);

  const handleTryOwnAfterDemo = useCallback(() => {
    handleExitDemo();
    handleClear();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [handleExitDemo, handleClear]);

  useEffect(() => {
    if (!demoActive || !demoPlaying) return;

    const factor = 1 / demoSpeed;

    if (demoStep === 1) {
      if (requestText.length < DEMO_REQUEST_TEXT.length) {
        const timer = window.setTimeout(() => {
          const chunk = Math.min(requestText.length + 4, DEMO_REQUEST_TEXT.length);
          setRequestText(DEMO_REQUEST_TEXT.slice(0, chunk));
        }, Math.max(12, Math.round(28 * factor)));
        return () => window.clearTimeout(timer);
      }
      const advance = window.setTimeout(() => enterDemoStep(2, false), Math.round(700 * factor));
      return () => window.clearTimeout(advance);
    }

    if (demoStep === 2) {
      const advance = window.setTimeout(() => enterDemoStep(3, false), Math.round(1800 * factor));
      return () => window.clearTimeout(advance);
    }

    if (demoStep === 3) {
      const advance = window.setTimeout(() => enterDemoStep(4, false), Math.round(2500 * factor));
      return () => window.clearTimeout(advance);
    }

    if (demoStep === 4) {
      const advance = window.setTimeout(() => enterDemoStep(5, false), Math.round(2500 * factor));
      return () => window.clearTimeout(advance);
    }

    if (demoStep === 5) {
      const advance = window.setTimeout(() => enterDemoStep(6, false), Math.round(2200 * factor));
      return () => window.clearTimeout(advance);
    }

    if (demoStep === 6) {
      const finish = window.setTimeout(() => {
        setDemoPlaying(false);
        setDemoCompleted(true);
      }, Math.round(1400 * factor));
      return () => window.clearTimeout(finish);
    }
  }, [demoActive, demoPlaying, demoStep, demoSpeed, requestText, enterDemoStep]);

  return (
    <div id="top" className="min-h-screen bg-[#FBF9F5] text-[#0F1B2D] flex flex-col">
      <TopBar
        onStartDemo={handleStartDemo}
        onOpenPreview={() => setPreviewOpen(true)}
        isDemoActive={demoActive}
      />

      <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 space-y-8">
        {/* Editorial Intro */}
        <div className="max-w-3xl">
          <h1 className="font-serif text-2xl sm:text-4xl font-semibold tracking-tight text-[#0F1B2D] [text-wrap:balance]">
            Turn messy client messages into clear, quote-backed project briefs.
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#4A5568]">
            Every clear point cites the client’s exact words. Every open gap stays “To be confirmed”.
          </p>
        </div>

        {/* Three Large Numbered Steps + Brief Health */}
        <div className="space-y-4">
          <StepNavigationBar
            activeStep={activeStep}
            onJumpToStep={jumpToSection}
            hasResult={Boolean(displayedResult)}
          />
          <BriefHealthStrip
            result={displayedResult}
            hasV2={Boolean(resultV2)}
            activeVersion={activeVersion}
            onSwitchVersion={handleSwitchVersion}
          />
        </div>

        {/* Section 1: Understand the request */}
        <UnderstandSection
          requestText={requestText}
          onChangeRequestText={setRequestText}
          replyText={replyText}
          result={displayedResult}
          samples={SAMPLE_PRESETS}
          onSelectSample={handleSelectSample}
          isLoading={isLoading}
          isEditingOriginal={isEditingOriginal}
          onToggleEditOriginal={setIsEditingOriginal}
          onReview={() => runAnalysis(false)}
          onClear={handleClear}
          errorMessage={errorMessage}
          onStartDemo={handleStartDemo}
          activeItemId={activeItemId}
          onHoverItem={setActiveItemId}
          onSelectQuote={(id) => {
            setActiveItemId(id);
            setActiveStep(1);
          }}
          isDemoActive={demoActive}
          showHighlightsInDemo={demoActive && demoStep >= 2}
          showListsInDemo={demoActive && demoStep >= 3}
        />

        {/* Section 2: Checklist */}
        <ChecklistSection
          checklist={editableChecklist}
          brief={editableBrief}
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
          onChangeBriefField={(key, val) =>
            setEditableBrief((prev) => (prev ? { ...prev, [key]: val } : prev))
          }
          onCopyChecklist={handleCopyChecklist}
          onCopyBrief={handleCopyBrief}
          copiedChecklist={copiedChecklist}
          copiedBrief={copiedBrief}
          highlightSection={demoActive && demoStep === 4}
        />

        {/* Section 3: Questions for the client */}
        <QuestionsSection
          questions={editableQuestions}
          hasResult={Boolean(displayedResult)}
          onToggleInclude={(id) =>
            setEditableQuestions((prev) =>
              prev.map((q) => (q.id === id ? { ...q, included: !q.included } : q)),
            )
          }
          onChangeQuestion={(id, value) =>
            setEditableQuestions((prev) =>
              prev.map((q) => (q.id === id ? { ...q, question: value } : q)),
            )
          }
          onCopyAllQuestions={handleCopyAllQuestions}
          onCopyClientMessage={handleCopyClientMessage}
          copiedQuestions={copiedQuestions}
          copiedMessage={copiedMessage}
          animateCopyMessage={demoActive && demoAnimateCopy}
          highlightSection={demoActive && (demoStep === 5 || demoStep === 6)}
        />

        {/* Section 4: Got a reply? Update the brief */}
        {displayedResult && !demoActive && (
          <ReplyUpdateSection
            replyText={replyText}
            onChangeReplyText={setReplyText}
            onReplyUpdate={() => runAnalysis(true)}
            isLoading={isLoading}
            whatChanged={displayedResult.whatChanged}
            currentVersion={displayedResult.version}
            hasV2={Boolean(resultV2)}
            activeVersion={activeVersion}
            onSwitchVersion={handleSwitchVersion}
          />
        )}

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
