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
  (
    s
      .normalize("NFKC")
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) ?? []
  ).map((t) => (/^\d+$/.test(t) ? String(Number(t)) : t));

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
// or a same-line space. A number that runs on into more digits, or into a
// comma or point followed by digits, is not taken, and neither is a whole
// number followed by a space and more digits ("RM1 2345"), which is malformed.
const MONEY =
  /(?:\bRM|\bMYR)\s?(\d{1,3}(?:[, \u00a0\u202f]\d{3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)(?![\d]|[.,]\d)/gi;

type Money = { cents: number; line: string };
function moneyIn(s: string): Money[] {
  const out: Money[] = [];
  for (const m of s.matchAll(MONEY)) {
    const end = (m.index ?? 0) + m[0].length;
    if (!m[1].includes(".") && /^[ \u00a0\u202f]\d/.test(s.slice(end, end + 2)))
      continue;
    const c = cents(m[1]);
    if (c === null) continue;
    const from = s.lastIndexOf("\n", m.index ?? 0) + 1;
    const to = s.indexOf("\n", end);
    out.push({ cents: c, line: s.slice(from, to < 0 ? undefined : to) });
  }
  return out;
}

// The same due labels the on-device parser uses (src/copy.ts), in English and Malay.
const OWED =
  /\b(?:amount due|balance due|outstanding(?: amount| balance)?|total (?:amount due|due|payable)|please pay|amount payable|(?:baki|jumlah|amaun)(?: [a-z]+){0,5} (?:perlu|mesti) dibayar|jumlah bayaran (?:tertunggak|perlu dibayar)|tunggakan)\b/i;

export function amountCents(amount: string): number | null {
  const wanted = moneyIn(amount);
  return wanted.length === 1 && wanted[0].cents > 0 ? wanted[0].cents : null;
}

// When the page shows more than one amount (a past payment, a balance brought
// forward), the matching amount must sit on a line labelled as owed.
export function amountConfirmed(amount: string, local: string): boolean {
  const want = amountCents(amount);
  if (want === null) return false;
  const page = moneyIn(local);
  const hits = page.filter((m) => m.cents === want);
  if (!hits.length) return false;
  if (new Set(page.map((m) => m.cents)).size === 1) return true;
  return hits.some((m) => OWED.test(m.line));
}

const MONTH_NUMBER: Record<string, number> = {
  jan: 1,
  january: 1,
  januari: 1,
  feb: 2,
  february: 2,
  februari: 2,
  mar: 3,
  march: 3,
  mac: 3,
  apr: 4,
  april: 4,
  may: 5,
  mei: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  julai: 7,
  aug: 8,
  august: 8,
  ogos: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  okt: 10,
  oktober: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
  dis: 12,
  disember: 12,
};

// A deadline must be a real day-month-year date (numeric, year-first or with
// an English or Malay month name), or it can't be confirmed at all. Returns
// "d-m-yyyy" so different renderings of one date compare equal.
function dayMonthYear(t: string[]): string | null {
  if (t.length !== 3) return null;
  const parts = /^\d{4}$/.test(t[0])
    ? [t[2], t[1], t[0]]
    : t[0] in MONTH_NUMBER
      ? [t[1], t[0], t[2]]
      : t;
  const d = Number(parts[0]);
  const m = MONTH_NUMBER[parts[1]] ?? Number(parts[1]);
  const y = Number(parts[2]);
  if (![d, m, y].every(Number.isInteger) || !/^\d+$/.test(parts[2]))
    return null;
  const year = parts[2].length <= 2 ? 2000 + y : y;
  if (m < 1 || m > 12 || d < 1 || year < 2000 || year > 2100) return null;
  if (d > new Date(Date.UTC(year, m, 0)).getUTCDate()) return null;
  return d + "-" + m + "-" + year;
}

export function dateConfirmed(deadline: string, local: string): boolean {
  const want = tokens(deadline);
  if (!dayMonthYear(want)) return false;
  const page = tokens(local);
  for (let i = 0; i + want.length <= page.length; i++)
    if (want.every((t, j) => page[i + j] === t)) return true;
  return false;
}

// Used to hide amounts and dates from free text that aren't the confirmed
// value, whatever wording Gemini used for them.
const MONTHS =
  "jan(?:uary|uari)?|feb(?:ruary|ruari)?|mar(?:ch)?|mac|apr(?:il)?|may|mei|jun(?:e)?|jul(?:y|ai)?|aug(?:ust)?|ogos|sep(?:t(?:ember)?)?|oct(?:ober)?|okt(?:ober)?|nov(?:ember)?|dec(?:ember)?|dis(?:ember)?";
const MONEY_TEXT =
  /(?:\bRM|\bMYR|ringgit)\s*(?:\d{1,3}(?:[, \u00a0\u202f]\d{3})+|\d+)(?:\.\d{1,2})?|(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?\s*(?:ringgit|令吉)/gi;
const NUMBER_TEXT = /\d[\d,]*(?:\.\d+)?/g;
const DATE_TEXT = new RegExp(
  [
    "\\b\\d{4}[./-]\\d{1,2}[./-]\\d{1,2}\\b",
    "\\b\\d{1,2}[./-]\\d{1,2}[./-]\\d{2,4}\\b",
    "\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:" +
      MONTHS +
      ")\\.?,?\\s+(?:\\d{4}|\\d{2})\\b",
    "\\b(?:" +
      MONTHS +
      ")\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?,?\\s+(?:\\d{4}|\\d{2})\\b",
    "\\d{4}\\s*年\\s*\\d{1,2}\\s*月(?:\\s*\\d{1,2}\\s*[日号號])?",
  ].join("|"),
  "gi",
);

// keep: the confirmed amount in cents, or null when none was confirmed.
// withheld: an unconfirmed amount whose bare number (no RM) is also removed.
export function hideMoney(
  s: string,
  keep: number | null = null,
  withheld: number | null = null,
): string {
  let out = s.replace(MONEY_TEXT, (m) => {
    const c = cents(m.replace(/^\D+|[^\d]+$/g, ""));
    return keep !== null && c === keep ? m : "[…] ";
  });
  if (withheld !== null)
    out = out.replace(NUMBER_TEXT, (m) =>
      cents(m.replace(/\.$/, "")) === withheld ? "[…]" : m,
    );
  return out
    .replace(/ +([.,;:!?。，])/g, "$1")
    .replace(/ {2,}/g, " ")
    .trim();
}

// The same date in any rendering ("31 Jan 2027", "2027-01-31", "31/1/27").
const dateKey = (s: string) =>
  dayMonthYear(
    tokens(
      s.replace(/(\d)(?:st|nd|rd|th)\b/gi, "$1").replace(/[年月日号號]/g, " "),
    ),
  );
const sameDate = (a: string, keep: string) => {
  const want = dateKey(keep);
  return want !== null && dateKey(a) === want;
};

// keep: the confirmed deadline, kept wherever it appears in any rendering.
export function hideDates(s: string, keep = ""): string {
  return s.replace(DATE_TEXT, (m) => (keep && sameDate(m, keep) ? m : "[…]"));
}

// True when every amount in s is the confirmed one (or there is none).
export const onlyConfirmedMoney = (s: string, keep: number | null) =>
  [...s.matchAll(MONEY_TEXT)].every(
    (m) => keep !== null && cents(m[0].replace(/^\D+|\D+$/g, "")) === keep,
  );

// True when every date in s is the confirmed deadline (or there is none).
export const onlyConfirmedDates = (s: string, keep: string) =>
  [...s.matchAll(DATE_TEXT)].every((m) => keep !== "" && sameDate(m[0], keep));
