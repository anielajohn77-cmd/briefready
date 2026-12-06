import type { AnalysisResult, SamplePreset } from '../types/brief.ts';
import { verifyAnalysisResult } from '../utils/quoteVerifier.ts';

export const DEMO_REQUEST_TEXT =
  'Hi, I need a modern website for my bakery, quickly. It should have a menu page and a contact page, and maybe online ordering. I will send the photos later. I want it simple and professional. Launch before 1 November.';

export const PREVIEW_CLIENT_REPLY =
  'Yes to online ordering, cash on delivery only. Photos by 20 October. Budget is Rs 25,000. Two revision rounds. Modern means clean, like the sites I will send. I will approve the final site myself.';

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'sample-website',
    label: 'Website — Bakery site',
    category: 'Website',
    text: DEMO_REQUEST_TEXT,
  },
  {
    id: 'sample-logo',
    label: 'Logo — Coffee roastery',
    category: 'Logo & Identity',
    text: 'Hey! Looking for a clean, timeless logo for my small-batch coffee roastery "Copper & Bean". We need it for coffee bags and Instagram, maybe some sticker labels later. Needs to look fun yet professional and work in black and white. Would love initial concepts soon so we can launch next month. Let me know roughly what this costs!',
  },
  {
    id: 'sample-party',
    label: 'Birthday party — 40th dinner',
    category: 'Event Planning',
    text: "Hi, we're planning my husband's 40th birthday party for around 45 guests on Saturday 14 November. Looking for someone to handle venue styling, dinner catering coordination, and a jazz trio. Keep the vibe warm and relaxed—not too formal. We have a tentative venue in mind in Austin, or maybe our backyard. Budget is flexible depending on menu options. Can you help pull this together ASAP?",
  },
];

const RAW_DEMO_RESULT_V1: AnalysisResult = {
  version: 1,
  projectType: 'web',
  items: [
    {
      id: 'demo-1',
      field: 'Deliverable',
      universalKey: 'deliverable',
      status: 'confirmed',
      quote: 'a modern website for my bakery',
      reason: 'Explicitly requests a website for the client’s bakery ("modern" is flagged separately as unclear).',
    },
    {
      id: 'demo-2',
      field: 'Scope / Quantity',
      universalKey: 'scope',
      status: 'confirmed',
      quote: 'a menu page and a contact page',
      reason: 'Two specific pages are explicitly named in the request.',
    },
    {
      id: 'demo-3',
      field: 'Materials / Content',
      universalKey: 'materials',
      status: 'confirmed',
      quote: 'I will send the photos later',
      reason: 'Client confirms they will supply the bakery photos (exact arrival date is still unclear).',
    },
    {
      id: 'demo-4',
      field: 'Deadline',
      universalKey: 'deadline',
      status: 'confirmed',
      quote: 'before 1 November',
      reason: 'Target launch window is stated explicitly as before 1 November.',
    },
    {
      id: 'demo-5',
      field: 'Vague styling: "modern"',
      universalKey: null,
      status: 'unclear',
      quote: 'modern',
      reason: 'Subjective visual term—needs concrete reference sites to avoid guesswork.',
      isVagueWord: true,
    },
    {
      id: 'demo-6',
      field: 'Vague timeline: "quickly"',
      universalKey: null,
      status: 'unclear',
      quote: 'quickly',
      reason: 'Urgency is expressed without specifying milestone dates or turnaround expectations.',
      isVagueWord: true,
    },
    {
      id: 'demo-7',
      field: 'Tentative feature',
      universalKey: null,
      status: 'unclear',
      quote: 'maybe online ordering',
      reason: '"maybe" leaves e-commerce scope, checkout flow, and payment handling undecided.',
      isVagueWord: true,
    },
    {
      id: 'demo-8',
      field: 'Vague tone: "simple and professional"',
      universalKey: null,
      status: 'unclear',
      quote: 'simple and professional',
      reason: 'Broad adjectives with many interpretations across layout, typography, and polish.',
      isVagueWord: true,
    },
    {
      id: 'demo-9',
      field: 'Unclear timing: "later"',
      universalKey: null,
      status: 'unclear',
      quote: 'later',
      reason: 'No specific handoff date for when photos will arrive before the 1 November launch.',
      isVagueWord: true,
    },
    {
      id: 'demo-10',
      field: 'Budget',
      universalKey: 'budget',
      status: 'missing',
      quote: '',
      reason: 'No budget figure, range, or payment terms mentioned.',
    },
    {
      id: 'demo-11',
      field: 'Revisions & Approval',
      universalKey: 'revisions',
      status: 'missing',
      quote: '',
      reason: 'Number of revision rounds and who signs off on the final site are not stated.',
    },
    {
      id: 'demo-12',
      field: 'Menu copy & prices',
      universalKey: null,
      status: 'missing',
      quote: '',
      reason: 'Not stated who writes the menu text, descriptions, and item prices.',
    },
    {
      id: 'demo-13',
      field: 'Requirements / Constraints (Hosting & domain)',
      universalKey: 'requirements',
      status: 'missing',
      quote: '',
      reason: 'Hosting provider, domain ownership, and technical requirements are not mentioned.',
    },
    {
      id: 'demo-14',
      field: 'Definition of done',
      universalKey: 'definitionOfDone',
      status: 'missing',
      quote: '',
      reason: 'No acceptance criteria specified for final sign-off and launch.',
    },
  ],
  brief: {
    project: 'Bakery website',
    deliverables: 'Website for the client’s bakery ("a modern website for my bakery")',
    scopeQuantity: 'Menu page and contact page (online ordering unconfirmed)',
    requirements: 'To be confirmed',
    deadline: 'Launch before 1 November',
    budget: 'To be confirmed',
    materialsSuppliedBy: 'Client will supply photos (arrival date and menu copy/prices to be confirmed)',
    revisionsAndApproval: 'To be confirmed',
    definitionOfDone: 'To be confirmed',
  },
  deliverablesChecklist: [
    {
      id: 'demo-del-1',
      text: 'Bakery website design & build',
      checked: false,
      sourceQuote: 'a modern website for my bakery',
    },
    {
      id: 'demo-del-2',
      text: 'Menu page',
      checked: false,
      sourceQuote: 'a menu page',
    },
    {
      id: 'demo-del-3',
      text: 'Contact page',
      checked: false,
      sourceQuote: 'a contact page',
    },
  ],
  questions: [
    {
      id: 'demo-q-1',
      priority: 1,
      question: 'Is online ordering required? If yes, how will payments work?',
      resolvesField: 'Scope & Payment requirements',
      isProjectTypeSpecific: true,
    },
    {
      id: 'demo-q-2',
      priority: 1,
      question: 'What exact date counts as "before 1 November", and who approves the final site?',
      resolvesField: 'Deadline & Approval',
    },
    {
      id: 'demo-q-3',
      priority: 2,
      question: 'What does "modern" and "simple" look like? Can you share 2 or 3 example sites?',
      resolvesField: 'Visual direction',
    },
    {
      id: 'demo-q-4',
      priority: 2,
      question: 'By what date will the photos arrive, and who writes the menu text and prices?',
      resolvesField: 'Materials / Content',
    },
    {
      id: 'demo-q-5',
      priority: 2,
      question: 'What is the budget?',
      resolvesField: 'Budget',
    },
    {
      id: 'demo-q-6',
      priority: 3,
      question: 'How many revision rounds are included?',
      resolvesField: 'Revisions & Approval',
    },
  ],
  verification: { verifiedCount: 9, attemptedCount: 9, downgradedCount: 0 },
  confirmedUniversalCount: 4,
  vagueWordsFound: ['modern', 'quickly', 'maybe', 'simple', 'professional', 'later'],
  contradictionsFound: false,
  nonAssumptions: [
    'Did NOT assume online ordering is included in the quote or build.',
    'Did NOT assume credit-card / Stripe integration before asking about payments.',
    'Did NOT invent a budget or hourly estimate.',
    'Did NOT assume who writes the bakery menu copy and prices.',
    'Did NOT assume the client already owns a domain or hosting account.',
    'Did NOT invent a revision limit (e.g. "2 rounds") or pick an arbitrary launch day.',
  ],
};

export const DEMO_RESULT_V1: AnalysisResult = verifyAnalysisResult(
  RAW_DEMO_RESULT_V1,
  DEMO_REQUEST_TEXT,
);

const RAW_PREVIEW_RESULT_V2: AnalysisResult = {
  version: 2,
  projectType: 'web',
  items: [
    {
      id: 'prev-1',
      field: 'Deliverable',
      universalKey: 'deliverable',
      status: 'confirmed',
      quote: 'a modern website for my bakery',
      reason: 'Confirmed bakery website deliverable from the initial request.',
    },
    {
      id: 'prev-2',
      field: 'Scope / Quantity',
      universalKey: 'scope',
      status: 'confirmed',
      quote: 'a menu page and a contact page',
      secondaryQuote: 'Yes to online ordering',
      reason: 'Confirmed menu page, contact page, and online ordering in the follow-up reply.',
    },
    {
      id: 'prev-3',
      field: 'Requirements / Constraints',
      universalKey: 'requirements',
      status: 'confirmed',
      quote: 'cash on delivery only',
      secondaryQuote: 'Modern means clean, like the sites I will send',
      reason: 'Checkout constraint (cash on delivery only) and clean visual style confirmed.',
    },
    {
      id: 'prev-4',
      field: 'Deadline',
      universalKey: 'deadline',
      status: 'confirmed',
      quote: 'before 1 November',
      reason: 'Target launch remains before 1 November.',
    },
    {
      id: 'prev-5',
      field: 'Budget',
      universalKey: 'budget',
      status: 'confirmed',
      quote: 'Budget is Rs 25,000',
      reason: 'Explicit budget confirmed in Meera’s reply.',
    },
    {
      id: 'prev-6',
      field: 'Materials / Content',
      universalKey: 'materials',
      status: 'confirmed',
      quote: 'Photos by 20 October',
      reason: 'Photo delivery date confirmed as 20 October (reference sites also promised).',
    },
    {
      id: 'prev-7',
      field: 'Revisions & Approval',
      universalKey: 'revisions',
      status: 'confirmed',
      quote: 'Two revision rounds',
      secondaryQuote: 'I will approve the final site myself',
      reason: 'Both revision allowance (two rounds) and final approver (Meera) are confirmed.',
    },
    {
      id: 'prev-8',
      field: 'Reference sites pending',
      universalKey: null,
      status: 'unclear',
      quote: 'like the sites I will send',
      reason: 'Visual style is clearer ("clean"), pending the specific reference links.',
    },
    {
      id: 'prev-9',
      field: 'Hosting & domain',
      universalKey: null,
      status: 'missing',
      quote: '',
      reason: 'Still unresolved—no mention of who buys or manages hosting and domain.',
    },
    {
      id: 'prev-10',
      field: 'Definition of done',
      universalKey: 'definitionOfDone',
      status: 'missing',
      quote: '',
      reason: 'Final launch sign-off checklist and menu text authorship still to be confirmed.',
    },
  ],
  brief: {
    project: 'Bakery website with online ordering',
    deliverables: 'Bakery website with menu page, contact page, and online ordering',
    scopeQuantity: 'Menu page, contact page, and online ordering ("Yes to online ordering")',
    requirements: 'Cash on delivery only; clean aesthetic matching client’s reference sites (hosting & domain to be confirmed)',
    deadline: 'Launch before 1 November',
    budget: 'Rs 25,000',
    materialsSuppliedBy: 'Client supplies photos by 20 October and example sites; menu text authorship to be confirmed',
    revisionsAndApproval: 'Two revision rounds; approved directly by Meera ("I will approve the final site myself")',
    definitionOfDone: 'To be confirmed',
  },
  deliverablesChecklist: [
    {
      id: 'prev-del-1',
      text: 'Bakery website design & build',
      checked: false,
      sourceQuote: 'a modern website for my bakery',
    },
    {
      id: 'prev-del-2',
      text: 'Menu page',
      checked: false,
      sourceQuote: 'a menu page',
    },
    {
      id: 'prev-del-3',
      text: 'Contact page',
      checked: false,
      sourceQuote: 'a contact page',
    },
    {
      id: 'prev-del-4',
      text: 'Online ordering (cash on delivery only)',
      checked: false,
      sourceQuote: 'Yes to online ordering, cash on delivery only',
    },
  ],
  questions: [
    {
      id: 'prev-q-1',
      priority: 1,
      question: 'Do you already own a domain name and web hosting, or should we set those up separately?',
      resolvesField: 'Hosting & domain',
      isProjectTypeSpecific: true,
    },
    {
      id: 'prev-q-2',
      priority: 2,
      question: 'Who will provide the written menu items and prices before 20 October?',
      resolvesField: 'Menu copy & Definition of done',
    },
    {
      id: 'prev-q-3',
      priority: 3,
      question: 'Please share the example sites you mentioned so we can align on the clean layout.',
      resolvesField: 'Reference sites',
    },
  ],
  whatChanged: [
    {
      field: 'Online ordering',
      from: 'unclear',
      to: 'confirmed',
      summary: 'Confirmed with cash on delivery only',
    },
    {
      field: 'Photo deadline',
      from: 'unclear',
      to: 'confirmed',
      summary: 'Client committed to sending photos by 20 October',
    },
    {
      field: 'Budget',
      from: 'missing',
      to: 'confirmed',
      summary: 'Budget set at Rs 25,000',
    },
    {
      field: 'Revisions & Approval',
      from: 'missing',
      to: 'confirmed',
      summary: 'Two revision rounds; Meera approves final site',
    },
    {
      field: 'Visual style ("modern")',
      from: 'unclear',
      to: 'confirmed',
      summary: 'Clarified as clean, matching reference sites to be sent',
    },
  ],
  verification: { verifiedCount: 8, attemptedCount: 8, downgradedCount: 0 },
  confirmedUniversalCount: 7,
  vagueWordsFound: [],
  contradictionsFound: false,
  nonAssumptions: [
    'Still did NOT invent hosting or domain ownership—kept "To be confirmed".',
    'Did NOT assume card payments—recorded strictly "cash on delivery only".',
    'Did NOT assume Definition of done until menu text and hosting are settled.',
  ],
};

export const PREVIEW_RESULT_V2: AnalysisResult = verifyAnalysisResult(
  RAW_PREVIEW_RESULT_V2,
  DEMO_REQUEST_TEXT,
  PREVIEW_CLIENT_REPLY,
);

export interface DemoStepInfo {
  step: number;
  caption: string;
}

export const DEMO_STEPS: DemoStepInfo[] = [
  {
    step: 1,
    caption: 'Step 1 of 6: A client sends a short, casual project request.',
  },
  {
    step: 2,
    caption: 'Step 2 of 6: BriefReady quotes and highlights the client’s exact words.',
  },
  {
    step: 3,
    caption: 'Step 3 of 6: Review separates Confirmed facts from Unclear and Missing items.',
  },
  {
    step: 4,
    caption: 'Step 4 of 6: The draft brief fills in—leaving unconfirmed fields "To be confirmed".',
  },
  {
    step: 5,
    caption: 'Step 5 of 6: Prioritised questions target every remaining gap.',
  },
  {
    step: 6,
    caption: 'Step 6 of 6: One click copies the questions or brief—ready to send.',
  },
];

export interface PreviewStepInfo {
  step: number;
  actorLabel: string;
  title: string;
  description: string;
}

export const PREVIEW_STEPS: PreviewStepInfo[] = [
  {
    step: 1,
    actorLabel: 'Client writes',
    title: 'Meera sends an informal message',
    description: 'Like most real requests, key scope, budget, and timing details are vague or missing.',
  },
  {
    step: 2,
    actorLabel: 'Builder uses BriefReady',
    title: 'You paste the message into BriefReady',
    description: 'No rewriting needed—paste the raw client note straight from chat or email.',
  },
  {
    step: 3,
    actorLabel: 'Interface updates',
    title: 'BriefReady separates facts from gaps (4 of 8)',
    description: 'Every Confirmed and Unclear point cites Meera’s exact words. Gaps stay "To be confirmed".',
  },
  {
    step: 4,
    actorLabel: 'Builder writes',
    title: 'You send the prioritised questions back',
    description: 'Instead of guessing or writing a long email, you copy 6 clear questions in seconds.',
  },
  {
    step: 5,
    actorLabel: 'Client replies',
    title: 'Meera answers in plain language',
    description: 'She clarifies online ordering, payment method, photo date, budget, revisions, and approver.',
  },
  {
    step: 6,
    actorLabel: 'Interface updates',
    title: 'BriefReady updates to Version 2 (7 of 8)',
    description: 'Answered gaps flip to Confirmed with new quotes. Hosting & domain remain "To be confirmed".',
  },
  {
    step: 7,
    actorLabel: 'Agreement reached',
    title: 'Both sides now agree before work begins.',
    description: 'A transparent, quote-backed brief and deliverables checklist—with zero guesswork.',
  },
];
