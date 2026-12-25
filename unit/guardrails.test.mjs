import assert from "node:assert/strict";
import { test } from "node:test";
import { localFacts, localAnswer, words } from "../src/copy.ts";
import {
  assertCloudReadingEnabled,
  cloudReadingEnabled,
} from "../convex/readingPolicy.ts";

const parse = (text, lang = "en") => localFacts(text, lang);
const en = words("en");

const good = [
  [
    "Outstanding amount: RM350.00\nPayment due date: 31 January 2027",
    "RM350.00",
    "31 January 2027",
  ],
  [
    "Baki cukai yang perlu dibayar: RM350.00\nTarikh akhir bayaran: 31 Januari 2027",
    "RM350.00",
    "31 Januari 2027",
  ],
  [
    "Jumlah perlu dibayar: RM82.00\nTarikh akhir bayaran: 20 Januari 2027",
    "RM82.00",
    "20 Januari 2027",
  ],
  [
    "Amount due: MYR 1,234.56.\nDue date: 2028-02-29",
    "MYR 1,234.56",
    "2028-02-29",
  ],
  ["Amount due: RM350\nDue date: 15/01/2027", "RM350", "15/01/2027"],
];
for (const [text, amount, deadline] of good) {
  test("retains valid original fields: " + text.replaceAll("\n", " / "), () => {
    const facts = parse(text);
    assert.equal(facts.amount, amount);
    assert.equal(facts.deadline, deadline);
    assert.ok(facts.evidence.some((line) => line.includes(amount)));
    assert.ok(facts.evidence.some((line) => line.includes(deadline)));
    assert.equal(localAnswer("How much is due?", facts, en), amount);
  });
}
for (const decisive of [
  "No amount due: RM350.00 was paid in full",
  "Jumlah bayaran balik: RM350.00",
  "This amount is disputed. Do not make payment while we review.",
  "Bayaran ditangguhkan sementara semakan dijalankan.",
  "No outstanding balance: RM350.00",
  "Jangan membuat bayaran sehingga dimaklumkan.",
  "Payment is on hold.",
]) {
  test(
    "withholds payment fields and preserves counterevidence: " + decisive,
    () => {
      const facts = parse(
        "Payment due: 15 January 2027\n" + decisive + "\nAmount due: RM350.00",
      );
      assert.equal(facts.amount, "");
      assert.equal(facts.deadline, "");
      assert.equal(facts.evidence[0], decisive);
      assert.match(facts.warning, /Verify/);
      assert.equal(
        localAnswer("How much is due?", facts, en),
        "Not clear from this letter",
      );
      assert.equal(
        localAnswer("When is it due?", facts, en),
        "Not clear from this letter",
      );
      assert.match(
        localAnswer("What do I do next?", facts, en),
        /Verify the sender independently/,
      );
    },
  );
}
for (const input of [
  "RM350.5",
  "RM1,23.00",
  "RM350.000",
  "RM-350.00",
  "RM350abc",
  "RM1 200.00",
  "RM350.00/month",
  "RM350.00-450.00",
]) {
  test("rejects malformed complete amount token: " + input, () => {
    const facts = parse("Amount due: " + input);
    assert.equal(facts.amount, "");
    assert.ok(facts.evidence.includes("Amount due: " + input));
  });
}
for (const input of [
  "31 February 2027",
  "29 February 2027",
  "31 April 2027",
  "00 January 2027",
  "31 Foo 2027",
  "03/04/2027",
  "15/01/27",
  "31/01/2027/2",
]) {
  test("rejects invalid or ambiguous date: " + input, () => {
    const facts = parse("Amount due: RM350.00\nDue date: " + input);
    assert.equal(facts.amount, "RM350.00");
    assert.equal(facts.deadline, "");
    assert.ok(facts.evidence.includes("Due date: " + input));
  });
}
test("conflicting and malformed second candidate can't be ignored", () => {
  for (const text of [
    "Amount due RM12.00\nAmount due RM98.00",
    "Amount due RM12.00\nAmount due RM98.5",
  ]) {
    const facts = parse(text);
    assert.equal(facts.amount, "");
    assert.equal(facts.evidence.length, 2);
  }
  assert.equal(
    parse("Due date: 15 January 2027\nDue date: 16 January 2027").deadline,
    "",
  );
});
test("generic totals and split label/value remain unknown", () => {
  assert.equal(parse("Jumlah: RM350.00").amount, "");
  assert.equal(
    parse("Amount due:\nRM350.00\nDue date:\n15 January 2027").amount,
    "",
  );
  assert.equal(
    parse("Amount due:\nRM350.00\nDue date:\n15 January 2027").deadline,
    "",
  );
});
test("BM and EN hold wording always stays original while warnings are translated", () => {
  for (const lang of ["en", "ms", "zh", "yue"]) {
    const line = "Jumlah bayaran balik: RM350.00";
    const facts = parse(line, lang);
    assert.equal(facts.amount, "");
    assert.equal(facts.evidence[0], line);
    assert.ok(facts.warning);
  }
});
test("payment hold and security-code cautions survive together", () => {
  const facts = parse(
    "Send your OTP\nAmount due: RM350.00\nPayment is on hold.",
  );
  assert.equal(facts.amount, "");
  assert.match(facts.warning, /security codes/);
  assert.match(facts.warning, /payment-hold/);
  assert.ok(facts.evidence.includes("Payment is on hold."));
  assert.ok(facts.evidence.includes("Send your OTP"));
});
test("cloud letter reading fails closed", () => {
  assert.equal(cloudReadingEnabled(), false);
  assert.throws(
    () => assertCloudReadingEnabled(),
    /Cloud letter reading is disabled/,
  );
});

for (const separator of ["\u00a0", "\u202f"]) {
  test(
    "keeps correctly grouped no-break currency complete: U+" +
      separator.charCodeAt(0).toString(16),
    () => {
      const amount = "RM1" + separator + "234.56";
      const line = "Amount due: " + amount;
      const facts = parse(line);
      assert.equal(facts.amount, amount);
      assert.equal(localAnswer("How much is due?", facts, en), amount);
      assert.ok(facts.evidence.includes(line));
    },
  );
  test(
    "never truncates malformed no-break group: U+" +
      separator.charCodeAt(0).toString(16),
    () => {
      const line = "Amount due: RM1" + separator + "23.56";
      const facts = parse(line);
      assert.equal(facts.amount, "");
      assert.ok(facts.evidence.includes(line));
    },
  );
}
test("mixed currency grouping is uncertain, never a numeric prefix", () => {
  const line = "Amount due: RM1\u00a0234\u202f567.89";
  const facts = parse(line);
  assert.equal(facts.amount, "");
  assert.ok(facts.evidence.includes(line));
});
for (const hold of [
  "Don’t make payment while we review.",
  "Do not make payments while we review.",
  "Don’t make any payments while we review.",
  "Payments are on hold.",
  "Don’t\u00a0make  payment while we review.",
]) {
  test(
    "detects typographic or plural hold without altering source: " + hold,
    () => {
      const facts = parse(
        "Payment due: 15 January 2027\n" + hold + "\nAmount due: RM350.00",
      );
      assert.equal(facts.amount, "");
      assert.equal(facts.deadline, "");
      assert.equal(facts.evidence[0], hold);
      assert.match(facts.warning, /payment-hold/);
      assert.equal(
        localAnswer("How much is due?", facts, en),
        "Not clear from this letter",
      );
    },
  );
}
