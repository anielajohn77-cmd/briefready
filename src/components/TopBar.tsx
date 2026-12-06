import { ChevronDown, Eye, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { SamplePreset } from '../types/brief.ts';

interface TopBarProps {
  samples: SamplePreset[];
  onSelectSample: (sample: SamplePreset) => void;
  onStartDemo: () => void;
  onOpenPreview: () => void;
  isDemoActive: boolean;
}

export function TopBar({
  samples,
  onSelectSample,
  onStartDemo,
  onOpenPreview,
  isDemoActive,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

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
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-sm font-medium text-[#0F1B2D] bg-white border border-[#D8D1C5] rounded-lg hover:bg-[#F4F0E8] transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              <span>Try a sample</span>
              <ChevronDown className="w-4 h-4 text-[#4A5568]" aria-hidden="true" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                aria-label="Sample client requests"
                className="absolute right-0 mt-2 w-64 bg-white border border-[#E4DFD4] rounded-lg shadow-lg py-1.5 z-40"
              >
                {samples.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onSelectSample(sample);
                      setMenuOpen(false);
                    }}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-[#F4F0E8] transition-colors focus:outline-none focus-visible:bg-[#F4F0E8]"
                  >
                    <div className="text-sm font-medium text-[#0F1B2D]">
                      {sample.label}
                    </div>
                    <div className="text-xs text-[#4A5568] mt-0.5 line-clamp-1">
                      {sample.text}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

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
