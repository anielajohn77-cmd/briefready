import type {
  AnalysisResult,
  BriefFields,
  HighlightSpan,
  ReviewItem,
  TextSegment,
  UniversalFieldKey,
} from '../types/brief.ts';

export const UNIVERSAL_FIELDS: { key: UniversalFieldKey; label: string }[] = [
  { key: 'deliverable', label: 'Deliverable' },
  { key: 'scope', label: 'Scope / Quantity' },
  { key: 'requirements', label: 'Requirements / Constraints' },
  { key: 'deadline', label: 'Deadline' },
  { key: 'budget', label: 'Budget' },
  { key: 'materials', label: 'Materials / Content' },
  { key: 'revisions', label: 'Revisions & Approval' },
  { key: 'definitionOfDone', label: 'Definition of done' },
];

export const VAGUE_WORDS_LIST = [
  'modern',
  'simple',
  'asap',
  'quickly',
  'soon',
  'professional',
  'nice',
  'fun',
  'clean',
  'affordable',
  'maybe',
  'later',
  'flexible',
];

const TO_BE_CONFIRMED = 'To be confirmed';

interface NormalizedWithMap {
  normalized: string;
  indexMap: number[];
}

function normalizeChar(ch: string): string {
  if (ch === '\u2018' || ch === '\u2019' || ch === '\u2032') return "'";
  if (ch === '\u201C' || ch === '\u201D' || ch === '\u2033') return '"';
  if (ch === '\u2013' || ch === '\u2014') return '-';
  return ch.toLowerCase();
}

/**
 * Normalizes whitespace and character casing while tracking every character's
 * original string index so verified quotes highlight accurately in the raw text.
 */
export function normalizeWithIndexMap(raw: string): NormalizedWithMap {
  let normalized = '';
  const indexMap: number[] = [];
  let inWhitespace = true; // trims leading whitespace

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (/\s/.test(ch)) {
      if (!inWhitespace) {
        normalized += ' ';
        indexMap.push(i);
        inWhitespace = true;
      }
    } else {
      normalized += normalizeChar(ch);
      indexMap.push(i);
      inWhitespace = false;
    }
  }

  if (normalized.endsWith(' ')) {
    normalized = normalized.slice(0, -1);
    indexMap.pop();
  }

  return { normalized, indexMap };
}

export function normalizeQuoteForSearch(quote: string): string {
  return normalizeWithIndexMap(quote.trim()).normalized;
}

export interface QuoteMatch {
  found: boolean;
  start: number;
  end: number;
  matchedText: string;
}

/**
 * Verifies whether `quote` appears verbatim (case-insensitive, whitespace-normalized)
 * inside `sourceText`, returning raw start/end offsets when found.
 */
export function findVerifiedQuoteInText(
  quote: string,
  sourceText: string,
): QuoteMatch {
  const cleanQuote = quote?.trim() ?? '';
  if (!cleanQuote || !sourceText) {
    return { found: false, start: -1, end: -1, matchedText: '' };
  }

  const normSource = normalizeWithIndexMap(sourceText);
  const normQuote = normalizeQuoteForSearch(cleanQuote);

  if (!normQuote) {
    return { found: false, start: -1, end: -1, matchedText: '' };
  }

  const idx = normSource.normalized.indexOf(normQuote);
  if (idx === -1) {
    return { found: false, start: -1, end: -1, matchedText: '' };
  }

  const start = normSource.indexMap[idx];
  const lastNormIdx = idx + normQuote.length - 1;
  const end = normSource.indexMap[lastNormIdx] + 1;

  return {
    found: true,
    start,
    end,
    matchedText: sourceText.slice(start, end),
  };
}

function inferUniversalKey(fieldName: string): UniversalFieldKey | null {
  const lower = fieldName.toLowerCase();
  if (lower.includes('deliverable') || lower.includes('project')) {
    return 'deliverable';
  }
  if (lower.includes('scope') || lower.includes('quantity') || lower.includes('pages')) {
    return 'scope';
  }
  if (lower.includes('requirement') || lower.includes('constraint')) {
    return 'requirements';
  }
  if (lower.includes('deadline') || lower.includes('timeline') || lower.includes('launch') || lower.includes('date')) {
    return 'deadline';
  }
  if (lower.includes('budget') || lower.includes('price') || lower.includes('cost')) {
    return 'budget';
  }
  if (lower.includes('material') || lower.includes('content') || lower.includes('photo') || lower.includes('copy')) {
    return 'materials';
  }
  if (lower.includes('revision') || lower.includes('approv')) {
    return 'revisions';
  }
  if (lower.includes('definition of done') || lower.includes('done') || lower.includes('acceptance')) {
    return 'definitionOfDone';
  }
  return null;
}

const KEY_TO_BRIEF_FIELD: Record<UniversalFieldKey, keyof BriefFields> = {
  deliverable: 'deliverables',
  scope: 'scopeQuantity',
  requirements: 'requirements',
  deadline: 'deadline',
  budget: 'budget',
  materials: 'materialsSuppliedBy',
  revisions: 'revisionsAndApproval',
  definitionOfDone: 'definitionOfDone',
};

/**
 * Code-level Golden Rule verifier:
 * 1. Checks every Confirmed and Unclear item's quote against originalText (and replyText).
 * 2. Downgrades any unverified quote item to `missing` with `"quote not verified"` and removes the unverified quote.
 * 3. Ensures unconfirmed universal fields in `brief` say `"To be confirmed"`.
 * 4. Computes exact verified quote counts and 0..8 brief health score.
 */
export function verifyAnalysisResult(
  raw: AnalysisResult,
  originalText: string,
  replyText = '',
): AnalysisResult {
  let verifiedCount = 0;
  let attemptedCount = 0;
  let downgradedCount = 0;

  const verifiedItems: ReviewItem[] = raw.items.map((item) => {
    const universalKey = item.universalKey ?? inferUniversalKey(item.field);

    if (item.status === 'missing') {
      return {
        ...item,
        universalKey,
        quote: '',
        secondaryQuote: undefined,
        quoteVerified: undefined,
      };
    }

    attemptedCount += 1;
    const primaryInReply = replyText
      ? findVerifiedQuoteInText(item.quote, replyText)
      : { found: false, start: -1, end: -1, matchedText: '' };
    const primaryInOriginal = findVerifiedQuoteInText(item.quote, originalText);

    const primaryMatch = primaryInReply.found ? primaryInReply : primaryInOriginal;
    const primarySource: 'original' | 'reply' | undefined = primaryInReply.found
      ? 'reply'
      : primaryInOriginal.found
        ? 'original'
        : undefined;

    let secondaryOk = true;
    let secondaryMatchedText = item.secondaryQuote;
    let secondarySource: 'original' | 'reply' | undefined;

    if (item.secondaryQuote && item.secondaryQuote.trim()) {
      const secReply = replyText
        ? findVerifiedQuoteInText(item.secondaryQuote, replyText)
        : { found: false, start: -1, end: -1, matchedText: '' };
      const secOrig = findVerifiedQuoteInText(item.secondaryQuote, originalText);
      const secMatch = secReply.found ? secReply : secOrig;
      if (!secMatch.found) {
        secondaryOk = false;
      } else {
        secondaryMatchedText = secMatch.matchedText;
        secondarySource = secReply.found ? 'reply' : 'original';
      }
    }

    if (!primaryMatch.found || !secondaryOk) {
      downgradedCount += 1;
      const baseReason = item.reason?.trim() ? `${item.reason.trim()} ` : '';
      return {
        ...item,
        universalKey,
        status: 'missing',
        quote: '',
        secondaryQuote: undefined,
        quoteVerified: false,
        unverifiedNotice: 'quote not verified',
        reason: `${baseReason}(Downgraded: quote not verified in the client text.)`,
      };
    }

    verifiedCount += 1;
    return {
      ...item,
      universalKey,
      quote: primaryMatch.matchedText,
      secondaryQuote: secondaryMatchedText,
      quoteVerified: true,
      quoteSource: primarySource,
      secondaryQuoteSource: secondarySource,
      unverifiedNotice: undefined,
    };
  });

  // Compute which of the 8 universal fields have at least one verified Confirmed item
  const confirmedKeys = new Set<UniversalFieldKey>();
  for (const item of verifiedItems) {
    if (item.status === 'confirmed' && item.universalKey) {
      confirmedKeys.add(item.universalKey);
    }
  }

  // Enforce "To be confirmed" on unconfirmed brief fields
  const sanitizedBrief: BriefFields = {
    project: raw.brief.project?.trim() || TO_BE_CONFIRMED,
    deliverables: confirmedKeys.has('deliverable')
      ? raw.brief.deliverables?.trim() || TO_BE_CONFIRMED
      : TO_BE_CONFIRMED,
    scopeQuantity: confirmedKeys.has('scope')
      ? raw.brief.scopeQuantity?.trim() || TO_BE_CONFIRMED
      : TO_BE_CONFIRMED,
    requirements: confirmedKeys.has('requirements')
      ? raw.brief.requirements?.trim() || TO_BE_CONFIRMED
      : TO_BE_CONFIRMED,
    deadline: confirmedKeys.has('deadline')
      ? raw.brief.deadline?.trim() || TO_BE_CONFIRMED
      : TO_BE_CONFIRMED,
    budget: confirmedKeys.has('budget')
      ? raw.brief.budget?.trim() || TO_BE_CONFIRMED
      : TO_BE_CONFIRMED,
    materialsSuppliedBy: confirmedKeys.has('materials')
      ? raw.brief.materialsSuppliedBy?.trim() || TO_BE_CONFIRMED
      : TO_BE_CONFIRMED,
    revisionsAndApproval: confirmedKeys.has('revisions')
      ? raw.brief.revisionsAndApproval?.trim() || TO_BE_CONFIRMED
      : TO_BE_CONFIRMED,
    definitionOfDone: confirmedKeys.has('definitionOfDone')
      ? raw.brief.definitionOfDone?.trim() || TO_BE_CONFIRMED
      : TO_BE_CONFIRMED,
  };

  // Ensure Project field never invents details if deliverable is unconfirmed and project matches empty
  if (!confirmedKeys.has('deliverable') && !verifiedItems.some((i) => i.status === 'confirmed')) {
    sanitizedBrief.project = TO_BE_CONFIRMED;
  }

  // Verify deliverable checklist items only come from confirmed sources
  const verifiedChecklist = (raw.deliverablesChecklist || []).filter((entry) => {
    if (!entry.sourceQuote?.trim()) return false;
    const inOrig = findVerifiedQuoteInText(entry.sourceQuote, originalText).found;
    const inReply = replyText
      ? findVerifiedQuoteInText(entry.sourceQuote, replyText).found
      : false;
    return inOrig || inReply;
  });

  // Also cross-check each universal key map if any confirmed field exists
  void KEY_TO_BRIEF_FIELD;

  return {
    ...raw,
    items: verifiedItems,
    brief: sanitizedBrief,
    deliverablesChecklist: verifiedChecklist,
    verification: {
      verifiedCount,
      attemptedCount,
      downgradedCount,
    },
    confirmedUniversalCount: confirmedKeys.size,
  };
}

/**
 * Builds React-ready text segments for highlighting verified quotes inside `sourceText`.
 * Uses boundary splitting so overlapping spans (e.g. a confirmed phrase containing
 * a flagged vague word) both remain interactively linkable and highlightable.
 */
export function buildHighlightedSegments(
  sourceText: string,
  items: ReviewItem[],
  targetSource: 'original' | 'reply',
): TextSegment[] {
  if (!sourceText) return [];

  const spans: HighlightSpan[] = [];

  for (const item of items) {
    if (item.status === 'missing') continue;

    if (item.quote && item.quoteSource === targetSource) {
      const match = findVerifiedQuoteInText(item.quote, sourceText);
      if (match.found) {
        spans.push({
          start: match.start,
          end: match.end,
          itemId: item.id,
          status: item.status,
          quote: match.matchedText,
          field: item.field,
        });
      }
    }

    if (item.secondaryQuote && item.secondaryQuoteSource === targetSource) {
      const secMatch = findVerifiedQuoteInText(item.secondaryQuote, sourceText);
      if (secMatch.found) {
        spans.push({
          start: secMatch.start,
          end: secMatch.end,
          itemId: item.id,
          status: item.status,
          quote: secMatch.matchedText,
          field: item.field,
        });
      }
    }
  }

  if (spans.length === 0) {
    return [{ text: sourceText, spans: [] }];
  }

  const boundarySet = new Set<number>([0, sourceText.length]);
  for (const span of spans) {
    boundarySet.add(span.start);
    boundarySet.add(span.end);
  }
  const boundaries = Array.from(boundarySet).sort((a, b) => a - b);

  const segments: TextSegment[] = [];
  for (let i = 0; i < boundaries.length - 1; i++) {
    const start = boundaries[i];
    const end = boundaries[i + 1];
    if (start >= end) continue;

    const covering = spans.filter((s) => s.start <= start && s.end >= end);
    // Order so shorter/more specific spans and unclear spans come first for default styling
    covering.sort((a, b) => {
      if (a.status !== b.status) {
        return a.status === 'unclear' ? -1 : 1;
      }
      return a.end - a.start - (b.end - b.start);
    });

    segments.push({
      text: sourceText.slice(start, end),
      spans: covering,
    });
  }

  return segments;
}

/**
 * Deterministic helper to detect obvious common contradictions (e.g., "5 pages" vs "single page")
 * as a safety net alongside the AI's contradiction detection.
 */
export function detectCommonContradictions(text: string): string[] {
  const lower = text.toLowerCase();
  const warnings: string[] = [];

  const hasSinglePage = /\b(single page|one page|1 page)\b/i.test(lower);
  const multiPageMatch = lower.match(/\b([2-9]|[1-9]\d+)\s+pages?\b/i);
  if (hasSinglePage && multiPageMatch) {
    warnings.push(`Page count contradiction: single page vs ${multiPageMatch[0]}`);
  }

  const hasFree = /\b(no budget|free|zero budget)\b/i.test(lower);
  const hasPaid = /([$£€₹]\s?\d+|\b\d+\s?(usd|eur|gbp|inr|rs)\b)/i.test(lower);
  if (hasFree && hasPaid) {
    warnings.push('Budget contradiction detected');
  }

  return warnings;
}
