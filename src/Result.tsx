import { useEffect, useRef, useState } from "react";
import {
  Bookmark,
  Check,
  Send,
  Mic,
  Square,
  Volume2,
  Video,
  ShieldAlert,
  CalendarDays,
  Wallet,
  ChevronDown,
  Eraser,
} from "lucide-react";
import {
  languages,
  quickQuestions,
  safety,
  unknown,
  type Lang,
  type Say,
  type Reading,
} from "./copy";
import { api, client, type Services } from "./client";
import { encodeRecordedVoice } from "./voice";
import {
  maxVoiceSeconds,
  supportsAssemblyLanguage,
} from "../convex/voicePolicy";
import { followUp, questionLimit, type Turn } from "./lib/conversation";
import { localAnswer } from "./lib/localAnswer";

type Message = Turn & ReturnType<typeof localAnswer> & { fallback: boolean };

type Props = {
  reading: Reading;
  original: string;
  lang: Lang;
  t: Say;
  services: Services;
  saved: boolean;
  save: () => void;
  clearChat: () => void;
};
type Recognition = {
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: (e: { results: { transcript: string }[][] }) => void;
  onerror: () => void;
  onend: () => void;
};
function Voice({
  t,
  lang,
  mic,
  receive,
}: {
  t: Say;
  lang: Lang;
  mic: boolean;
  receive: (s: string) => void;
}) {
  const [state, set] = useState<"idle" | "ready" | "record" | "wait" | "error">(
    "idle",
  );
  const stop = useRef<() => void>(() => {}),
    cleanup = useRef<() => void>(() => {});
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      cleanup.current();
    };
  }, []);
  async function start() {
    set("record");
    const error = () => set("error");
    try {
      if (!mic) {
        const voice = window as typeof window & {
          SpeechRecognition?: new () => Recognition;
          webkitSpeechRecognition?: new () => Recognition;
        };
        const Speech = voice.SpeechRecognition || voice.webkitSpeechRecognition;
        if (!Speech) return error();
        const r = new Speech();
        r.lang = { ms: "ms-MY", en: "en-MY", zh: "zh-CN", yue: "zh-HK" }[lang];
        r.onresult = (e) => {
          receive(e.results[0][0].transcript);
          set("idle");
        };
        r.onerror = error;
        r.onend = () => set((s) => (s === "record" ? "idle" : s));
        stop.current = () => r.stop();
        cleanup.current = () => r.abort();
        r.start();
        return;
      }
      set("wait");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const release = () => stream.getTracks().forEach((track) => track.stop());
      cleanup.current = release;
      if (!mounted.current) {
        release();
        return;
      }
      const rec = new MediaRecorder(stream),
        chunks: Blob[] = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      stop.current = () => {
        if (rec.state === "recording") rec.stop();
      };
      const timer = window.setTimeout(
        () => stop.current(),
        maxVoiceSeconds * 1000,
      );
      cleanup.current = () => {
        clearTimeout(timer);
        stop.current();
        release();
      };
      rec.onstop = async () => {
        clearTimeout(timer);
        release();
        if (!mounted.current) return;
        set("wait");
        try {
          const clip = await encodeRecordedVoice(
            new Blob(chunks, { type: rec.mimeType }),
          );
          if (!mounted.current) return;
          const text = await client!.action(api.providers.transcribe, {
            clip,
            lang,
          });
          if (mounted.current) {
            receive(text);
            set("idle");
          }
        } catch {
          error();
        }
      };
      rec.start();
      set("record");
    } catch {
      cleanup.current();
      error();
    }
  }
  return (
    <>
      <button
        type="button"
        className={"link speak " + state}
        disabled={state === "wait"}
        onClick={() =>
          state === "record"
            ? stop.current()
            : set(state === "ready" ? "idle" : "ready")
        }
      >
        {state === "record" ? (
          <>
            <Square />
            {t("Stop recording", "Henti rakaman", "停止录音", "停止錄音")}
          </>
        ) : (
          <>
            <Mic />
            {state === "wait"
              ? "…"
              : t("Ask by voice", "Tanya dengan suara", "语音提问", "用語音問")}
          </>
        )}
      </button>
      {state === "ready" && (
        <div className="fine">
          <p>
            {t(
              "Audio goes to ",
              "Audio dihantar kepada ",
              "语音交由以下服务处理 ",
              "語音交畀以下服務處理 ",
            )}
            {mic
              ? "AssemblyAI"
              : t(
                  "your browser’s speech service",
                  "perkhidmatan suara pelayar",
                  "浏览器语音服务",
                  "瀏覽器語音服務",
                )}
            .
          </p>
          <button className="btn secondary" onClick={() => void start()}>
            {t("Start recording", "Mula rakam", "开始录音", "開始錄音")}
          </button>
        </div>
      )}
      {state === "error" && (
        <p role="alert" className="fine">
          {t(
            "Voice input unavailable. Check microphone access or type below.",
            "Semak kebenaran mikrofon atau taip soalan.",
            "请检查麦克风权限，或打字提问。",
            "請檢查咪嘅權限，或者打字提問。",
          )}
        </p>
      )}
    </>
  );
}
export function Result({
  reading: r,
  original,
  t,
  services,
  lang,
  saved,
  save,
  clearChat,
}: Props) {
  const f = r.facts;
  const [q, question] = useState(""),
    [thread, chat] = useState<Message[]>([]),
    [pending, wait] = useState("");
  const newest = useRef<HTMLDivElement>(null);
  useEffect(() => {
    newest.current?.scrollIntoView({ block: "nearest" });
  }, [thread, pending]);
  const [media, play] = useState<{
    busy?: boolean;
    url?: string;
    video?: boolean;
    error?: boolean;
  }>({});
  const online = r.source === "ai" && services.ai;
  const last = thread[thread.length - 1];
  const where = t(
    "Where does it say that?",
    "Di mana tertulisnya?",
    "哪里写了？",
    "邊度寫㗎？",
  );
  async function send(value: string) {
    const ask = value.trim().slice(0, questionLimit);
    if (!ask || pending) return;
    wait(ask);
    question("");
    const local = localAnswer(
      ask,
      r.source === "ai" ? { ...f, evidence: [] } : f,
      t,
      last?.topic,
    );
    const message: Message = { ...local, question: ask, fallback: false };
    if (online) {
      try {
        message.answer = await client!.action(api.providers.ask, {
          ...followUp(
            f,
            ask,
            thread.filter((turn) => !turn.fallback),
          ),
          lang,
        });
      } catch {
        message.fallback = true;
      }
    }
    chat((prev) => [...prev, message]);
    wait("");
  }
  async function narrate(text: string, video = false) {
    play({ busy: true });
    try {
      play({
        url: await client!.action(api.providers.narrate, {
          text: text.slice(0, 750),
          lang: r.lang,
          video,
        }),
        video,
      });
    } catch {
      play({ error: true });
    }
  }
  const narration = [f.summary, f.amount, f.deadline, f.action]
    .filter(Boolean)
    .join(" ");
  return (
    <div className="results">
      <article className="panel">
        <div className="row">
          <span className="tag">
            {r.source === "sample"
              ? t("Sample letter", "Surat contoh", "样本信件", "信件樣本")
              : r.source === "ai"
                ? "Gemini"
                : t(
                    "On-device reading",
                    "Bacaan peranti",
                    "本机阅读",
                    "本機閱讀",
                  )}
          </span>
          <button className="link" onClick={save} aria-pressed={saved}>
            {saved ? <Check /> : <Bookmark />}
            {saved
              ? t("Saved", "Disimpan", "已保存", "已儲存")
              : t("Save to history", "Simpan", "保存到历史", "儲存紀錄")}
          </button>
        </div>
        <h2>{f.title}</h2>
        {r.lang !== lang && (
          <p className="fine">
            {languages[r.lang]} ·{" "}
            {t("Saved language", "Bahasa asal", "原始语言", "原本語言")}
          </p>
        )}
        <p className="summary">{f.summary}</p>
        <div className="facts">
          {[
            t("Amount due", "Amaun perlu dibayar", "应付金额", "應付金額"),
            t("Important date", "Tarikh penting", "重要日期", "重要日期"),
          ].map((s, i) => (
            <div key={i}>
              <span>
                {i ? <CalendarDays /> : <Wallet />}
                {s}
              </span>
              <strong>
                {(i ? f.deadline : f.amount) ||
                  (r.source === "sample" && !i
                    ? t(
                        "No amount due shown",
                        "Tiada amaun dinyatakan",
                        "未列应付金额",
                        "冇列出金額",
                      )
                    : unknown(t))}
              </strong>
            </div>
          ))}
        </div>
        {f.unconfirmed && (
          <p className="fine">
            {t(
              "Aina saw an amount or date that this device couldn’t confirm, so it’s hidden. Check the original letter.",
              "Aina nampak amaun atau tarikh yang peranti ini tidak dapat sahkan, jadi ia disembunyikan. Semak surat asal.",
              "Aina 看到的金额或日期未能在本机核实，所以已隐藏。请查看原信。",
              "Aina 見到嘅金額或日期喺本機核實唔到，所以收埋咗。請睇返原信。",
            )}
          </p>
        )}
        <h3>
          {t("What to do next", "Langkah seterusnya", "下一步", "下一步")}
        </h3>
        <p>{f.action || unknown(t)}</p>
        {f.warning && (
          <p className="error">
            <ShieldAlert />
            {f.warning}
          </p>
        )}
        {f.evidence.length > 0 && (
          <details>
            <summary>
              {t(
                "Show me where",
                "Lihat petikan",
                "查看原文摘录",
                "睇原文摘錄",
              )}
              <ChevronDown />
            </summary>
            {f.evidence.map((s, i) => (
              <blockquote key={i}>{s}</blockquote>
            ))}
          </details>
        )}
        {(r.text || original) && (
          <details>
            <summary>
              {t(
                "View original letter",
                "Lihat surat asal",
                "查看原信",
                "睇原信",
              )}
              <ChevronDown />
            </summary>
            {original && <img alt={f.title} src={original} />}
            <p className="letter">
              {r.text?.split("\n").map((line, i) => (
                <span key={i}>
                  {f.evidence.includes(line.trim()) ? (
                    <mark>{line}</mark>
                  ) : (
                    line
                  )}
                  {"\n"}
                </span>
              ))}
            </p>
          </details>
        )}
        <p className="fine">{safety(t)}</p>
      </article>
      <aside className="panel">
        <div className="intro">
          <img src="/aina.png" alt="" />
          <h3>{t("Ask Aina", "Tanya Aina", "问 Aina", "問 Aina")}</h3>
        </div>
        {services.speech && (
          <>
            <div className="row">
              <button
                className="link"
                disabled={media.busy}
                onClick={() => void narrate(narration)}
              >
                <Volume2 />
                {t("Listen", "Dengar", "听解说", "聽解說")}
              </button>
              {services.video && (
                <button
                  className="link"
                  disabled={media.busy}
                  onClick={() => void narrate(narration, true)}
                >
                  <Video />
                  {t("Watch video", "Tonton video", "看视频", "睇影片")}
                </button>
              )}
            </div>
            <p className="fine">
              {media.busy
                ? t(
                    "Preparing your explanation…",
                    "Menyediakan penerangan…",
                    "正在准备解说…",
                    "準備解說中…",
                  )
                : t(
                    "Narration sends the summary to Hedra.",
                    "Teks narasi dihantar ke Hedra.",
                    "朗读内容会发送给 Hedra。",
                    "旁白文字會傳畀 Hedra。",
                  )}
            </p>
            {media.url &&
              (media.video ? (
                <video controls playsInline autoPlay src={media.url} />
              ) : (
                <audio controls autoPlay src={media.url} />
              ))}
            {media.error && (
              <p role="alert">
                {t(
                  "Playback unavailable.",
                  "Main balik gagal.",
                  "暂时无法播放。",
                  "暫時播唔到。",
                )}
              </p>
            )}
          </>
        )}
        {online ? (
          <p className="fine">
            {t(
              "When you ask, Gemini receives your question, the summary and up to four recent questions and answers.",
              "Apabila anda bertanya, Gemini menerima soalan, ringkasan dan sehingga empat soal jawab terkini.",
              "提问时，Gemini 会收到您的问题、摘要和最近最多四轮问答。",
              "提問時，Gemini 會收到你嘅問題、摘要同最近最多四輪問答。",
            )}
          </p>
        ) : (
          <p>
            {t(
              "What would you like to know?",
              "Apa yang anda ingin tahu?",
              "您想了解什么？",
              "你想知啲咩？",
            )}
          </p>
        )}
        {quickQuestions(t).map((s) => (
          <button
            className="choice"
            key={s}
            disabled={!!pending}
            onClick={() => void send(s)}
          >
            {s}
          </button>
        ))}
        <div
          role="log"
          aria-label={t(
            "Chat with Aina",
            "Sembang dengan Aina",
            "与 Aina 的对话",
            "同 Aina 嘅對話",
          )}
        >
          {thread.map(({ answer: a, question: q, fallback, excerpt }, i) => (
            <div
              key={i}
              ref={!pending && i === thread.length - 1 ? newest : null}
              className="message"
            >
              <b>{q}</b>
              {fallback && (
                <span className="fine">
                  {t(
                    "Gemini is unavailable. This answer comes from your device.",
                    "Gemini tidak tersedia. Jawapan ini daripada peranti anda.",
                    "Gemini 暂时不可用。以下是本机回答。",
                    "Gemini 暫時用唔到。以下係本機回答。",
                  )}
                </span>
              )}
              <p>{a}</p>
              {excerpt && <blockquote>{excerpt}</blockquote>}
              {services.speech && (
                <button
                  className="link"
                  onClick={() => void narrate(a)}
                  disabled={media.busy}
                >
                  <Volume2 />
                  {t("Listen", "Dengar", "听解说", "聽解說")}
                </button>
              )}
            </div>
          ))}
          {pending && (
            <div className="message" ref={newest}>
              <b>{pending}</b>
              <p>
                {t(
                  "Aina is reading…",
                  "Aina sedang membaca…",
                  "Aina 正在阅读…",
                  "Aina 睇緊…",
                )}
              </p>
            </div>
          )}
        </div>
        {!online &&
          !pending &&
          (last?.topic === "amount" || last?.topic === "deadline") &&
          f[last.topic] &&
          last.answer === f[last.topic] && (
            <button className="choice" onClick={() => void send(where)}>
              {where}
            </button>
          )}
        <div className="row chat-actions">
          <Voice
            lang={lang}
            t={t}
            mic={services.mic && supportsAssemblyLanguage(lang)}
            receive={(text) => question(text.slice(0, questionLimit))}
          />
          {(last || pending) && (
            <button type="button" className="link" onClick={clearChat}>
              <Eraser />
              {t("Clear chat", "Padam sembang", "清空对话", "清除對話")}
            </button>
          )}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send(q);
          }}
        >
          <input
            aria-label={t(
              "Your question",
              "Soalan anda",
              "您的问题",
              "你嘅問題",
            )}
            placeholder={
              last
                ? t("Ask a follow-up", "Tanya lagi", "继续提问", "繼續問")
                : t("Type a question", "Taip soalan", "输入问题", "輸入問題")
            }
            value={q}
            maxLength={questionLimit}
            onChange={(e) => question(e.target.value)}
          />
          <button
            disabled={!q.trim() || !!pending}
            aria-label={t("Send", "Hantar", "发送", "傳送")}
          >
            <Send />
          </button>
        </form>
      </aside>
    </div>
  );
}
