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
- **AI models:** gemini-3.8-flash, universal-3-pro, universal-2 (optional, unverified)
- **Started:** 2026-12-24T08:38:51Z
- **Last updated:** 2026-12-24T08:52:40Z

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
The start time comes from the earliest app asset because there are no commits yet.
