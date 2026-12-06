export type ReviewStatus = 'confirmed' | 'unclear' | 'missing';

export type ProjectType =
  | 'web'
  | 'design'
  | 'event'
  | 'video'
  | 'translation'
  | 'other';

export type UniversalFieldKey =
  | 'deliverable'
  | 'scope'
  | 'requirements'
  | 'deadline'
  | 'budget'
  | 'materials'
  | 'revisions'
  | 'definitionOfDone';

export interface ReviewItem {
  id: string;
  field: string;
  universalKey?: UniversalFieldKey | null;
  status: ReviewStatus;
  quote: string;
  secondaryQuote?: string;
  reason: string;
  isContradiction?: boolean;
  isVagueWord?: boolean;
  quoteVerified?: boolean;
  quoteSource?: 'original' | 'reply';
  secondaryQuoteSource?: 'original' | 'reply';
  unverifiedNotice?: string;
}

export interface BriefFields {
  project: string;
  deliverables: string;
  scopeQuantity: string;
  requirements: string;
  deadline: string;
  budget: string;
  materialsSuppliedBy: string;
  revisionsAndApproval: string;
  definitionOfDone: string;
}

export interface DeliverableChecklistItem {
  id: string;
  text: string;
  checked: boolean;
  sourceQuote: string;
}

export interface QuestionItem {
  id: string;
  priority: 1 | 2 | 3;
  question: string;
  resolvesField: string;
  isProjectTypeSpecific?: boolean;
}

export interface ChangeLogItem {
  field: string;
  from: ReviewStatus;
  to: ReviewStatus;
  summary: string;
}

export interface VerificationSummary {
  verifiedCount: number;
  attemptedCount: number;
  downgradedCount: number;
}

export interface AnalysisResult {
  version: number;
  projectType: ProjectType;
  languageNote?: string;
  items: ReviewItem[];
  brief: BriefFields;
  deliverablesChecklist: DeliverableChecklistItem[];
  questions: QuestionItem[];
  whatChanged?: ChangeLogItem[];
  verification: VerificationSummary;
  confirmedUniversalCount: number;
  vagueWordsFound: string[];
  contradictionsFound: boolean;
  nonAssumptions?: string[];
}

export interface SamplePreset {
  id: string;
  label: string;
  category: string;
  text: string;
}

export interface HighlightSpan {
  start: number;
  end: number;
  itemId: string;
  status: 'confirmed' | 'unclear';
  quote: string;
  field: string;
}

export interface TextSegment {
  text: string;
  spans: HighlightSpan[];
}
