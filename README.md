# ExplainPls

A guest-first Malaysian letter reader built with React, Vite, Tailwind, shadcn/ui and Convex. See [design.md](./design.md) for the visual and accessibility choices, and [hackathon.md](./hackathon.md) for Build Break evidence.

## Local use

Use Node 22 or newer and run `npm ci`. Run `npm run dev` for the frontend. The predev and prebuild scripts copy the local English and Malay Tesseract data, WASM and worker into an ignored folder. No OCR CDN or API key is required.

For the backend, start `npm run backend` in another terminal. For a fresh local project, select the local option without an account if prompted. Restart Vite after the CLI creates its local settings. Use localhost or HTTPS for camera and microphone access.

Choose a fictional sample, paste text or select one image up to 12 MB. The offline reader looks for labelled amounts, deadlines and specific phrases in Malay and English. It can miss conditions and misread text. Compare the highlighted excerpts against the page. The four interface languages are English, Bahasa Melayu, Mandarin and Cantonese (beta).

Only Save to history persists a summary in this browser. Photos, original text, source excerpts and questions are excluded. Anyone using the browser can view saved summaries. Delete an entry using the bin in History. Reloading discards the active session.

## Optional services

Use the Convex dashboard or local Convex CLI to configure **server** variables. Never put provider keys in a Vite variable, source control or a chat. Refresh the page after configuring services.

| Function | Server configuration |
| --- | --- |
| Online photo reading and follow-up answers | `GEMINI_API_KEY` and optionally `GEMINI_MODEL` to override the default in `convex/providers.ts`. Use a model supporting image input and JSON responses. |
| Recorded questions | `ASSEMBLYAI_API_KEY`. Recording is limited to 25 seconds. Without it, supported browsers can provide speech recognition through their own voice service. |
| Spoken explanation | `HEDRA_API_KEY` and `HEDRA_VOICE_ID`. Optional `HEDRA_SPEECH_SLUG` and voice overrides ending in `_EN`, `_MS`, `_ZH` or `_YUE`. |
| Aina video | In addition to speech configuration, supply `HEDRA_AVATAR_ID` for a portrait asset in your Hedra workspace and `HEDRA_MODEL_SLUG` for a model accepting a start image and speech. The portrait is in `public/aina.png`. |

Hedra actions use the [public generation API](https://api.hedra.com/web-app/redoc). Confirm access, billing, supported model slugs, voice languages and the portrait asset in a test workspace. Playback starts from the returned provider URL when ready. The app does not pre-generate paid media.

Use synthetic or fully redacted pages for demos. The on-device option reads the photo locally. The separate Gemini button sends a resized JPEG through Convex. The app does not automatically obscure personal details in the image. Online questions include the summary. Voice recordings use AssemblyAI when enabled, with best-effort transcript deletion. Narration sends text to Hedra. Review each provider's processing and retention terms before using real information.

The Convex database stores shared hourly usage counters only. Allowances are shared across guests, with six video requests, sixty speech operations and sixty Gemini calls per hour. Before public release, review provider spending limits, add abuse protection and test real voices. The hosting component is registered, and no public deployment is needed for local development.

## Verification

- Run `npm run lint` for app, test and Convex type checks plus ESLint.
- Run `npm run build` for the production bundle.
- Run `npx playwright install chromium` if Chromium is missing, then `npm test`. Tests include generated synthetic letter images, simulated camera and speech input, language switching, enlarged text and optional history. They do not require paid providers or establish live provider availability.
