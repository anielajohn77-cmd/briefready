export function HowToUseSection() {
  return (
    <section
      aria-labelledby="how-to-use-heading"
      className="mt-10 pt-8 border-t border-[#E4DFD4]"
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
            01. Paste &amp; Review
          </div>
          <h3 className="font-serif text-base font-semibold text-[#0F1B2D]">
            Separate facts from guesses
          </h3>
          <p className="text-xs sm:text-sm text-[#4A5568] leading-relaxed mt-1.5">
            Paste any client email or chat message and click <strong>Review request</strong>. BriefReady checks 8 universal brief fields and flags vague words or contradictions.
          </p>
        </div>

        <div className="bg-white border border-[#E4DFD4] rounded-xl p-4 sm:p-5">
          <div className="font-mono text-xs font-semibold text-[#1D4ED8] mb-1.5">
            02. Verify Quotes
          </div>
          <h3 className="font-serif text-base font-semibold text-[#0F1B2D]">
            Every claim links to exact words
          </h3>
          <p className="text-xs sm:text-sm text-[#4A5568] leading-relaxed mt-1.5">
            Our code-level Quote Verifier checks every quote against the original text. Unverified quotes are automatically downgraded to Missing, and gaps read “To be confirmed”.
          </p>
        </div>

        <div className="bg-white border border-[#E4DFD4] rounded-xl p-4 sm:p-5">
          <div className="font-mono text-xs font-semibold text-[#1D4ED8] mb-1.5">
            03. Ask &amp; Update to v2
          </div>
          <h3 className="font-serif text-base font-semibold text-[#0F1B2D]">
            Close gaps before starting work
          </h3>
          <p className="text-xs sm:text-sm text-[#4A5568] leading-relaxed mt-1.5">
            Copy the prioritised questions to send back. When your client replies, paste their answer in Reply update mode to generate Version 2 of your brief.
          </p>
        </div>
      </div>
    </section>
  );
}
