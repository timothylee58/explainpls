# ExplainPls

ExplainPls helps older Malaysians and their families read official letters. The first screen should answer two questions immediately. How do I show Aina a letter? Can I try this without sharing my own details?

## Visual direction

Aina is a fictional Malaysian guide. Her orange tudung, wave and envelope make her easy to recognise. Use the original portrait in `public/aina.png` with the Kuala Lumpur illustration in `src/Scene.tsx`. Keep her face, hand and the envelope seal visible. Place her beside the introduction at wide sizes and above the camera controls on phones.

Borrow the clear service categories, restrained navy text and accessible utilities of a public portal. Keep the independent-service statement visible. Avoid seals, government logos, verification badges and any suggestion that Aina represents an agency.

| Role | Colour | Use |
| --- | --- | --- |
| Ink | `#142E4E` | Headings, outlines and navigation |
| Body | `#405369` | Explanations and supporting copy |
| Terracotta | `#CD4217` | Primary action with white label |
| Orange | `#DC4D20` | Large display accents |
| Warm ivory | `#FFF9ED` | Welcome scene and letter highlights |
| Cool grey | `#F4F7FA` | Amount and date panels |

Use Plus Jakarta Sans for headings, Nunito Sans for interface text and system CJK fonts for Chinese. Allow the browser font setting to scale the interface. Offer standard, 115% and 130% text. Keep action labels visible, let buttons wrap and preserve keyboard focus rings. Pair every category colour with a name and an icon.

## Layout

- At phone widths, centre the opening message, keep photo and upload within thumb reach, and present four samples in two columns. Stack actions when space is tight. Use BM as the compact Malay label and the full language name in the picker.
- On large screens, use a centred 1120 px content area. Keep the primary action on the left and Aina on the right. Place the sample letters on a white surface below.
- Use the same header throughout. History, text size and language should always be reachable. Keep interactive targets around 44 px or larger.
- In a result, put the purpose, amount, important date and next step first. Show supporting lines on demand. Place questions alongside on desktop and below on mobile.

## Trust and voice

Address one person directly, using short sentences and everyday words. Use the original currency and date. When the source is unclear, say so. Avoid giving payment instructions based solely on a photo. The sender must be verified independently.

Assume a shared family device. Start as a guest, store no letter automatically and allow individual summaries to be saved or deleted. Ask before sending content to an online provider. Keep the letter photo out of narration and history. Show a transcript before sending a spoken question. Keep typing available when the microphone fails.

Describe examples as samples. Keep Cantonese marked beta until a fluent speaker has checked the full interaction. Show media controls only when their providers are configured. Written information should remain usable throughout video generation.
