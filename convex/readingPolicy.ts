// Cloud reading is on unless CLOUD_READING is set to "off" in Convex.
// Gemini's own excerpts are not independent evidence, so an amount or date it
// returns only reaches the user when the phone's on-device reading of the same
// photo contains that value too. Everything else stays labelled as AI output.
export function cloudReadingEnabled(): boolean {
  return process.env.CLOUD_READING !== "off";
}

export function assertCloudReadingEnabled(): void {
  if (!cloudReadingEnabled()) {
    throw new Error(
      "Cloud letter reading is disabled. Use the on-device reader.",
    );
  }
}

// OCR often splits or merges spaces and punctuation, so compare letters and digits only.
const squash = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");

// "RM 1,234.50", "RM1 234.50" and "1234.5" all become 123450 cents.
function cents(token: string): number | null {
  const t = token.replace(/[\s\u00a0\u202f]/g, "");
  const m = t.match(/^(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/);
  if (!m) return null;
  const whole = Number(m[1].replace(/,/g, ""));
  const frac = Number((m[2] ?? "0").padEnd(2, "0"));
  return Number.isSafeInteger(whole) ? whole * 100 + frac : null;
}

// Thousands groups may be split by a comma or a same-line space; anything else ends the number.
const numberTokens = (s: string) =>
  (
    s.match(
      /\d{1,3}(?:[, \u00a0\u202f]\d{3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?/g,
    ) ?? []
  )
    .map(cents)
    .filter((n): n is number => n !== null);

export function amountConfirmed(amount: string, local: string): boolean {
  const wanted = numberTokens(amount);
  if (wanted.length !== 1 || wanted[0] === 0) return false;
  return numberTokens(local).includes(wanted[0]);
}

export function dateConfirmed(deadline: string, local: string): boolean {
  const want = squash(deadline);
  // At least six letters and digits, so a bare year or month can't confirm a date.
  return want.length >= 6 && /\d/.test(want) && squash(local).includes(want);
}
