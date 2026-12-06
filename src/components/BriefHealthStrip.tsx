import { ShieldCheck } from 'lucide-react';
import type { AnalysisResult, ProjectType } from '../types/brief.ts';

interface BriefHealthStripProps {
  result: AnalysisResult | null;
  hasV2: boolean;
  activeVersion: 1 | 2;
  onSwitchVersion: (version: 1 | 2) => void;
}

const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  web: 'Website / Digital',
  design: 'Design / Branding',
  event: 'Event Planning',
  video: 'Video Production',
  translation: 'Translation',
  other: 'General Project',
};

export function BriefHealthStrip({
  result,
  hasV2,
  activeVersion,
  onSwitchVersion,
}: BriefHealthStripProps) {
  const confirmedCount = result ? result.confirmedUniversalCount : 0;
  const percentage = Math.round((confirmedCount / 8) * 100);
  const verifiedCount = result ? result.verification.verifiedCount : 0;
  const attemptedCount = result ? result.verification.attemptedCount : 0;
  const downgradedCount = result ? result.verification.downgradedCount : 0;

  return (
    <section
      aria-label="Brief health"
      className="bg-white border border-[#E4DFD4] rounded-xl px-4 py-3.5 sm:px-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-sm font-semibold text-[#0F1B2D] tabular-nums">
            {result
              ? `${confirmedCount} of 8 key fields confirmed`
              : '0 of 8 key fields confirmed'}
          </span>
          {result && (
            <>
              <span className="text-[#CBD5E1]" aria-hidden="true">
                ·
              </span>
              <span className="text-xs font-medium text-[#4A5568]">
                {PROJECT_TYPE_LABELS[result.projectType]}
              </span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {hasV2 && (
            <div
              role="group"
              aria-label="Switch brief version"
              className="inline-flex items-center p-0.5 bg-[#F4F0E8] border border-[#D8D1C5] rounded-lg"
            >
              <button
                type="button"
                onClick={() => onSwitchVersion(1)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                  activeVersion === 1
                    ? 'bg-white text-[#0F1B2D] shadow-xs'
                    : 'text-[#4A5568] hover:text-[#0F1B2D]'
                }`}
              >
                Version 1
              </button>
              <button
                type="button"
                onClick={() => onSwitchVersion(2)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                  activeVersion === 2
                    ? 'bg-white text-[#15803D] shadow-xs'
                    : 'text-[#4A5568] hover:text-[#0F1B2D]'
                }`}
              >
                Version 2
              </button>
            </div>
          )}

          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F1B2D] bg-[#F4F0E8] border border-[#E4DFD4] rounded-md px-2.5 py-1 tabular-nums">
            <ShieldCheck className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
            <span>
              Verified quotes: {verifiedCount} of {attemptedCount}
            </span>
            {downgradedCount > 0 && (
              <span className="text-[#B45309] ml-1">
                ({downgradedCount} unverified downgraded)
              </span>
            )}
          </div>
        </div>
      </div>

      <div
        className="mt-2.5 h-2 w-full bg-[#EFEAE0] rounded-full overflow-hidden"
        role="progressbar"
        aria-valuenow={confirmedCount}
        aria-valuemin={0}
        aria-valuemax={8}
        aria-label="Key fields confirmed"
      >
        <div
          className="h-full bg-[#1D4ED8] transition-all duration-300 ease-out rounded-full"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </section>
  );
}
