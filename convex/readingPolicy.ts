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

// OCR splits or merges spaces and punctuation, so compare runs of letters and
// digits as whole tokens. Numbers drop leading zeros, so 01 and 1 are equal.
const tokens = (s: string) =>
  (s.normalize("NFKC").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).map(
    (t) => (/^\d+$/.test(t) ? String(Number(t)) : t),
  );

// "RM 1,234.50", "RM1 234.50" and "RM1234.5" all become 123450 cents.
function cents(token: string): number | null {
  const t = token.replace(/[\s\u00a0\u202f]/g, "");
  const m = t.match(/^(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/);
  if (!m) return null;
  const whole = Number(m[1].replace(/,/g, ""));
  const frac = Number((m[2] ?? "0").padEnd(2, "0"));
  return Number.isSafeInteger(whole) ? whole * 100 + frac : null;
}

// Only a number written after RM or MYR counts as money, so days, years and
// quantities can't confirm an amount. Thousands groups may be split by a comma
// or a same-line space; a number that runs on into more digits, or into a
// comma or point followed by digits, is not taken at all.
const MONEY =
  /(?:\bRM|\bMYR)[ \u00a0\u202f]?(\d{1,3}(?:[, \u00a0\u202f]\d{3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)(?![\d]|[.,]\d)/gi;

const moneyTokens = (s: string) =>
  [...s.matchAll(MONEY)]
    .map((m) => cents(m[1]))
    .filter((n): n is number => n !== null);

export function amountConfirmed(amount: string, local: string): boolean {
  const wanted = moneyTokens(amount);
  if (wanted.length !== 1 || wanted[0] === 0) return false;
  return moneyTokens(local).includes(wanted[0]);
}

export function dateConfirmed(deadline: string, local: string): boolean {
  const want = tokens(deadline);
  // Day, month and year: at least three tokens, so a bare year or month can't confirm a date.
  if (want.length < 3 || !want.some((t) => /^\d+$/.test(t))) return false;
  const page = tokens(local);
  for (let i = 0; i + want.length <= page.length; i++)
    if (want.every((t, j) => page[i + j] === t)) return true;
  return false;
}

// Used to hide amounts and dates from free text when either value is withheld,
// whatever wording Gemini used for them.
const MONTHS =
  "jan(?:uary|uari)?|feb(?:ruary|ruari)?|mar(?:ch)?|mac|apr(?:il)?|may|mei|jun(?:e)?|jul(?:y|ai)?|aug(?:ust)?|ogos|sep(?:t(?:ember)?)?|oct(?:ober)?|okt(?:ober)?|nov(?:ember)?|dec(?:ember)?|dis(?:ember)?";
const MONEY_TEXT =
  /(?:\bRM|\bMYR|ringgit)[ \u00a0\u202f]?\d[\d,. \u00a0\u202f]*|\d[\d,.]*[ \u00a0\u202f]?(?:ringgit|令吉)/gi;
const DATE_TEXT = new RegExp(
  "\\b\\d{1,2}[./-]\\d{1,2}[./-]\\d{2,4}\\b|\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:" +
    MONTHS +
    ")\\.?,?\\s+\\d{4}\\b|\\b(?:" +
    MONTHS +
    ")\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?,?\\s+\\d{4}\\b|\\d{4}\\s*年\\s*\\d{1,2}\\s*月(?:\\s*\\d{1,2}\\s*[日号號])?",
  "gi",
);
export const hasMoney = (s: string) => new RegExp(MONEY_TEXT.source, "i").test(s);
export const hasDate = (s: string) => new RegExp(DATE_TEXT.source, "i").test(s);
export const hideMoney = (s: string) => s.replace(MONEY_TEXT, "[…] ").trim();
export const hideDates = (s: string) => s.replace(DATE_TEXT, "[…]");
