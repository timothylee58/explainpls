# Hackathon log

- **Project:** ExplainPls
- **Event:** Build Break
- **What it does:** Helps older Malaysians and their families read official letters, check amounts and dates, and ask follow-up questions.
- **Live app:** not deployed
- **Repo:** private
- **Frontend:** Convex static hosting
- **Convex deployment:** not deployed
- **Components:** @convex-dev/static-hosting
- **Partner stack:** convex, assemblyai, hedra
- **Convex features:** schema, tables, indexes, queries, internal mutations, actions
- **Auth:** none
- **AI models:** universal-3-pro, universal-2 (optional, unverified); Gemini disabled pending independent evidence verification
- **Started:** 2026-12-24T08:38:51Z
- **Last updated:** 2026-12-25T13:58:40Z

## Partner evidence

- **Convex:** Local backend reports available services and limits paid requests. Static hosting is configured for the Vite frontend (`convex/letters.ts`, `convex/schema.ts`, `convex/convex.config.ts`, `package.json`).
- **AssemblyAI:** Optional recording transcription for voice questions, currently off (`convex/providers.ts`, `src/Result.tsx`).
- **Hedra:** Optional speech and avatar generation from summaries, currently off (`convex/providers.ts`, `src/Result.tsx`).

## Log

### 2026-12-24 - working tree

Built a guest reader for letter photos and pasted text, with four fictional samples, adjustable text and optional device history.
Added English, Bahasa Melayu, Mandarin and beta Cantonese interfaces. Local text recognition reads English and Malay (`src/App.tsx`, `src/client.ts`, `src/copy.ts`).
Connected optional online analysis, transcription and narration to Convex actions. Live provider calls remain unverified.
All eight browser tests passed against the local production build, including a synthetic letter and simulated camera and voice input (`tests/letters.spec.ts`).
The original start time comes from the earliest app asset; the first Git commit was created on December 24 (89ddd990).


### 2026-12-25 - P0 review branch

Hardened the on-device parser against paid-in-full notices, Malay refunds, payment holds, malformed or conflicting amounts and impossible or ambiguous dates. Preserved decisive source lines above routine excerpts and kept unsupported values unknown. Added original-source and follow-up regression cases (`src/copy.ts`, `unit/guardrails.test.mjs`, `tests/letters.spec.ts`).
Disabled Gemini photo reading and follow-up actions at the Convex backend until independently extracted text can verify the model's evidence. A direct registered-handler test with a fake configured key confirms the capability is off and both actions fail before budget mutations or provider requests (`convex/readingPolicy.ts`, `convex/letters.ts`, `convex/providers.ts`, `tests/cloud-policy.spec.mjs`).
Verified lint, TypeScript checks, production build, 33 synthetic unit tests and 10 Playwright tests (9 browser flows and 1 direct Convex handler test) using a locally installed headless Chromium. These tests use synthetic letters, a synthetic image, simulated browser speech and no paid provider calls. AssemblyAI and Hedra live paths, public deployment and submission remain unverified.


### 2026-12-25 - P0 review follow-up

Reproduced and corrected four review findings. Valid no-break and narrow-no-break grouped currency is retained in full; malformed or mixed grouping remains unknown rather than displaying a numeric prefix. Smart apostrophes, irregular spaces and plural payment holds are detected while preserving the verbatim original evidence. The Cantonese privacy dialogue now matches the disabled cloud reader.
Added 10 full-parser unit regressions and two browser regressions. Lint, TypeScript, production build, 43 unit tests and 12 Playwright tests passed, including a rerun against the built production preview (11 Chromium browser flows and one direct mocked cloud handler check). No paid provider call, deployment or submission.

### 2026-12-26 - wrapped payment hold regression

Reproduced English and Malay hold instructions split across lines, which previously left a conflicting amount and deadline visible. Match hold wording within contiguous text blocks and map matching spans back to the untouched source lines; sentence punctuation and blank-line boundaries remain intact. Amount and date extraction rules are unchanged.

Added ten parser regressions (including 3-line and CRLF wraps, unrelated sentences/blocks, and original evidence) and two Chromium paste-flow regressions. Lint, TypeScript, production build, 53 unit and 14 Playwright checks (13 browser flows, 1 mocked handler checks) passed. Wrapped photo OCR itself and the hosted provider path remain unverified. No paid provider calls, deployment or submission. For the later authorized hosted smoke test, upload a synthetic letter photo in a fresh signed-out browser and separately verify the intended Convex deployment's AssemblyAI capability and actual action metadata.
