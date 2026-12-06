import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type {
  AnalysisResult,
  ProjectType,
  ReviewStatus,
  UniversalFieldKey,
} from './src/types/brief.ts';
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
        'Whole, self-explanatory points grouped by clear (max 6), unclear (max 6), and missing (max 8). Never split sentences into fragments.',
      items: {
        type: Type.OBJECT,
        properties: {
          point: {
            type: Type.STRING,
            description:
              'A complete, self-explanatory plain-English point (e.g. "Website for a bakery", "Website style (\'modern\', \'simple and professional\')", "Budget"). Never a sentence fragment.',
          },
          universalKey: {
            type: Type.STRING,
            description:
              'One of: deliverable, scope, requirements, deadline, budget, materials, revisions, definitionOfDone, or empty string.',
          },
          status: {
            type: Type.STRING,
            description: 'Must be clear, unclear, or missing.',
          },
          quote: {
            type: Type.STRING,
            description:
              'EXACT verbatim phrase of AT LEAST 3 WORDS copied directly from the client text for clear or unclear items. Empty string for missing items.',
          },
          secondaryQuote: {
            type: Type.STRING,
            description:
              'Optional second verbatim phrase of at least 3 words (for contradictions or combined style phrases).',
          },
          why: {
            type: Type.STRING,
            description:
              'One short plain-English sentence explaining why this is clear, what is vague, or why it matters.',
          },
          question: {
            type: Type.STRING,
            description:
              'For unclear or missing items: one full, polite, ready-to-send question for the client. Empty string for clear items.',
          },
          questionPriority: {
            type: Type.INTEGER,
            description: '1 (Ask first), 2 (Ask next), or 3 (Nice to know).',
          },
          resolvesField: {
            type: Type.STRING,
            description: 'Short gap tag this question resolves (e.g. "Budget", "Online ordering").',
          },
          actionLabel: {
            type: Type.STRING,
            description:
              'Short action wording for the checklist (e.g. "Build bakery website", "Confirm online ordering").',
          },
          isContradiction: {
            type: Type.BOOLEAN,
            description: 'True only if this item flags conflicting statements.',
          },
        },
        required: ['point', 'status', 'quote', 'why'],
      },
    },
    brief: {
      type: Type.OBJECT,
      properties: {
        project: { type: Type.STRING },
        deliverables: { type: Type.STRING },
        scope: { type: Type.STRING },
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
        'scope',
        'requirements',
        'deadline',
        'budget',
        'materialsSuppliedBy',
        'revisionsAndApproval',
        'definitionOfDone',
      ],
    },
    questions: {
      type: Type.ARRAY,
      description:
        'Prioritised list of full, polite, ready-to-send questions (priority 1, 2, or 3), including 1-2 project-type-aware questions.',
      items: {
        type: Type.OBJECT,
        properties: {
          priority: {
            type: Type.INTEGER,
            description: '1 (Ask first), 2 (Ask next), or 3 (Nice to know).',
          },
          question: {
            type: Type.STRING,
            description: 'Full, polite, ready-to-send sentence.',
          },
          resolvesField: {
            type: Type.STRING,
            description: 'Short tag showing which gap it resolves (e.g. "Budget").',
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
        'Only when updating with a client reply: list of points that changed status from v1 to v2.',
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
    'questions',
    'vagueWordsFound',
    'contradictionsFound',
  ],
};

const SYSTEM_INSTRUCTION = `You are BriefReady, an editorial project-scoping analyst.
Never split a sentence into fragments. Each point must be a complete, self-explanatory requirement. Never invent details the client did not write.

Rules you MUST follow strictly:
1. Respond ONLY with JSON matching the schema. Never output extra prose.
2. Work with WHOLE POINTS, never tiny word fragments:
   - Write each "point" as a complete, clear plain-English phrase or sentence (for example: "Website for a bakery", "Menu page and contact page", "Launch before 1 November", "Client will send photos").
   - Merge duplicates. Keep lists concise: max 6 Clear points, max 6 Unclear points, max 8 Missing points.
3. Quote rule (CRITICAL):
   - Every "clear" and "unclear" item MUST include a verbatim "quote" of AT LEAST 3 WORDS copied character-for-character from the client's message (or reply).
   - NEVER output a 1-word or 2-word quote like "modern", "later", or "I want to". Expand the quote to the full meaningful phrase of 3+ words containing it (for example: "a modern website for my bakery", "I will send the photos later", "I want it simple and professional").
   - For "missing" items, set "quote" to "".
4. Vague words rule:
   - Do NOT turn individual vague words (modern, simple, quickly, ASAP, professional, soon, maybe, later, nice, fun, clean, affordable, flexible) into separate standalone cards.
   - Attach them to the requirement or decision point they belong to! Example: point: "Website style ('modern', 'simple and professional')", status: "unclear", quote: "I want it simple and professional", why: "'modern', 'simple', and 'professional' can mean very different visual styles."
5. Universal fields to check across ANY project type (websites, logos, events, video, translation):
   - Deliverable (universalKey: "deliverable")
   - Scope (universalKey: "scope")
   - Requirements (universalKey: "requirements")
   - Deadline (universalKey: "deadline")
   - Budget (universalKey: "budget")
   - Materials supplied by (universalKey: "materials")
   - Revisions and approval (universalKey: "revisions")
   - Definition of done (universalKey: "definitionOfDone")
   Write "To be confirmed" in any brief field not clearly confirmed.
6. Contradiction detection:
   - If two parts of the message conflict (e.g. "5 pages" and "single page"), add an "unclear" point with isContradiction=true, quoting both full 3+ word phrases in "quote" and "secondaryQuote".
7. Questions:
   - Every "unclear" and "missing" item should map to a full, polite, ready-to-send question in "questions" (priority 1 = Ask first, 2 = Ask next, 3 = Nice to know), with a short "resolvesField" tag (e.g. "Budget", "Online ordering").
   - Include 1-2 project-type-aware questions tailored to web, design, event, video, or translation.
8. Language handling:
   - If the client request is in a non-English language, write points, reasons, brief summaries, and questions in that same language while keeping verbatim 3+ word quotes from the client text and status values strictly "clear" | "unclear" | "missing".
9. Gibberish or empty-meaning input:
   - Return 0 clear points, mark missing universal fields, set all brief fields to "To be confirmed", and explain in languageNote that the message could not be understood without guessing.`;

function sanitizeProjectType(val: string): ProjectType {
  const lower = (val || '').toLowerCase();
  if (
    lower === 'web' ||
    lower === 'design' ||
    lower === 'event' ||
    lower === 'video' ||
    lower === 'translation'
  ) {
    return lower;
  }
  return 'other';
}

function sanitizeStatus(val: string): ReviewStatus {
  const lower = (val || '').toLowerCase();
  if (lower === 'clear' || lower === 'confirmed') return 'clear';
  if (lower === 'unclear') return 'unclear';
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
      const requestText =
        typeof req.body?.requestText === 'string' ? req.body.requestText.trim() : '';
      const replyText =
        typeof req.body?.replyText === 'string' ? req.body.replyText.trim() : '';
      const previousVersion =
        typeof req.body?.previousVersion === 'number' ? req.body.previousVersion : 1;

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
          error:
            'AI service is not configured yet. You can still explore the offline Demo or Preview right now.',
          code: 'MISSING_API_KEY',
        });
        return;
      }

      const contradictionHints = detectCommonContradictions(`${requestText}\n${replyText}`);

      const userPrompt = replyText
        ? `Analyze the original client request together with the client's follow-up reply to create Version ${previousVersion + 1} of the brief.
Move resolved items from "missing" or "unclear" to "clear" using verbatim 3+ word quotes from the Client Reply, and list every status change in "whatChanged".
Remember: Never split a sentence into fragments. Each point must be a complete, self-explanatory requirement. Never invent details the client did not write.

ORIGINAL CLIENT REQUEST:
"""
${requestText}
"""

CLIENT FOLLOW-UP REPLY:
"""
${replyText}
"""
${contradictionHints.length > 0 ? `\nPotential contradiction hints to check carefully: ${contradictionHints.join('; ')}` : ''}`
        : `Analyze this client project request into whole, self-explanatory points (clear, unclear, missing).
Remember: Never split a sentence into fragments. Each point must be a complete, self-explanatory requirement. Never invent details the client did not write.
Every "clear" and "unclear" quote MUST be a verbatim phrase of at least 3 words from the text below.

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
      const rawQuestions = Array.isArray(parsed.questions) ? parsed.questions : [];
      const rawChanges = Array.isArray(parsed.whatChanged) ? parsed.whatChanged : [];
      const rawBrief = (parsed.brief && typeof parsed.brief === 'object'
        ? parsed.brief
        : {}) as Record<string, unknown>;

      const mappedItems = rawItems.map((entry, idx) => {
        const obj = entry as Record<string, unknown>;
        const prioNum = Number(obj.questionPriority);
        const qPrio: 1 | 2 | 3 = prioNum === 1 ? 1 : prioNum === 2 ? 2 : 3;
        return {
          id: `item-${idx + 1}`,
          point: String(obj.point ?? 'Unspecified point'),
          universalKey: sanitizeUniversalKey(
            typeof obj.universalKey === 'string' ? obj.universalKey : null,
          ),
          status: sanitizeStatus(String(obj.status ?? 'missing')),
          quote: typeof obj.quote === 'string' ? obj.quote : '',
          secondaryQuote:
            typeof obj.secondaryQuote === 'string' && obj.secondaryQuote.trim()
              ? obj.secondaryQuote
              : undefined,
          why: String(obj.why ?? ''),
          question:
            typeof obj.question === 'string' && obj.question.trim()
              ? obj.question.trim()
              : undefined,
          questionPriority: qPrio,
          actionLabel:
            typeof obj.actionLabel === 'string' && obj.actionLabel.trim()
              ? obj.actionLabel.trim()
              : undefined,
          isContradiction: Boolean(obj.isContradiction),
        };
      });

      // Enforce concise caps (max 6 clear, 6 unclear, 8 missing)
      const clearCap = mappedItems.filter((i) => i.status === 'clear').slice(0, 6);
      const unclearCap = mappedItems.filter((i) => i.status === 'unclear').slice(0, 6);
      const missingCap = mappedItems.filter((i) => i.status === 'missing').slice(0, 8);
      const cappedItems = [...clearCap, ...unclearCap, ...missingCap];

      const candidateResult: AnalysisResult = {
        version: replyText ? previousVersion + 1 : 1,
        projectType: sanitizeProjectType(String(parsed.projectType ?? 'other')),
        languageNote:
          typeof parsed.languageNote === 'string' && parsed.languageNote.trim()
            ? parsed.languageNote.trim()
            : undefined,
        items: cappedItems,
        brief: {
          project: String(rawBrief.project ?? 'To be confirmed'),
          deliverables: String(rawBrief.deliverables ?? 'To be confirmed'),
          scope: String(rawBrief.scope ?? 'To be confirmed'),
          requirements: String(rawBrief.requirements ?? 'To be confirmed'),
          deadline: String(rawBrief.deadline ?? 'To be confirmed'),
          budget: String(rawBrief.budget ?? 'To be confirmed'),
          materialsSuppliedBy: String(rawBrief.materialsSuppliedBy ?? 'To be confirmed'),
          revisionsAndApproval: String(rawBrief.revisionsAndApproval ?? 'To be confirmed'),
          definitionOfDone: String(rawBrief.definitionOfDone ?? 'To be confirmed'),
        },
        checklist: [],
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
              resolvesField: String(obj.resolvesField ?? 'General'),
              included: true,
              isProjectTypeSpecific: Boolean(obj.isProjectTypeSpecific),
            };
          })
          .filter((q) => q.question.trim().length > 0)
          .sort((a, b) => a.priority - b.priority),
        whatChanged: replyText
          ? rawChanges.map((entry) => {
              const obj = entry as Record<string, unknown>;
              return {
                field: String(obj.field ?? 'Detail'),
                from: sanitizeStatus(String(obj.from ?? 'missing')),
                to: sanitizeStatus(String(obj.to ?? 'clear')),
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
          error:
            'The review took too long to respond. Please retry or launch the offline Demo.',
          code: 'TIMEOUT',
        });
        return;
      }

      const lowerMsg = message.toLowerCase();
      if (
        lowerMsg.includes('429') ||
        lowerMsg.includes('resource_exhausted') ||
        lowerMsg.includes('quota')
      ) {
        res.status(429).json({
          error:
            'Rate limit reached right now. Please wait a moment and retry, or try the offline Demo.',
          code: 'RATE_LIMITED',
        });
        return;
      }

      if (
        lowerMsg.includes('api_key') ||
        lowerMsg.includes('permission_denied') ||
        lowerMsg.includes('403')
      ) {
        res.status(403).json({
          error:
            'Gemini API key permission issue. Check your Settings > Secrets configuration or use the offline Demo.',
          code: 'API_KEY_ERROR',
        });
        return;
      }

      res.status(500).json({
        error:
          'Could not complete the review right now. Please retry or explore the offline Demo.',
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
