export const languages = {
  en: "English",
  ms: "Bahasa Melayu",
  zh: "中文",
  yue: "廣東話",
};
export type Lang = keyof typeof languages;
export type Say = (
  english: string,
  malay: string,
  chinese: string,
  cantonese: string,
) => string;
export const words =
  (l: Lang): Say =>
  (en, ms, zh, yue) =>
    ({ en, ms, zh, yue })[l];
export const categories = (t: Say) => [
  { name: "LHDN", sub: t("Tax notice", "Notis cukai", "税务通知", "稅務通知") },
  { name: "JPJ", sub: t("Road tax", "Cukai jalan", "路税提醒", "路稅提醒") },
  {
    name: t("Bank", "Bank", "银行", "銀行"),
    sub: t("Account update", "Kemas kini akaun", "账户更新", "戶口更新"),
  },
  {
    name: t("Utilities", "Utiliti", "水电费", "水電費"),
    sub: t("Electricity bill", "Bil elektrik", "电费单", "電費單"),
  },
];
export type Facts = {
  title: string;
  summary: string;
  amount: string;
  deadline: string;
  action: string;
  evidence: string[];
  warning: string;
  unconfirmed?: boolean;
};
export type Reading = {
  id: string;
  lang: Lang;
  source: "sample" | "local" | "ai";
  sample?: number;
  text?: string;
  facts: Facts;
};
export const sampleText = [
  "LHDN • CONTOH\nNotis baki cukai pendapatan\nBaki cukai yang perlu dibayar: RM350.00\nTarikh akhir bayaran: 31 Januari 2027\nSila semak rekod cukai anda di portal MyTax sebelum membuat bayaran.",
  "JPJ • CONTOH\nPeringatan pembaharuan cukai jalan\nTarikh tamat lesen kenderaan motor: 15 Februari 2027\nSila semak perlindungan insurans kenderaan sebelum memperbaharui lesen.",
  "Bank Contoh • SAMPLE\nReview of customer details\nPlease review your contact details by 10 March 2027.\nYou can check your details in the bank’s mobile app. No payment is required.",
  "Tenaga Contoh • CONTOH\nBil elektrik\nJumlah perlu dibayar: RM82.00\nTarikh akhir bayaran: 20 Januari 2027\nSila semak bacaan meter sebelum membuat bayaran.",
];
export function sample(i: number, lang: Lang): Reading {
  const t = words(lang),
    cat = categories(t)[i],
    text = sampleText[i];
  const summary = [
    t(
      "This notice says there is income tax left to pay.",
      "Notis ini menyatakan masih ada baki cukai pendapatan.",
      "通知显示还有未缴的所得税。",
      "呢封信話仲有入息稅未交。",
    ),
    t(
      "Your road tax is due for renewal. The date below is when it expires.",
      "Cukai jalan anda perlu diperbaharui sebelum tarikh tamat di bawah.",
      "您的路税即将到期，需要续期。",
      "你嘅路稅就快到期，要續期。",
    ),
    t(
      "The bank wants you to check your contact details. It is not asking for money.",
      "Bank meminta anda menyemak maklumat perhubungan. Tiada bayaran diperlukan.",
      "银行请您确认联络资料，无需付款。",
      "銀行請你核對聯絡資料，唔使畀錢。",
    ),
    t(
      "This bill shows the amount due for electricity used.",
      "Bil ini menunjukkan jumlah bayaran untuk elektrik yang digunakan.",
      "这是您使用电力的账单，列出了应付电费。",
      "呢張電費單列明你要交幾多電費。",
    ),
  ][i];
  const action = [
    t(
      "Check the balance in MyTax before making any payment.",
      "Semak baki di MyTax sebelum membuat bayaran.",
      "付款前，请先在 MyTax 确认余额。",
      "畀錢之前，先去 MyTax 核對結欠。",
    ),
    t(
      "Check your vehicle insurance before renewing your road tax.",
      "Semak insurans kenderaan sebelum memperbaharui cukai jalan.",
      "更新路税前，请先检查车辆保险。",
      "續路稅之前，先查吓架車嘅保險。",
    ),
    t(
      "Open your usual banking app and check your contact details.",
      "Buka aplikasi bank anda dan semak maklumat perhubungan.",
      "打开平时使用的银行应用，确认联络资料。",
      "打開你平時用嘅銀行程式，核對聯絡資料。",
    ),
    t(
      "Compare the bill with your meter reading before paying.",
      "Bandingkan bil dengan bacaan meter sebelum membayar.",
      "付款前，请核对账单和电表读数。",
      "畀錢之前，對一對張單同電錶讀數。",
    ),
  ][i];
  const deadline = new Intl.DateTimeFormat(
    { en: "en-GB", ms: "ms-MY", zh: "zh-CN", yue: "zh-HK" }[lang],
    { dateStyle: "long" },
  ).format(new Date(2027, [0, 1, 2, 0][i], [31, 15, 10, 20][i]));
  return {
    id: "sample-" + i,
    lang,
    source: "sample",
    sample: i,
    text,
    facts: {
      title: cat.name + " · " + cat.sub,
      summary,
      amount: ["RM350.00", "", "", "RM82.00"][i],
      deadline,
      action,
      evidence: text.split("\n").slice(2),
      warning: "",
    },
  };
}
export const unknown = (t: Say) =>
  t(
    "Not clear from this letter",
    "Tidak jelas dalam surat",
    "信中没有明确说明",
    "封信冇講清楚",
  );
export const safety = (t: Say) =>
  t(
    "Verify the sender independently before paying or sharing personal details.",
    "Sahkan pengirim melalui saluran rasmi sebelum membayar atau berkongsi maklumat peribadi.",
    "付款或提供个人资料前，请通过官方渠道核实发件人。",
    "畀錢或提供個人資料之前，請用官方渠道確認寄件人。",
  );
export function localFacts(raw: string, lang: Lang): Facts {
  const t = words(lang),
    sourceLines = raw.split(/\r?\n/).map((l) => l.trim()),
    lines = sourceLines.filter(Boolean);
  const matchers = [
    /LHDN|HASiL\b|cukai pendapatan|income tax/i,
    /\bJPJ\b|cukai jalan|road tax|motor vehicle|jabatan pengangkutan/i,
    /\bbank\b|banking|maybank|cimb/i,
    /bil elektrik|electricity|bil air|water bill|tenaga nasional|\bTNB\b/i,
  ];
  const kind = matchers.findIndex((r) => r.test(raw));
  // Only extract explicitly labelled fields. Generic totals and balances may
  // be credits, receipts or historical values rather than amounts owed.
  const due =
    /\b(?:due date|payment due|pay by|no later than|deadline|expiry|expires|(?:pay|renew|review|submit|respond|reply).{0,45}\b(?:by|before)|tarikh (?:akhir|tamat|luput)|selewat.lewatnya|bayar (?:pada|sebelum))\b/i;
  const owed =
    /\b(?:amount due|balance due|outstanding(?: amount| balance)?|total (?:amount due|due|payable)|please pay|amount payable|(?:baki|jumlah|amaun)(?: [a-z]+){0,5} (?:perlu|mesti) dibayar|jumlah bayaran (?:tertunggak|perlu dibayar)|tunggakan)\b/i;
  const money =
    /\b(?:RM|MYR)[\t\p{Zs}]*[+-]?[\t\p{Zs}]*\d[\d.,]*(?:[\t\p{Zs}]+\d[\d.,]*)*(?:[a-zA-Z0-9_]+)?(?:[/–—-][^\s]*)?/giu;
  const date =
    /\b(?:\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}(?:[/.-]\d+)*|\d{1,2}\s+[a-z]+\s+\d{2,4})\b/gi;
  const monthNames = [
    ["jan", "january", "januari"],
    ["feb", "february", "februari"],
    ["mar", "march", "mac"],
    ["apr", "april"],
    ["may", "mei"],
    ["jun", "june"],
    ["jul", "july", "julai"],
    ["aug", "august", "ogo", "ogos"],
    ["sep", "sept", "september"],
    ["oct", "october", "okt", "oktober"],
    ["nov", "november"],
    ["dec", "december", "dis", "disember"],
  ];
  function validMoney(token: string) {
    // A single trailing sentence period is punctuation, but never accept
    // a prefix of a malformed currency token (e.g. RM350.5 or RM1,23.00).
    // Valid comma, NBSP, or narrow-NBSP grouping is retained verbatim.
    // Reject mixed/invalid grouping instead of silently shortening a value.
    const whole = token.replace(/\.$/, "");
    return /^(?:RM|MYR)[\t\p{Zs}]*(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,3}(?:\u00a0\d{3})+|\d{1,3}(?:\u202f\d{3})+)(?:\.\d{2})?$/iu.test(
      whole,
    )
      ? whole
      : "";
  }
  function validDate(token: string) {
    let day: number, month: number, year: number;
    const numeric = /^(\d{1,4})([/.-])(\d{1,2})\2(\d{1,4})$/.exec(token);
    if (numeric) {
      const [, first, , second, third] = numeric;
      if (first.length === 4 && third.length <= 2) {
        [year, month, day] = [Number(first), Number(second), Number(third)];
      } else if (first.length <= 2 && third.length === 4) {
        [day, month, year] = [Number(first), Number(second), Number(third)];
        // Without an explicit date format, a date such as 03/04/2027
        // could mean two different days. Keep it in the source only.
        if (day <= 12 && month <= 12 && day !== month) return "";
      } else return "";
    } else {
      const named = /^(\d{1,2})\s+([a-z]+)\s+(\d{4})$/i.exec(token);
      if (!named) return "";
      day = Number(named[1]);
      month =
        monthNames.findIndex((names) =>
          names.includes(named[2].toLowerCase()),
        ) + 1;
      year = Number(named[3]);
    }
    if (year < 1000 || year > 9999 || month < 1 || month > 12 || day < 1)
      return "";
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    return day <= days[month - 1] ? token : "";
  }
  const find = (
    label: RegExp,
    re: RegExp,
    validate: (token: string) => string,
  ) => {
    const sources = lines.filter((line) => label.test(line));
    const tokens = sources.flatMap((line) => line.match(re) || []);
    const values = tokens.map(validate);
    const distinct = [...new Set(values)];
    const value =
      tokens.length && values.every(Boolean) && distinct.length === 1
        ? distinct[0]
        : "";
    return { value, sources };
  };
  const amountResult = find(owed, money, validMoney);
  const deadlineResult = find(due, date, validDate);

  // Counterevidence may be on a different line from a labelled amount.
  // A conservative v1 treats refund, settled and payment-hold language as
  // blocking both payment fields, rather than guessing which clause wins.
  const paymentStops = [
    // English: negative/settled balance, explicit payment hold, refund.
    /\b(?:no (?:amount|balance|payment) (?:is )?(?:due|required|outstanding|needed)|no outstanding (?:amount|balance)|nothing (?:is )?due|paid in full|already paid|has been paid|settled in full|already settled)\b/i,
    /\b(?:(?:do not|must not|don't|never) (?:make |send |submit |proceed with )?(?:any |a |the )?(?:payments?|pay)|(?:amount|balance|payments?) (?:is |are |has been |have been )?(?:disputed|on hold|held|suspended|waived|cancelled|canceled))\b/i,
    /\b(?:refund(?:ed|s)?|credit balance)\b/i,
    // Malay: refund/overpayment, negative/settled balance, hold/dispute.
    /\b(?:bayaran balik|pemulangan wang|lebihan bayaran)\b/i,
    /\b(?:(?:tiada|tidak ada) (?:baki|bayaran|jumlah) (?:perlu dibayar|tertunggak|diperlukan)|tiada (?:tunggakan|baki tertunggak)|tidak perlu (?:membuat )?bayar(?:an)?|(?:telah|sudah) (?:dibayar|bayar)|bayaran penuh diterima)\b/i,
    /\b(?:jangan (?:buat |membuat |teruskan )?bayar(?:an)?|bayaran (?:ditangguh(?:kan)?|digantung|dipertikaikan|dibatalkan)|(?:amaun|jumlah|baki) (?:dipertikaikan|dibatalkan))\b/i,
  ];
  // Match within contiguous text blocks so a soft OCR/paste line break
  // cannot turn a payment hold into an apparent instruction to pay.
  // Blank lines remain boundaries; punctuation is never stripped.
  const paymentCounterevidence: string[] = [];
  let block: { original: string; start: number; end: number }[] = [];
  let matching = "";
  const finishBlock = () => {
    const decisive = new Set<number>();
    for (const stop of paymentStops) {
      for (const match of matching.matchAll(
        new RegExp(stop.source, stop.flags + "g"),
      )) {
        const end = match.index + match[0].length;
        block.forEach((line, index) => {
          if (line.start < end && line.end > match.index) decisive.add(index);
        });
      }
    }
    for (const index of [...decisive].sort((a, b) => a - b))
      paymentCounterevidence.push(block[index].original);
    block = [];
    matching = "";
  };
  for (const original of sourceLines) {
    if (!original) {
      finishBlock();
      continue;
    }
    // Normalize only for detection, never the displayed evidence.
    const normalized = original
      .replace(/[’‘ʼ]/g, "'")
      .replace(/[\t\p{Zs}]+/gu, " ");
    if (matching) matching += " ";
    const start = matching.length;
    matching += normalized;
    block.push({ original, start, end: matching.length });
  }
  finishBlock();
  const paymentBlocked = paymentCounterevidence.length > 0;
  const amount = paymentBlocked ? "" : amountResult.value;
  const deadline = paymentBlocked ? "" : deadlineResult.value;
  const risk = lines.find((line) =>
    /\b(?:otp|tac|pin|password|kata laluan)\b|bit\.ly|tinyurl|personal account|akaun peribadi/i.test(
      line,
    ),
  );
  // Preserve decisive source lines first, even when the extracted value
  // is unknown. Do not allow routine requests to displace counterevidence.
  const evidence = [
    ...(risk ? [risk] : []),
    ...paymentCounterevidence,
    ...amountResult.sources,
    ...deadlineResult.sources,
    ...lines.filter((line) =>
      /sila|please|hendaklah|must |required/i.test(line),
    ),
  ];
  const topic = [
    t("income tax", "cukai pendapatan", "所得税", "入息稅"),
    t(
      "vehicle or licence matters",
      "kenderaan atau lesen",
      "车辆或驾照",
      "車輛或牌照",
    ),
    t("banking", "perbankan", "银行业务", "銀行服務"),
    t("utilities", "bil utiliti", "水电费", "水電費"),
  ][kind];
  const summary = topic
    ? t(
        "This appears to be about " + topic + ".",
        "Surat ini mungkin tentang " + topic + ".",
        "这封信可能与" + topic + "有关。",
        "呢封信可能同" + topic + "有關。",
      )
    : t(
        "I could not identify the type of letter.",
        "Jenis surat tidak dapat dikenal pasti.",
        "我无法确定信件类型。",
        "我未能確認信件類型。",
      );
  const request = lines.find((l) =>
    /please|sila|hendaklah|must |required|kindly/i.test(l),
  );
  let action = amount
    ? t(
        "Compare the amount with your records. Check the date on the original.",
        "Bandingkan jumlah dengan rekod anda. Semak tarikh pada surat asal.",
        "请核对金额和原件上的日期。",
        "請核對金額同原信嘅日期。",
      )
    : t(
        "Check the highlighted lines and confirm the request with the sender.",
        "Semak petikan dan sahkan permintaan dengan pengirim.",
        "请查看摘录并向发件人确认要求。",
        "請睇返摘錄，再同寄件人確認要求。",
      );
  if (!risk && request) {
    if (
      /contact details|maklumat (hubungan|perhubungan)|nombor telefon/i.test(
        request,
      )
    )
      action = t(
        "Check your contact details through the organisation’s usual app or office.",
        "Semak maklumat perhubungan melalui aplikasi atau pejabat rasmi.",
        "请通过官方应用或办事处核对联络资料。",
        "請用官方程式或去辦事處核對聯絡資料。",
      );
    else if (/insurans|insurance/i.test(request))
      action = t(
        "Check your insurance details with your insurer.",
        "Semak butiran insurans dengan syarikat insurans anda.",
        "请向保险公司核对保险资料。",
        "請同保險公司核對保險資料。",
      );
    else if (/meter/i.test(request))
      action = t(
        "Compare the meter reading with your bill.",
        "Bandingkan bacaan meter dengan bil anda.",
        "请把电表读数与账单核对。",
        "請核對錶上讀數同張單。",
      );
    else if (/mytax/i.test(request) && kind === 0)
      action = t(
        "Check your tax records by opening MyTax directly.",
        "Buka MyTax sendiri untuk menyemak rekod cukai anda.",
        "请直接打开 MyTax 核对税务记录。",
        "請直接打開 MyTax 核對稅務紀錄。",
      );
  }
  const paymentWarning = paymentBlocked
    ? t(
        "The letter contains refund, settled-balance or payment-hold wording. The amount and date are not clear. Verify with the organisation directly before acting.",
        "Surat mengandungi maklumat bayaran balik, baki yang telah dijelaskan atau penangguhan bayaran. Amaun dan tarikh tidak jelas. Sahkan terus dengan organisasi sebelum bertindak.",
        "信中提到退款、已结清款项或暂停付款。金额与日期不明确。行动前请直接向有关机构核实。",
        "封信提到退款、已清繳款項或者暫停付款。金額同日期唔清楚。行動之前請直接同有關機構核實。",
      )
    : "";
  const securityWarning = risk
    ? t(
        "Check this line carefully. Never share passwords or security codes.",
        "Semak baris ini. Jangan kongsi kata laluan atau kod keselamatan.",
        "请注意这行内容。切勿透露密码或验证码。",
        "小心呢行字。唔好透露密碼或驗證碼。",
      )
    : "";
  if (risk || paymentBlocked) action = safety(t);
  return {
    title:
      categories(t)[kind]?.name ||
      t("Your letter", "Surat anda", "您的信件", "你嘅信"),
    summary,
    amount,
    deadline,
    action,
    evidence: [...new Set(evidence)].slice(0, 6),
    warning: [paymentWarning, securityWarning].filter(Boolean).join(" "),
  };
}
export function quickQuestions(t: Say) {
  return [
    t(
      "What do I do next?",
      "Apa perlu saya buat?",
      "下一步怎么办？",
      "下一步點做？",
    ),
    t(
      "When is it due?",
      "Bila tarikh akhir?",
      "截止日期是什么时候？",
      "幾時到期？",
    ),
    t("How much is it?", "Berapakah jumlahnya?", "多少钱？", "幾多錢？"),
  ];
}
export function localAnswer(question: string, f: Facts, t: Say) {
  const q = question.toLowerCase();
  if (/scam|tipu|palsu|safe|real|penipuan|骗|騙/.test(q))
    return (f.warning + " " + safety(t)).trim();
  if (/late|after|lewat|罚|罰|逾期|遲|instal|ansuran|分期/.test(q))
    return unknown(t) + ". " + safety(t);
  if (/when|time|deadline|bila|tarikh|什么时候|幾時|日期|到期/.test(q))
    return f.deadline || unknown(t);
  if (/amount|much|berapa|jumlah|金額|几|多少|幾多|钱|錢/.test(q))
    return f.amount || unknown(t);
  if (/due|date/.test(q)) return f.deadline || unknown(t);
  if (/why|about|what is|kenapa|maksud|关于|咩事/.test(q)) return f.summary;
  if (/next|do |how|pay|buat|bayar|apa|bagaimana|macam mana|要|做|办/.test(q))
    return f.action;
  return t(
    "I can check the amount, date or next step. Try a question above.",
    "Saya boleh semak jumlah, tarikh atau langkah seterusnya. Cuba soalan di atas.",
    "我能帮您查看金额、日期或下一步。请试试上面的问题。",
    "我可以幫你查金額、日期或下一步。試吓上面嘅問題。",
  );
}
