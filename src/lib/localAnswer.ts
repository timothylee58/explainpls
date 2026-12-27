import { safety, unknown, type Facts, type Say } from "../copy.ts";

type Topic = "amount" | "deadline" | "action" | "summary" | "safety";
type Reply = { topic?: Topic; answer: string; excerpt?: string };

function subject(q: string): Topic | undefined {
  if (/\b(scam|safe|real|tipu|palsu|penipuan|selamat)\b|骗|騙|安全/i.test(q))
    return "safety";
  if (
    /\b(when|time|deadline|date|bila|tarikh)\b|什么时候|幾時|日期|到期|几号/i.test(
      q,
    )
  )
    return "deadline";
  if (
    /amount|much|owe\b|berapa|jumlah|amaun|金额|金額|多少|幾多|钱|錢/i.test(q)
  )
    return "amount";
  if (/\bdue\b/i.test(q)) return "deadline";
  if (/\b(why|about|what is|kenapa|maksud)\b|关于|咩事/i.test(q))
    return "summary";
  if (
    /\b(next|do|how|pay|buat|bayar|apa|bagaimana|macam mana)\b|要|做|办/i.test(
      q,
    )
  )
    return "action";
}

// Resolve short follow-ups against a topic, never a number supplied in chat.
export function localAnswer(
  question: string,
  facts: Facts,
  t: Say,
  previous?: Topic,
): Reply {
  const q = question.trim();
  const clarify = t(
    "Do you mean the amount, the date or the next step?",
    "Maksud anda jumlah, tarikh atau langkah seterusnya?",
    "您想问金额、日期还是下一步？",
    "你想問金額、日期定係下一步？",
  );
  let topic = subject(q);
  if (
    topic !== "amount" &&
    topic !== "deadline" &&
    topic !== "safety" &&
    /repeat|again|say that|ulang|sekali lagi|再说|再講|多次/i.test(q)
  ) {
    topic = previous;
  }
  if (topic === "safety")
    return {
      topic,
      answer: [facts.warning, safety(t)].filter(Boolean).join(" "),
    };

  const late =
    /\b(late|later|after|miss|missed|overdue|penalty|lewat|terlepas|denda)\b|罚|罰|逾期|遲|错过|錯過/i.test(
      q,
    );
  const instalments = /instal|in parts|ansuran|分期/i.test(q);
  if (late || instalments) {
    const reference = instalments ? "amount" : "deadline";
    const value = facts[reference];
    const reminder =
      value && (previous === reference || topic === reference)
        ? reference === "deadline"
          ? t(
              "The date shown is " + value + ". ",
              "Tarikh yang tertera ialah " + value + ". ",
              "列出的日期是 " + value + "。",
              "列出嘅日期係 " + value + "。",
            )
          : t(
              "The amount shown is " + value + ". ",
              "Jumlah yang tertera ialah " + value + ". ",
              "列出的金额是 " + value + "。",
              "列出嘅金額係 " + value + "。",
            )
        : "";
    const unknownTerms = instalments
      ? t(
          "I can’t tell from this letter if you can pay in instalments. ",
          "Saya tak dapat pastikan sama ada bayaran ansuran dibenarkan. ",
          "我无法从信中确认能否分期付款。",
          "我睇唔出封信有冇話可以分期畀錢。",
        )
      : t(
          "I can’t tell from this letter what happens if you miss the deadline. ",
          "Saya tak dapat pastikan apa yang berlaku jika anda terlepas tarikh akhir. ",
          "我无法从信中确认错过截止日期会有什么后果。",
          "我睇唔出封信有冇講過咗限期會點。",
        );
    return {
      topic: reference,
      answer:
        reminder +
        unknownTerms +
        t(
          "Check with the sender through an official channel.",
          "Semak dengan pengirim melalui saluran rasmi.",
          "请通过官方渠道向发件人核实。",
          "請用官方渠道向寄件人查詢。",
        ),
    };
  }

  if (
    /where.*(say|show|find|see|written|mentioned)|di mana.*(tulis|nyata|lihat|nampak)|哪里写|哪儿写|邊度寫|邊度睇/i.test(
      q,
    )
  ) {
    const field = topic === "amount" || topic === "deadline" ? topic : previous;
    if (field !== "amount" && field !== "deadline") return { answer: clarify };
    const value = facts[field];
    if (!value) return { topic: field, answer: unknown(t) };
    const excerpt = facts.evidence.find(
      (line) => line.includes(value) && line.length <= 220,
    );
    if (excerpt)
      return {
        topic: field,
        answer: t(
          "Look for this line on your letter.",
          "Cari baris ini pada surat anda.",
          "请在信中查找这一行。",
          "請喺封信搵呢一行。",
        ),
        excerpt,
      };
    return {
      topic: field,
      answer: t(
        "Look for " +
          value +
          " on the original letter. The wording or date format may differ.",
        "Cari " +
          value +
          " pada surat asal. Perkataan atau format tarikh mungkin berbeza.",
        "请在原信中查找 " + value + "。措辞或日期格式可能不同。",
        "請喺原信搵 " + value + "。用字或者日期格式可能唔同。",
      ),
    };
  }
  if (!topic) return { answer: clarify };
  return { topic, answer: facts[topic] || unknown(t) };
}
