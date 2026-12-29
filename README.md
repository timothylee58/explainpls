# ExplainPls

A guest-first Malaysian letter reader built with React, Vite, Tailwind, shadcn/ui and Convex. See [design.md](./design.md) for the visual and accessibility choices, and [hackathon.md](./hackathon.md) for Build Break evidence.

## Local use

Use Node 22 or newer and run `npm ci`. Run `npm run dev` for the frontend. The predev and prebuild scripts copy the local English and Malay Tesseract data, WASM and worker into an ignored folder. No OCR CDN or API key is required.

[requirements.txt](./requirements.txt) lists every locked npm dependency, including development tools and optional platform packages. Run `npm run requirements` after changing the lockfile to refresh it. This project has no Python dependencies.

For the backend, start `npm run backend` in another terminal. For a fresh local project, select the local option without an account if prompted. Restart Vite after the CLI creates its local settings. Use localhost or HTTPS for camera and microphone access.

Choose a fictional sample, paste text or select one image up to 12 MB. The on-device reader looks for explicitly labelled amounts and validated dates in Malay and English. It refuses malformed, conflicting or ambiguous values, and withholds payment fields when it detects refund, paid/settled or payment-hold wording. It prioritises decisive original lines in the evidence. It can miss conditions or misread text, and a value separated from its label onto another line is not supported. Compare the highlighted excerpts against the page; this is not a payment instruction. The four interface languages are English, Bahasa Melayu, Mandarin and Cantonese (beta).

Only Save to history persists a summary in this browser. Photos, original text, source excerpts and questions are excluded. Anyone using the browser can view saved summaries. Delete an entry using the bin in History. Reloading discards the active session.

## Try a conversation

Open the LHDN sample and choose **When is it due?** Then ask **What if I miss it?** Aina repeats the date and explains that she cannot confirm what happens next. Choose **How much is it?** and then **Where does it say that?** to see the matching line. On-device replies use simple rules and the most recent topic. Voice input puts a transcript in the text box for review before sending.

**Clear chat** removes the conversation and draft from this session. Changing language, reopening a saved reading or switching letters also starts a fresh chat. Clearing the chat cannot recall a request that has already been sent.

## Optional services

Use the Convex dashboard or local Convex CLI to configure **server** variables. Never put provider keys in a Vite variable, source control or a chat. Refresh the page after configuring services.

### Server settings

Gemini photo reading and follow-ups run only when `GEMINI_API_KEY` is set, with amounts and dates checked against the phone's own reading (see the table below); `CLOUD_READING=off` turns both off. The admin-only metadata preflight checks the model without sending a prompt; it does not establish model quality, billing, or safe extraction. The public release demo leaves Gemini unconfigured.

| Function | Server configuration |
| --- | --- |
| Online photo reading and follow-up answers | `GEMINI_API_KEY` and optionally `GEMINI_MODEL`. On by default; set `CLOUD_READING=off` to turn both off. Before sending the photo, the browser reads it on-device with Tesseract, and the server shows Gemini's amount or date only when that independent reading contains the same value (`convex/readingPolicy.ts`). When there is more than one amount on the page, the matching one must be on a line labelled as owed, and a date must be a real calendar date. Other amounts and dates in common formats (RM/MYR/ringgit, numeric and ISO dates, English and Malay month names, 年月日) are removed from the summary and next step, excerpts holding them are dropped, and the result tells the user to check the original. The on-device text comes from the user's own browser, so this guards against Gemini misreading a letter, not against a user who edits their own request. |
| Recorded questions | `ASSEMBLYAI_API_KEY` (server only). English, Malay and Mandarin requests use AssemblyAI-STT-3.7 with Universal-2 fallback; a provider capability is not proof of live accuracy. The browser converts mic recordings to a canonical 16 kHz mono PCM WAV, and the server validates the file header and 25-second maximum duration before consuming quota or calling AssemblyAI. Cantonese (beta) and disabled services use the browser voice service when supported. |
| Spoken explanation | `HEDRA_API_KEY` and `HEDRA_VOICE_ID`. Optional `HEDRA_SPEECH_SLUG` and voice overrides ending in `_EN`, `_MS`, `_ZH` or `_YUE`. |
| Aina video | In addition to speech configuration, supply `HEDRA_AVATAR_ID` for a portrait asset in your Hedra workspace and `HEDRA_MODEL_SLUG` for a model accepting a start image and speech. The portrait is in `public/aina.png`. |

Hedra actions use the [public generation API](https://api.hedra.com/web-app/redoc). Confirm access, billing, supported model slugs, voice languages and the portrait asset in a test workspace. Playback starts from the returned provider URL when ready. The app does not pre-generate paid media.

Use synthetic or fully redacted pages for demos. The on-device option reads the photo locally. The Gemini photo option first reads the photo on-device, then sends the JPEG and that on-device text through Convex. Online questions include the summary, which holds only confirmed amounts and dates. The app does not automatically obscure personal details in an image. Voice recordings use AssemblyAI when enabled, with best-effort transcript deletion. Narration sends text to Hedra. Review each provider's processing and retention terms before using real information.

The Convex database stores shared UTC minute, hour and day counters only. The internal mutation checks and advances all windows together before making a paid provider request.

| Operation | Per minute | Per hour | Per UTC day |
| --- | ---: | ---: | ---: |
| AssemblyAI transcription | 2 | 12 | 30 |
| Hedra narration | 2 | 10 | 20 |
| Hedra video | 1 | 2 | 4 |
| Gemini reading and answers | 2 | 10 | 30 |

At the transcription cap, at most 12.5 minutes of submitted recording audio per UTC day can reach AssemblyAI; this is not a guarantee about provider billing minimums or fees. Failed upstream requests consume quota conservatively. Legacy hourly-only counters cannot establish same-day usage and fail closed until the next UTC day. This guest-wide budget limits cost and request bursts, but cannot prevent one anonymous visitor consuming the shared quota. Keep optional Hedra keys unset for the submission demo, set provider-specific spending controls before public release, and add visitor-level abuse protection if scaling beyond a demonstration. Test real voice quality and paid account access separately. The hosting component is registered, and no public deployment is needed for local development.

## Verification

- Run `npm run test:unit` for dependency-free synthetic parser and cloud guardrail regression cases (Node 22.18+ or 24).
- Run `npm run lint` for app, test and Convex type checks plus ESLint.
- Run `npm run build` for the production bundle.
- Run `npx playwright install chromium` if Chromium is missing, then `npm test`. Tests use an isolated Vite server on port 5174. Tests include generated synthetic letter images, simulated camera and speech input, browser audio format conversion, mocked AssemblyAI requests and quota refusals, language switching, enlarged text and optional history. They do not require paid providers or establish live provider availability.

### Live AssemblyAI smoke test (requires configured access)

The mock tests validate the request/response contract but not the provider account or real transcription. Use a separate development deployment, after checking credit and provider spending controls.

1. Configure `ASSEMBLYAI_API_KEY` in the Convex server environment only. Leave Gemini and Hedra keys unset for this check.
2. Start `npm run backend` and `npm run dev` in separate terminals. Confirm the frontend uses the intended development `VITE_CONVEX_URL` and the voice consent text names AssemblyAI rather than the browser speech service.
3. Open the fictional tax sample in English. Record only “How much is due?” for 5–10 seconds. Verify a real `providers.transcribe` action and its completion metadata (requested language and provider-reported model, when available) in Convex logs. The action does not log the actual transcript or the key, and attempts to delete the provider job. The proposed transcript must appear in the input before any answer is sent.
4. Review the transcript, send it, and check the answer against the fictional RM350.00 source line. Repeat once in Malay with “Berapakah jumlahnya?” and verify the selected language/model and source answer. If the provider fails or returns a poor transcript, use the typed input; report the unverified result honestly.

Do not use real letters, share keys, deploy publicly, or use paid media in this smoke test. Use only the authorized test workspace and budget.
