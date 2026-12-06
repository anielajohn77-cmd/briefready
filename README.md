# BriefReady — Clear briefs. No guessing.

BriefReady turns messy client emails and chat messages into structured, quote-verified project briefs, deliverables checklists, and prioritised follow-up questions—without inventing missing facts.

## Architecture Overview

### 1. Browser Workspace (`src/App.tsx`, `src/components/*`)
- **Two-column responsive workspace**:
  - **Left column (`RequestInputPanel.tsx`)**: Paste any client request (3,000-character limit with live counter). After analysis, the original text remains visible with interactive highlighter-marker spans for verified quotes. Includes **Reply update mode** to paste client answers and generate Version 2 with a "What changed" diff.
  - **Right column**: **Brief Health** strip (`0–8` universal fields confirmed + `Verified quotes: N of N` counter) above three tabs:
    1. **Review (`ReviewTab.tsx`)**: Cards labelled **Confirmed** (check), **Unclear** (question mark), and **Missing** (dash). Hovering, focusing, or clicking any card highlights its exact quote in the original text, and vice versa.
    2. **Brief & Checklist (`BriefChecklistTab.tsx`)**: 9 editable fields defaulting unconfirmed items to `"To be confirmed"`, plus a checkbox deliverables checklist built strictly from confirmed items.
    3. **Questions (`QuestionsTab.tsx`)**: Editable Priority 1–3 questions tied to specific gaps, plus project-type-aware questions and Copy actions.
- **Offline Demo & Preview**:
  - **Demo (`DemoControlBar.tsx`)**: 6-step auto-playing offline walkthrough using hard-coded bakery request data.
  - **Preview (`PreviewModal.tsx`)**: 7-step interactive split-screen story showing Client (Meera) and Builder (You) communicating from Version 1 (`4/8`) to Version 2 (`7/8`), including a **"Show what BriefReady did NOT assume"** toggle.
- **Zero persistence**: No accounts, no database, and no browser storage of client requests.

### 2. Server-Side AI Call (`server.ts`)
- `POST /api/analyze` receives `{ requestText, replyText?, previousVersion? }`, validates length (`<= 3,000` chars), and invokes the Gemini API (`gemini-4-hydrogen`) through `@google/genai` with `responseMimeType: "application/json"` and a strict `responseSchema`.
- The system prompt enforces the Golden Rule: never infer missing facts, quote verbatim for every `confirmed` and `unclear` point, check all 8 universal fields, flag vague words and contradictions, adapt to the detected project type (`web`, `design`, `event`, `video`, `translation`, `other`), and reply in the client's language.

### 3. Code-Level Quote Verifier (`src/utils/quoteVerifier.ts`)
- Runs **both** on the server before returning JSON and on the client before rendering.
- Normalizes whitespace, casing, and smart quotes while preserving raw character offsets (`normalizeWithIndexMap`, `findVerifiedQuoteInText`).
- Any `confirmed` or `unclear` item whose quote does not appear verbatim in the client's original text (or follow-up reply) is automatically downgraded to `missing`, stripped of its unverified quote, and marked `"quote not verified"`.
- Unconfirmed universal brief fields are programmatically locked to `"To be confirmed"`, and deliverables checklist entries require a verified source quote.
