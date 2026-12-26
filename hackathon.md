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
- **AI models:** assemblyai-stt-3-7, universal-2 (optional, live calls unverified); gemini-3.8-flash for photo reading and answers (amounts and dates checked against on-device OCR)
- **Started:** 2026-12-24T08:38:51Z
- **Last updated:** 2026-12-26T12:04:33Z

## Partner evidence

- **Convex:** Backend reports available services and enforces UTC minute, hour and day quotas with an internal mutation. Static hosting is configured for the Vite frontend (`convex/letters.ts`, `convex/schema.ts`, `convex/convex.config.ts`, `package.json`).
- **AssemblyAI:** Optional recording transcription for voice questions, real provider calls not verified (`convex/providers.ts`, `src/Result.tsx`).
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

### 2026-12-26 - checked cloud reading

Turned Gemini photo reading and follow-up answers back on, with a `CLOUD_READING=off` switch. The browser now reads each photo on-device first, and Convex shows Gemini's amount or date only when that independent reading contains the same value. Unconfirmed values are hidden from the summary, next step and excerpts, and the result asks the user to check the original (`convex/readingPolicy.ts`, `convex/providers.ts`, `src/App.tsx`, `src/Result.tsx`).
Updated the cloud policy, privacy and unit tests for the new behaviour, including a mocked Gemini response checked against matching and misread on-device text (`tests/cloud-policy.spec.mjs`). Live Gemini calls remain unverified.
After an automated review, tightened the check: only an RM or MYR amount on the phone's reading can confirm Gemini's amount, dates must match as whole day, month and year tokens, an unquoted value is withheld and flagged, and supported amount and date formats are removed from the free text unless they are the confirmed value.
A second automated review led to stricter rules: with more than one amount on the page the match must be on a line labelled as owed, malformed amounts and impossible dates never confirm, ISO and two-digit-year dates are hidden too, a bare number equal to a withheld amount is removed, and only the confirmed amount or date may stay in free text. Added a test for Gemini follow-up answers.
