# ExplainPls

A guest-first Malaysian letter reader built with React, Vite, Tailwind, shadcn/ui and Convex. See [design.md](./design.md) for the visual and accessibility choices, and [hackathon.md](./hackathon.md) for Build Break evidence.

## Local use

Use Node 22 or newer and run `npm ci`. Run `npm run dev` for the frontend. The predev and prebuild scripts copy the local English and Malay Tesseract data, WASM and worker into an ignored folder. No OCR CDN or API key is required.

For the backend, start `npm run backend` in another terminal. For a fresh local project, select the local option without an account if prompted. Restart Vite after the CLI creates its local settings. Use localhost or HTTPS for camera and microphone access.

Choose a fictional sample, paste text or select one image up to 12 MB. The on-device reader looks for explicitly labelled amounts and validated dates in Malay and English. It refuses malformed, conflicting or ambiguous values, and withholds payment fields when it detects refund, paid/settled or payment-hold wording. It prioritises decisive original lines in the evidence. It can miss conditions or misread text, and a value separated from its label onto another line is not supported. Compare the highlighted excerpts against the page; this is not a payment instruction. The four interface languages are English, Bahasa Melayu, Mandarin and Cantonese (beta).

Only Save to history persists a summary in this browser. Photos, original text, source excerpts and questions are excluded. Anyone using the browser can view saved summaries. Delete an entry using the bin in History. Reloading discards the active session.

## Optional services

Use the Convex dashboard or local Convex CLI to configure **server** variables. Never put provider keys in a Vite variable, source control or a chat. Refresh the page after configuring services.

| Function | Server configuration |
| --- | --- |
| Online photo reading and follow-up answers | Disabled in this release (even with a Gemini key configured): the cloud output needs independent source-text verification before it can be enabled. |
| Recorded questions | `ASSEMBLYAI_API_KEY`. Recording is limited to 25 seconds. Without it, supported browsers can provide speech recognition through their own voice service. |
| Spoken explanation | `HEDRA_API_KEY` and `HEDRA_VOICE_ID`. Optional `HEDRA_SPEECH_SLUG` and voice overrides ending in `_EN`, `_MS`, `_ZH` or `_YUE`. |
| Aina video | In addition to speech configuration, supply `HEDRA_AVATAR_ID` for a portrait asset in your Hedra workspace and `HEDRA_MODEL_SLUG` for a model accepting a start image and speech. The portrait is in `public/aina.png`. |

Hedra actions use the [public generation API](https://api.hedra.com/web-app/redoc). Confirm access, billing, supported model slugs, voice languages and the portrait asset in a test workspace. Playback starts from the returned provider URL when ready. The app does not pre-generate paid media.

Use synthetic or fully redacted pages for demos. The on-device option reads the photo locally. The Gemini photo/answer actions are deliberately disabled in this release; the implementation is retained for future independent evidence verification. If enabled in a future release, the separate photo option would send a resized JPEG and online questions would include the summary. The app does not automatically obscure personal details in an image. Voice recordings use AssemblyAI when enabled, with best-effort transcript deletion. Narration sends text to Hedra. Review each provider's processing and retention terms before using real information.

The Convex database stores shared hourly usage counters only. Allowances are shared across guests, with six video requests and sixty speech operations per hour. The Gemini counter is retained but unreachable while cloud reading is disabled. Before public release, review provider spending limits, add abuse protection and test real voices. The hosting component is registered, and no public deployment is needed for local development.

## Verification

- Run `npm run test:unit` for dependency-free synthetic parser and cloud guardrail regression cases (Node 22.18+ or 24).
- Run `npm run lint` for app, test and Convex type checks plus ESLint.
- Run `npm run build` for the production bundle.
- Run `npx playwright install chromium` if Chromium is missing, then `npm test`. Tests include generated synthetic letter images, simulated camera and speech input, language switching, enlarged text and optional history. They do not require paid providers or establish live provider availability.
