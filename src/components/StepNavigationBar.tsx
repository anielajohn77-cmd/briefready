interface StepNavigationBarProps {
  activeStep: 1 | 2 | 3;
  onJumpToStep: (step: 1 | 2 | 3) => void;
  hasResult: boolean;
}

const STEPS: { step: 1 | 2 | 3; title: string; subtitle: string }[] = [
  {
    step: 1,
    title: '1 Understand the request',
    subtitle: 'Clear, unclear, and missing points',
  },
  {
    step: 2,
    title: '2 Checklist',
    subtitle: 'Prioritised tasks & brief summary',
  },
  {
    step: 3,
    title: '3 Questions for the client',
    subtitle: 'Ready-to-send follow-up list',
  },
];

export function StepNavigationBar({
  activeStep,
  onJumpToStep,
  hasResult,
}: StepNavigationBarProps) {
  return (
    <nav
      aria-label="BriefReady workflow steps"
      className="grid grid-cols-1 md:grid-cols-3 gap-3"
    >
      {STEPS.map((item) => {
        const isActive = activeStep === item.step;
        return (
          <button
            key={item.step}
            type="button"
            onClick={() => onJumpToStep(item.step)}
            className={`text-left rounded-xl border px-4 py-3.5 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
              isActive
                ? 'bg-white border-[#1D4ED8] shadow-xs'
                : hasResult
                  ? 'bg-white border-[#E4DFD4] hover:border-[#C9C0B0]'
                  : 'bg-[#F4F0E8]/60 border-[#E4DFD4] hover:bg-white'
            }`}
          >
            <div
              className={`font-serif text-base sm:text-lg font-semibold ${
                isActive ? 'text-[#1D4ED8]' : 'text-[#0F1B2D]'
              }`}
            >
              {item.title}
            </div>
            <div className="text-xs sm:text-sm text-[#4A5568] mt-0.5">
              {item.subtitle}
            </div>
          </button>
        );
      })}
    </nav>
  );
}
