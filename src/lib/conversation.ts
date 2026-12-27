import type { Facts } from "../copy";

export type Turn = { question: string; answer: string };
export const questionLimit = 400;
export const answerLimit = 800;
const historyLimit = 4;

export function redact(text: string) {
  return text.replace(
    /(?:https?:\/\/|www\.)\S+|\S+@\S+|\b\d(?:[ -]?\d){7,}\b/gi,
    "[…]",
  );
}

// Apply the same allowlist before sending to Convex and again at the public action.
export function followUp(
  facts: Omit<Facts, "evidence">,
  question: string,
  history: Turn[] = [],
) {
  const clean = (s: string, limit = 500) => redact(s.slice(0, limit)).trim();
  return {
    facts: {
      title: clean(facts.title),
      summary: clean(facts.summary),
      amount: clean(facts.amount),
      deadline: clean(facts.deadline),
      action: clean(facts.action),
      warning: clean(facts.warning),
    },
    history: history.slice(-historyLimit).map((turn) => ({
      question: clean(turn.question, questionLimit),
      answer: clean(turn.answer, answerLimit),
    })),
    question: clean(question, questionLimit),
  };
}
