import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { AnalysisResult, ProjectType, ReviewStatus, UniversalFieldKey } from './src/types/brief.ts';
import {
  detectCommonContradictions,
  verifyAnalysisResult,
} from './src/utils/quoteVerifier.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_INPUT_CHARS = 3000;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const analysisResponseSchema = {
  type: Type.OBJECT,
  properties: {
    projectType: {
      type: Type.STRING,
      description:
        'Detected project category: one of web, design, event, video, translation, other.',
    },
    languageNote: {
      type: Type.STRING,
      description:
        'Optional short note if the request is non-English or gibberish/unreadable.',
    },
    items: {
      type: Type.ARRAY,
      description:
        'Review items covering all 8 universal fields plus any flagged vague words or contradictions.',
      items: {
        type: Type.OBJECT,
        properties: {
          field: {
            type: Type.STRING,
            description:
              'Human-readable field name, e.g., Deliverable, Scope / Quantity, Deadline, Budget, Vague phrasing, Contradiction.',
          },
          universalKey: {
            type: Type.STRING,
            description:
              'One of: deliverable, scope, requirements, deadline, budget, materials, revisions, definitionOfDone, or empty string if this is an extra vague-word/contradiction card.',
          },
          status: {
            type: Type.STRING,
            description: 'Must be confirmed, unclear, or missing.',
          },
          quote: {
            type: Type.STRING,
            description:
              'EXACT verbatim substring copied from the client text for confirmed or unclear items. Empty string for missing items.',
          },
          secondaryQuote: {
            type: Type.STRING,
            description:
              'For contradictions only: the second conflicting verbatim substring from the client text.',
          },
          reason: {
            type: Type.STRING,
            description:
              'Brief, plain-language explanation of why this is confirmed, unclear, or missing.',
          },
          isContradiction: {
            type: Type.BOOLEAN,
            description: 'True only if this item flags conflicting statements.',
          },
          isVagueWord: {
            type: Type.BOOLEAN,
            description: 'True if this item flags a vague word or phrase.',
          },
        },
        required: ['field', 'status', 'quote', 'reason'],
      },
    },
    brief: {
      type: Type.OBJECT,
      properties: {
        project: { type: Type.STRING },
        deliverables: { type: Type.STRING },
        scopeQuantity: { type: Type.STRING },
        requirements: { type: Type.STRING },
        deadline: { type: Type.STRING },
        budget: { type: Type.STRING },
        materialsSuppliedBy: { type: Type.STRING },
        revisionsAndApproval: { type: Type.STRING },
        definitionOfDone: { type: Type.STRING },
      },
      required: [
        'project',
        'deliverables',
        'scopeQuantity',
        'requirements',
        'deadline',
        'budget',
        'materialsSuppliedBy',
        'revisionsAndApproval',
        'definitionOfDone',
      ],
    },
    deliverablesChecklist: {
      type: Type.ARRAY,
      description:
        'Checklist items built ONLY from explicitly confirmed deliverables. Empty array if none are confirmed.',
      items: {
        type: Type.OBJECT,
        properties: {
          text: {
            type: Type.STRING,
            description: 'Concrete confirmed deliverable item.',
          },
          sourceQuote: {
            type: Type.STRING,
            description:
              'Exact verbatim quote from the client text confirming this deliverable.',
          },
        },
        required: ['text', 'sourceQuote'],
      },
    },
    questions: {
      type: Type.ARRAY,
      description:
        'Prioritised list (priority 1, 2, or 3) of short follow-up questions to resolve unclear and missing points, including 1-2 project-type-aware questions.',
      items: {
        type: Type.OBJECT,
        properties: {
          priority: {
            type: Type.INTEGER,
            description: '1 (highest/blocker), 2 (important), or 3 (polish/nice-to-have).',
          },
          question: {
            type: Type.STRING,
            description: 'Clear, polite question ready to send to the client.',
          },
          resolvesField: {
            type: Type.STRING,
            description: 'The missing or unclear item this question resolves.',
          },
          isProjectTypeSpecific: {
            type: Type.BOOLEAN,
            description:
              'True if tailored specifically to web, design, event, video, or translation.',
          },
        },
        required: ['priority', 'question', 'resolvesField'],
      },
    },
    whatChanged: {
      type: Type.ARRAY,
      description:
        'Only when updating with a client reply: list of fields that changed status from v1 to v2.',
      items: {
        type: Type.OBJECT,
        properties: {
          field: { type: Type.STRING },
          from: { type: Type.STRING },
          to: { type: Type.STRING },
          summary: { type: Type.STRING },
        },
        required: ['field', 'from', 'to', 'summary'],
      },
    },
    vagueWordsFound: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    contradictionsFound: {
      type: Type.BOOLEAN,
    },
  },
  required: [
    'projectType',
    'items',
    'brief',
    'deliverablesChecklist',
    'questions',
    'vagueWordsFound',
    'contradictionsFound',
  ],
};

const SYSTEM_INSTRUCTION = `You are BriefReady, an editorial project-scoping analyst.
Your GOLDEN RULE: Never present assumptions as facts.

Rules you MUST follow strictly:
1. Respond ONLY with JSON matching the provided schema. Never output extra prose.
2. Only details the client explicitly wrote may be marked "confirmed". Never invent or guess a deadline, budget, quantity, feature, tool, or approver.
3. Every "confirmed" and "unclear" item MUST include an exact, verbatim substring "quote" copied character-for-character from the client's message (or follow-up reply). Do NOT paraphrase quotes.
4. For every missing detail, set status to "missing", quote to "", and write "To be confirmed" in the corresponding brief field.
5. Check ALL 8 universal fields for EVERY project type (websites, logos/design, events, video, translation, etc.):
   - deliverable (universalKey: "deliverable")
   - scope (universalKey: "scope")
   - requirements (universalKey: "requirements")
   - deadline (universalKey: "deadline")
   - budget (universalKey: "budget")
   - materials (universalKey: "materials")
   - revisions (universalKey: "revisions")
   - definitionOfDone (universalKey: "definitionOfDone")
6. Flag vague words as "unclear" items with exact quotes whenever present: modern, simple, ASAP, quickly, soon, professional, nice, fun, clean, affordable, maybe, later, flexible (or equivalents in other languages). Note: if a sentence confirms a deliverable like "a modern website", confirm the deliverable AND separately flag "modern" as unclear.
7. Contradiction detection: if two parts of the message conflict (e.g. "5 pages" and "single page", or conflicting dates/budgets), add an "unclear" item with isContradiction=true, putting one phrase in "quote" and the conflicting phrase in "secondaryQuote".
8. Deliverables checklist: include items ONLY for explicitly confirmed deliverables, each backed by an exact "sourceQuote". If nothing is confirmed (e.g. gibberish or too vague), return an empty checklist [].
9. Prioritised questions (priority 1, 2, or 3): generate concise, polite questions resolving each gap, plus 1-2 project-type-aware questions (e.g. file formats/vector sources for design; venue/guest count/catering for events; hosting/domain/CMS for web; runtime/aspect ratio/captions for video; source language/word count/glossary for translation).
10. Language handling: If the client message is in a non-English language, write field labels, reasons, brief summaries, and questions in that same language (while keeping verbatim quotes from the source text, and keeping status values strictly "confirmed" | "unclear" | "missing").
11. If the input is gibberish or meaningless characters, return 0 confirmed items, mark all universal fields "missing", set all brief fields to "To be confirmed", and explain in languageNote that the message could not be understood without guessing.`;

function sanitizeProjectType(val: string): ProjectType {
  const lower = (val || '').toLowerCase();
  if (lower === 'web' || lower === 'design' || lower === 'event' || lower === 'video' || lower === 'translation') {
    return lower;
  }
  return 'other';
}

function sanitizeStatus(val: string): ReviewStatus {
  const lower = (val || '').toLowerCase();
  if (lower === 'confirmed' || lower === 'unclear' || lower === 'missing') {
    return lower;
  }
  return 'missing';
}

function sanitizeUniversalKey(val?: string | null): UniversalFieldKey | null {
  const valid: UniversalFieldKey[] = [
    'deliverable',
    'scope',
    'requirements',
    'deadline',
    'budget',
    'materials',
    'revisions',
    'definitionOfDone',
  ];
  if (val && valid.includes(val as UniversalFieldKey)) {
    return val as UniversalFieldKey;
  }
  return null;
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/analyze', async (req, res) => {
    try {
      const requestText = typeof req.body?.requestText === 'string' ? req.body.requestText.trim() : '';
      const replyText = typeof req.body?.replyText === 'string' ? req.body.replyText.trim() : '';
      const previousVersion = typeof req.body?.previousVersion === 'number' ? req.body.previousVersion : 1;

      if (!requestText) {
        res.status(400).json({
          error: 'Please paste a client request before running a review.',
          code: 'EMPTY_INPUT',
        });
        return;
      }

      if (requestText.length > MAX_INPUT_CHARS) {
        res.status(400).json({
          error: `Request exceeds the ${MAX_INPUT_CHARS}-character limit.`,
          code: 'INPUT_TOO_LONG',
        });
        return;
      }

      if (replyText.length > MAX_INPUT_CHARS) {
        res.status(400).json({
          error: `Client reply exceeds the ${MAX_INPUT_CHARS}-character limit.`,
          code: 'REPLY_TOO_LONG',
        });
        return;
      }

      const ai = getAiClient();
      if (!ai) {
        res.status(503).json({
          error: 'AI service is not configured yet. You can still explore the offline Demo or Preview right now.',
          code: 'MISSING_API_KEY',
        });
        return;
      }

      const contradictionHints = detectCommonContradictions(`${requestText}\n${replyText}`);

      const userPrompt = replyText
        ? `Analyze the original client request together with the client's follow-up reply to create Version ${previousVersion + 1} of the brief.
Track what changed in "whatChanged" whenever an item moved from missing/unclear to confirmed or gained clarity.
Ensure every quote is an EXACT verbatim substring from either the Original Request or the Client Reply.

ORIGINAL CLIENT REQUEST:
"""
${requestText}
"""

CLIENT FOLLOW-UP REPLY:
"""
${replyText}
"""
${contradictionHints.length > 0 ? `\nPotential contradiction hints to check carefully: ${contradictionHints.join('; ')}` : ''}`
        : `Analyze this client project request and produce a quote-verified draft brief.
Ensure every quote is an EXACT verbatim substring from the Client Request below.

CLIENT REQUEST:
"""
${requestText}
"""
${contradictionHints.length > 0 ? `\nPotential contradiction hints to check carefully: ${contradictionHints.join('; ')}` : ''}`;

      const timeoutMs = 30000;
      const aiPromise = ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userPrompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: analysisResponseSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const timeoutPromise = new Promise<never>((_resolve, reject) => {
        setTimeout(() => reject(new Error('REQUEST_TIMEOUT')), timeoutMs);
      });

      const response = await Promise.race([aiPromise, timeoutPromise]);
      const rawJson = (response.text ?? '').trim();

      if (!rawJson) {
        res.status(502).json({
          error: 'The model returned an empty response. Please retry or try the offline Demo.',
          code: 'EMPTY_AI_RESPONSE',
        });
        return;
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawJson) as Record<string, unknown>;
      } catch {
        res.status(502).json({
          error: 'Received an unexpected response format. Please retry.',
          code: 'INVALID_JSON',
        });
        return;
      }

      const rawItems = Array.isArray(parsed.items) ? parsed.items : [];
      const rawChecklist = Array.isArray(parsed.deliverablesChecklist)
        ? parsed.deliverablesChecklist
        : [];
      const rawQuestions = Array.isArray(parsed.questions) ? parsed.questions : [];
      const rawChanges = Array.isArray(parsed.whatChanged) ? parsed.whatChanged : [];
      const rawBrief = (parsed.brief && typeof parsed.brief === 'object'
        ? parsed.brief
        : {}) as Record<string, unknown>;

      const candidateResult: AnalysisResult = {
        version: replyText ? previousVersion + 1 : 1,
        projectType: sanitizeProjectType(String(parsed.projectType ?? 'other')),
        languageNote:
          typeof parsed.languageNote === 'string' && parsed.languageNote.trim()
            ? parsed.languageNote.trim()
            : undefined,
        items: rawItems.map((entry, idx) => {
          const obj = entry as Record<string, unknown>;
          return {
            id: `item-${idx + 1}`,
            field: String(obj.field ?? 'Detail'),
            universalKey: sanitizeUniversalKey(
              typeof obj.universalKey === 'string' ? obj.universalKey : null,
            ),
            status: sanitizeStatus(String(obj.status ?? 'missing')),
            quote: typeof obj.quote === 'string' ? obj.quote : '',
            secondaryQuote:
              typeof obj.secondaryQuote === 'string' && obj.secondaryQuote.trim()
                ? obj.secondaryQuote
                : undefined,
            reason: String(obj.reason ?? ''),
            isContradiction: Boolean(obj.isContradiction),
            isVagueWord: Boolean(obj.isVagueWord),
          };
        }),
        brief: {
          project: String(rawBrief.project ?? 'To be confirmed'),
          deliverables: String(rawBrief.deliverables ?? 'To be confirmed'),
          scopeQuantity: String(rawBrief.scopeQuantity ?? 'To be confirmed'),
          requirements: String(rawBrief.requirements ?? 'To be confirmed'),
          deadline: String(rawBrief.deadline ?? 'To be confirmed'),
          budget: String(rawBrief.budget ?? 'To be confirmed'),
          materialsSuppliedBy: String(rawBrief.materialsSuppliedBy ?? 'To be confirmed'),
          revisionsAndApproval: String(rawBrief.revisionsAndApproval ?? 'To be confirmed'),
          definitionOfDone: String(rawBrief.definitionOfDone ?? 'To be confirmed'),
        },
        deliverablesChecklist: rawChecklist.map((entry, idx) => {
          const obj = entry as Record<string, unknown>;
          return {
            id: `del-${idx + 1}`,
            text: String(obj.text ?? ''),
            checked: false,
            sourceQuote: String(obj.sourceQuote ?? ''),
          };
        }),
        questions: rawQuestions
          .map((entry, idx) => {
            const obj = entry as Record<string, unknown>;
            const prioNum = Number(obj.priority);
            const priority: 1 | 2 | 3 =
              prioNum === 1 ? 1 : prioNum === 2 ? 2 : 3;
            return {
              id: `q-${idx + 1}`,
              priority,
              question: String(obj.question ?? ''),
              resolvesField: String(obj.resolvesField ?? 'General clarification'),
              isProjectTypeSpecific: Boolean(obj.isProjectTypeSpecific),
            };
          })
          .sort((a, b) => a.priority - b.priority),
        whatChanged: replyText
          ? rawChanges.map((entry) => {
              const obj = entry as Record<string, unknown>;
              return {
                field: String(obj.field ?? 'Detail'),
                from: sanitizeStatus(String(obj.from ?? 'missing')),
                to: sanitizeStatus(String(obj.to ?? 'confirmed')),
                summary: String(obj.summary ?? ''),
              };
            })
          : undefined,
        verification: { verifiedCount: 0, attemptedCount: 0, downgradedCount: 0 },
        confirmedUniversalCount: 0,
        vagueWordsFound: Array.isArray(parsed.vagueWordsFound)
          ? parsed.vagueWordsFound.map(String)
          : [],
        contradictionsFound: Boolean(parsed.contradictionsFound),
      };

      const verifiedResult = verifyAnalysisResult(
        candidateResult,
        requestText,
        replyText,
      );

      res.json(verifiedResult);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      if (message === 'REQUEST_TIMEOUT') {
        res.status(504).json({
          error: 'The review took too long to respond. Please retry or launch the offline Demo.',
          code: 'TIMEOUT',
        });
        return;
      }

      const lowerMsg = message.toLowerCase();
      if (lowerMsg.includes('429') || lowerMsg.includes('resource_exhausted') || lowerMsg.includes('quota')) {
        res.status(429).json({
          error: 'Rate limit reached right now. Please wait a moment and retry, or try the offline Demo.',
          code: 'RATE_LIMITED',
        });
        return;
      }

      if (lowerMsg.includes('api_key') || lowerMsg.includes('permission_denied') || lowerMsg.includes('403')) {
        res.status(403).json({
          error: 'Gemini API key permission issue. Check your Settings > Secrets configuration or use the offline Demo.',
          code: 'API_KEY_ERROR',
        });
        return;
      }

      res.status(500).json({
        error: 'Could not complete the review right now. Please retry or explore the offline Demo.',
        code: 'SERVER_ERROR',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BriefReady server listening on http://localhost:${PORT}`);
  });
}

createApp();
