# Hackathon log

- **Project:** ExplainPls
- **Event:** Build Break
- **What it does:** Helps older Malaysians and their families read official letters, check amounts and dates, and ask follow-up questions.
- **Live app:** https://avid-marlin-9.convex.site
- **Repo:** https://github.com/timothylee58/explainpls
- **Frontend:** Convex static hosting
- **Convex deployment:** https://avid-marlin-9.convex.cloud
- **Components:** @convex-dev/static-hosting
- **Partner stack:** convex, assemblyai, hedra
- **Convex features:** schema, tables, indexes, queries, internal mutations, actions
- **Auth:** none
- **AI models:** gemini-3.8-flash (tested on a separate development build, disabled in production pending independent evidence verification), assemblyai-stt-3-7 and universal-2 (optional, live calls unverified)
- **Started:** 2026-12-24T08:38:51Z
- **Last updated:** 2026-12-28T07:44:37Z

## Partner evidence

- **Convex:** Hosts the public app, reports enabled services and enforces UTC minute, hour and day quotas with an internal mutation. The Gemini photo test ran on a separate development deployment (`convex/letters.ts`, `convex/schema.ts`, `convex/convex.config.ts`, `convex/providers.ts`, `package.json`).
- **AssemblyAI:** Optional recording transcription for voice questions, real provider calls not verified (`convex/providers.ts`, `src/Result.tsx`).
- **Hedra:** Optional speech and avatar generation from summaries, currently off (`convex/providers.ts`, `src/Result.tsx`).

## Log

### 2026-12-24 - 89ddd99

Built a guest reader for letter photos and pasted text, with four fictional samples, adjustable text and optional device history.
Added English, Bahasa Melayu, Mandarin and beta Cantonese interfaces. Local text recognition reads English and Malay (`src/App.tsx`, `src/client.ts`, `src/copy.ts`).
Connected optional online analysis, transcription and narration to Convex actions. Live provider calls remain unverified.
All eight browser tests passed against the local production build, including a synthetic letter and simulated camera and voice input (`tests/letters.spec.ts`).
The original start time comes from the earliest app asset; the first Git commit was created on December 24 (89ddd990).


### 2026-12-25 - P0 review branch

Hardened the on-device parser against paid-in-full notices, Malay refunds, payment holds, malformed or conflicting amounts and impossible or ambiguous dates. Preserved decisive source lines above routine excerpts and kept unsupported values unknown. Added original-source and follow-up regression cases (`src/copy.ts`, `unit/guardrails.test.mjs`, `tests/letters.spec.ts`).
Disabled Gemini photo reading and follow-up actions at the Convex backend until independently extracted text can verify the model's evidence. A direct registered-handler test with a fake configured key confirms the capability is off and both actions fail before budget mutations or provider requests (`convex/readingPolicy.ts`, `convex/letters.ts`, `convex/providers.ts`, `tests/cloud-policy.spec.mjs`).
Verified lint, TypeScript checks, production build, 33 synthetic unit tests and 10 Playwright tests (9 browser flows and 1 direct Convex handler test) using a locally installed headless Chromium. These tests use synthetic letters, a synthetic image, simulated browser speech and no paid provider calls. AssemblyAI and Hedra live paths, public deployment and submission remain unverified.

### 2026-12-25 - P1 review branch

Updated the AssemblyAI request to STT-3.7 and Universal-2 fallback with explicit EN/MS/ZH routing. Cantonese remains beta browser speech, not a proven AssemblyAI language. Browser recordings are normalized to 16 kHz mono PCM WAV; the backend verifies the full container and rejects recordings beyond 25 seconds before consuming budget or contacting the provider. Added non-content completion metadata to help verify the actual provider action without logging the transcript or key.
Added separate shared UTC minute/hour/day caps, including 2/12/30 AssemblyAI requests and lower quotas for optional narration/video. Anonymous callers can still exhaust the shared budget; provider spending settings and live partner access must be independently checked before release.
Verified lint, TypeScript, production build, 49 unit tests and 15 Playwright tests (11 Chromium browser flows, 4 direct mocked Convex handler tests). Real fake-microphone media was normalized and validated; EN/MS API contracts, invalid audio and quota rejection were tested against mocks, never a real paid provider. Documented the live synthetic smoke test in README. No deployment, publication or submission.


### 2026-12-25 - review follow-up on stacked P1

Reproduced four review findings on the earlier P0 snapshot. The matcher now retains complete correctly grouped NBSP and narrow-NBSP currency values and refuses malformed or mixed grouping; it detects smart-apostrophe, plural and irregular-space payment holds without altering original counterevidence. Corrected the Cantonese privacy disclosure for the disabled cloud reader.
Added 10 full-parser regression cases and two browser regressions. The stacked P1 snapshot passed lint, TypeScript, production build, 59 unit tests and 17 Playwright tests (13 Chromium flows and 4 direct mocked handler checks). The real AssemblyAI provider test, public deployment and submission are still unverified.

### 2026-12-26 - wrapped payment hold regression

Reproduced English and Malay hold instructions split across lines, which previously left a conflicting amount and deadline visible. Match hold wording within contiguous text blocks and map matching spans back to the untouched source lines; sentence punctuation and blank-line boundaries remain intact. Amount and date extraction rules are unchanged.

Added ten parser regressions (including 3-line and CRLF wraps, unrelated sentences/blocks, and original evidence) and two Chromium paste-flow regressions. Lint, TypeScript, production build, 69 unit and 19 Playwright checks (15 browser flows, 4 mocked handler checks) passed. Wrapped photo OCR itself and the hosted provider path remain unverified. No paid provider calls, deployment or submission. For the later authorized hosted smoke test, upload a synthetic letter photo in a fresh signed-out browser and separately verify the intended Convex deployment's AssemblyAI capability and actual action metadata.

### 2026-12-26 - separate development build

Aina tracked follow-up questions about amounts and dates and showed matching lines on the device. Saved summaries excluded the chat (`src/Result.tsx`, `src/lib/localAnswer.ts`).
Added a Gemini model access check, structured photo results and up to four filtered exchanges for follow-ups. The on-device reader remained available after provider errors (`convex/providers.ts`, `src/App.tsx`).
All 17 local tests passed with simulated voice and Gemini responses (`tests/conversation.spec.ts`, `tests/providers.spec.ts`).

### 2026-12-27 - combined main release candidate

Reconciled the local conversational reader work with merged P0/P1. On-device follow-ups track the most recent amount or deadline, show the original evidence when available, and clear the conversation without retaining it in saved summaries. Preserved the independent parser, hard-disabled Gemini cloud actions, canonical voice format and global UTC usage limits. The dormant Gemini schema, admin-only model metadata preflight and bounded conversation context are covered with synthetic mocks; no live Gemini request was made.
Verified a clean npm install, lint/typecheck, production build, 69 unit checks and 28 Playwright checks (including browser workflows and direct mocked handlers) against the reconciled source. The public repository is confirmed; the hosted URL, actual AssemblyAI EN/MS smoke and hackathon entry remain unverified.

### 2026-12-27 - temporary hosted demo

Deployed the reconciled source to an isolated Convex cloud development project and published 18 static assets, including all four local OCR assets. Verified the signed-out HTTPS app, fictional tax sample, contextual deadline follow-up, and a separate fictional uploaded notice through on-device OCR. The notice returned RM350.00 and 31 January 2027 with matching original source lines. All four hosted OCR assets matched the built files by SHA-256. The real Convex capability query reported paid services disabled; optional AssemblyAI is implemented but not yet live-verified.
The URL is temporary until its owner claims the project; the Build Break entry has not been submitted. Hosted mobile/microphone behavior and the authorized English/Malay provider smoke remain to be confirmed.

### 2026-12-27 - project-owned production deployment

Published the safeguarded main release (`106e70d`) to an existing, previously empty ExplainPls Convex production deployment, replacing the temporary development URL for submission. The original temporary project was not claimed. Built from a fresh checkout without modifying existing local working files. Clean install, lint/typecheck, 69 unit tests and the production build passed. Published 18 static files; verified the public HTTPS index and all four OCR asset hashes against the built files. The actual production capability query returned `ai: false`, `mic: false`, `speech: false`, `video: false`.

A fresh signed-out Chromium session at a 390px viewport passed the fictional tax sample with amount and source evidence, the Malay two-line payment hold (withholding both amount and deadline while preserving the original evidence lines), and on-device OCR of a separate fictional notice (RM350.00, 31 January 2027). No personal letters or paid provider requests were used. The optional live AssemblyAI English/Malay test remains a separate development-only gate. Build Break submission is not yet confirmed.

### 2026-12-28 - development Gemini test and public demo check

Tested one fictional Malay tax notice through a separate development build and its Convex Gemini action. Aina identified RM247.60 and 18 Februari 2027, distinguished the issue date and flagged the fictional notice (`src/App.tsx`, `convex/providers.ts`).
On the separate public release, the on-device reader found the same amount and deadline. A signed-out LHDN sample follow-up showed the original Malay line (`src/client.ts`, `src/Result.tsx`).
Gemini, AssemblyAI and Hedra were disabled on the public demo. The public release keeps cloud reading disabled pending independent source checks (`convex/readingPolicy.ts`).
