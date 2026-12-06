export function HowToUseSection() {
  return (
    <section
      aria-labelledby="how-to-use-heading"
      className="mt-8 pt-8 border-t border-[#E4DFD4]"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 mb-5">
        <div>
          <h2
            id="how-to-use-heading"
            className="font-serif text-xl font-semibold text-[#0F1B2D]"
          >
            How to use BriefReady
          </h2>
          <p className="text-sm text-[#4A5568] mt-1">
            Built around one rule: never present an assumption as a client fact.
          </p>
        </div>
        <span className="text-xs text-[#4A5568]">
          Nothing is saved · Works for websites, logos, events, video, and translation
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E4DFD4] rounded-xl p-4 sm:p-5">
          <div className="font-mono text-xs font-semibold text-[#1D4ED8] mb-1.5">
            01. Understand the request
          </div>
          <h3 className="font-serif text-base font-semibold text-[#0F1B2D]">
            Whole points, verified quotes
          </h3>
          <p className="text-xs sm:text-sm text-[#4A5568] leading-relaxed mt-1.5">
            Paste any client message and click <strong>Review request</strong>. BriefReady groups complete points into Clear, Unclear, and Missing—and verifies every 3+ word quote against the original text.
          </p>
        </div>

        <div className="bg-white border border-[#E4DFD4] rounded-xl p-4 sm:p-5">
          <div className="font-mono text-xs font-semibold text-[#1D4ED8] mb-1.5">
            02. Checklist &amp; Brief
          </div>
          <h3 className="font-serif text-base font-semibold text-[#0F1B2D]">
            Separate facts from open decisions
          </h3>
          <p className="text-xs sm:text-sm text-[#4A5568] leading-relaxed mt-1.5">
            Must-have tasks reflect only Clear points. Unclear and Missing items stay marked “To be confirmed” until your client answers.
          </p>
        </div>

        <div className="bg-white border border-[#E4DFD4] rounded-xl p-4 sm:p-5">
          <div className="font-mono text-xs font-semibold text-[#1D4ED8] mb-1.5">
            03. Questions &amp; Reply Update
          </div>
          <h3 className="font-serif text-base font-semibold text-[#0F1B2D]">
            Close gaps before work begins
          </h3>
          <p className="text-xs sm:text-sm text-[#4A5568] leading-relaxed mt-1.5">
            Select the questions to send as a polite client message. When they reply, paste their answer at the bottom to create Version 2.
          </p>
        </div>
      </div>
    </section>
  );
}
