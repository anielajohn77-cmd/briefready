import { Eye, Play } from 'lucide-react';

interface TopBarProps {
  onStartDemo: () => void;
  onOpenPreview: () => void;
  isDemoActive: boolean;
}

export function TopBar({
  onStartDemo,
  onOpenPreview,
  isDemoActive,
}: TopBarProps) {
  return (
    <header className="border-b border-[#E4DFD4] bg-[#FBF9F5]/95 backdrop-blur-sm sticky top-0 z-30">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 min-w-0">
          <a
            href="#top"
            className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-[#0F1B2D] whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
          >
            BriefReady
          </a>
          <span className="text-sm text-[#4A5568] whitespace-nowrap">
            Clear briefs. No guessing.
          </span>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onStartDemo}
            disabled={isDemoActive}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-sm font-semibold text-[#0F1B2D] bg-[#F4F0E8] border border-[#D8D1C5] rounded-lg hover:bg-[#EAE3D5] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <Play className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
            <span>Demo</span>
          </button>

          <button
            type="button"
            onClick={onOpenPreview}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F1B2D]"
          >
            <Eye className="w-4 h-4" aria-hidden="true" />
            <span>Preview</span>
          </button>
        </div>
      </div>
    </header>
  );
}
