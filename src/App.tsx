import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Camera,
  Upload,
  History,
  LockKeyhole,
  ChevronDown,
  Globe,
  ShieldCheck,
  CircleHelp,
  Trash2,
  Check,
  FileText,
  CarFront,
  Landmark,
  Zap,
  ArrowLeft,
  ImagePlus,
  Type,
  ScanLine,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "./components/ui/dialog";
import { Scene } from "./Scene";
import {
  categories,
  languages,
  localFacts,
  sample,
  words,
  type Reading,
  type Lang,
  type Say,
} from "./copy";
import {
  useServices,
  client,
  api,
  readHere,
  jpeg,
  type Services,
} from "./client";
import { Result } from "./Result";

type Modal =
  | "history"
  | "help"
  | "language"
  | "camera"
  | "privacy"
  | "text"
  | "size"
  | "invalid"
  | null;
const icons = [FileText, CarFront, Landmark, Zap];
const historyKey = "explainpls.saved.v1";
function loadHistory(): Reading[] {
  try {
    const saved = JSON.parse(localStorage.getItem(historyKey) || "[]");
    return Array.isArray(saved)
      ? saved.filter((r) => r?.facts && r.lang in languages && r.id)
      : [];
  } catch {
    return [];
  }
}
export default function App() {
  const [lang, setLang] = useState<Lang>("en");
  const [scale, size] = useState(1);
  const [modal, show] = useState<Modal>(null);
  const [reading, open] = useState<Reading | null>(null);
  const [session, setSession] = useState(0);
  const clearChat = () => setSession((current) => current + 1);
  const [history, remember] = useState(loadHistory);
  const [failed, fail] = useState(false);
  const [photo, preview] = useState("");
  const [draft, draftText] = useState("");
  const [original, picture] = useState("");
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const services = useServices();
  const t = words(lang);
  const back = t(
    "Back to home",
    "Kembali ke laman utama",
    "返回首页",
    "返首頁",
  );
  const help = t("How it works", "Cara guna", "使用方法", "使用方法");
  const privacy = t("Privacy", "Privasi", "隐私", "私隱");
  const historyTitle = t("History", "Sejarah", "历史记录", "紀錄");
  const upload = t(
    "Upload a letter",
    "Muat naik surat",
    "上传信件",
    "上載信件",
  );
  const camera = t("Take a photo", "Ambil gambar", "拍照", "影相");
  const textSize = t("Text size", "Saiz teks", "字体大小", "字體大小");
  const pasted = t(
    "Paste letter text",
    "Tampal teks surat",
    "粘贴信件内容",
    "貼上信件內容",
  );
  const titles = {
    history: historyTitle,
    help,
    language: t("Choose a language", "Pilih bahasa", "选择语言", "揀語言"),
    camera,
    privacy,
    text: pasted,
    size: textSize,
    invalid: t(
      "Try another photo",
      "Cuba gambar lain",
      "请换一张照片",
      "請換一張相",
    ),
  };
  useEffect(() => {
    document.documentElement.lang = {
      ms: "ms",
      en: "en",
      zh: "zh-Hans",
      yue: "yue-Hant",
    }[lang];
    document.documentElement.style.fontSize = scale * 100 + "%";
    document.documentElement.dataset.zoom = scale > 1 ? "large" : "normal";
  }, [lang, scale]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [reading?.id, photo]);
  function updateHistory(r: Reading[]) {
    try {
      if (!r.length) localStorage.removeItem(historyKey);
      else localStorage.setItem(historyKey, JSON.stringify(r));
      remember(r);
      fail(false);
    } catch {
      fail(true);
    }
  }
  function goHome() {
    clearChat();
    open(null);
    picture("");
    preview("");
    draftText("");
    show(null);
    fail(false);
  }
  function changeLang(l: Lang) {
    setLang(l);
    show(null);
    if (reading?.sample != null) open(sample(reading.sample, l));
    else if (reading?.source === "local" && reading.text)
      open({ ...reading, lang: l, facts: localFacts(reading.text, l) });
  }
  async function select(file?: File) {
    if (!file) return;
    try {
      const img = await jpeg(file);
      goHome();
      preview(img);
    } catch {
      show("invalid");
    }
  }
  function finish(r: Reading) {
    open(r);
    picture(photo);
    preview("");
    show(null);
    draftText("");
  }
  function local(text: string) {
    finish({
      id: crypto.randomUUID(),
      lang,
      source: "local",
      facts: localFacts(text, lang),
      text,
    });
  }
  const saved = history.some((h) => h.id === reading?.id);
  const storageError = failed && (
    <p role="alert" className="error">
      {t(
        "Could not change history. Check your browser settings.",
        "Tidak dapat mengubah sejarah. Semak pelayar.",
        "无法更改历史记录，请检查浏览器设置。",
        "改唔到紀錄，請檢查瀏覽器設定。",
      )}
    </p>
  );
  return (
    <>
      <header>
        <div className="wrap top">
          <button
            onClick={goHome}
            className="brand"
            aria-label={"ExplainPls · " + back}
          >
            <img src="/mail.svg" alt="" />
            <span>
              Explain<span>Pls</span>
            </span>
          </button>
          <nav>
            <button
              onClick={() => show("history")}
              aria-label={historyTitle}
              className="navbtn"
            >
              <History />
              <span>{historyTitle}</span>
            </button>
            <i />
            <button
              className="navbtn sizectl"
              onClick={() => show("size")}
              aria-label={textSize}
            >
              <span aria-hidden>
                A<b>A</b>
              </span>
            </button>
            <button
              className="navbtn language"
              aria-label={titles.language}
              onClick={() => show("language")}
            >
              <Globe />
              <span className="full-lang">{languages[lang]}</span>
              <span className="short-lang">
                {{ en: "EN", ms: "BM", zh: "中文", yue: "粵" }[lang]}
              </span>
              <ChevronDown size={17} />
            </button>
          </nav>
        </div>
      </header>
      <main>
        {!reading && !photo ? (
          <div
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              void select(e.dataTransfer.files[0]);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
          >
            <section className={"hero " + (drag ? "drag" : "")}>
              <div className="wrap split">
                <div className="pitch">
                  <h1>
                    {t("Your letter,", "Surat anda,", "一封信，", "一封信，")}
                    <br />
                    <em>
                      {t(
                        "made simple.",
                        "mudah difahami.",
                        "轻松读懂。",
                        "輕鬆睇明。",
                      )}
                    </em>
                  </h1>
                  <p>
                    {t(
                      "Take a photo or upload an official letter. Aina will explain it in your language and answer your questions.",
                      "Ambil gambar atau muat naik surat rasmi. Aina akan terangkan dalam bahasa anda dan jawab soalan anda.",
                      "拍照或上传公函。Aina 会用您的语言解释内容，回答您的问题。",
                      "影低或上載公函。Aina 會用你嘅語言解釋內容，解答你嘅問題。",
                    )}
                  </p>
                </div>
                <Scene
                  hello={t(
                    "Hi, I’m Aina!",
                    "Hai, saya Aina!",
                    "您好，我是 Aina！",
                    "你好，我係 Aina！",
                  )}
                  onHello={() => show("help")}
                />
                <div className="start">
                  <div className="actions">
                    <button
                      className="btn primary"
                      onClick={() => show("camera")}
                    >
                      <Camera />
                      {camera}
                    </button>
                    <button
                      className="btn secondary"
                      onClick={() => input.current?.click()}
                    >
                      <Upload />
                      {upload}
                    </button>
                  </div>
                  <button className="quiet" onClick={() => show("privacy")}>
                    <LockKeyhole />
                    {t(
                      "Private by default. No sign-up needed.",
                      "Privasi terjaga. Tak perlu daftar.",
                      "默认不保存，无需注册。",
                      "預設唔儲存，毋須登記。",
                    )}
                  </button>
                </div>
              </div>
            </section>
            <section className="wrap samples">
              <div className="sectiontitle">
                <h2>
                  {t(
                    "Try a sample letter",
                    "Cuba surat contoh",
                    "试读样本信件",
                    "試睇信件樣本",
                  )}
                </h2>
                <button className="link" onClick={() => show("help")}>
                  <CircleHelp />
                  {help}
                </button>
              </div>
              <div className="samples-grid">
                {categories(t).map((cat, i) => {
                  const Icon = icons[i];
                  return (
                    <button
                      className={"sample cat" + i}
                      key={i}
                      onClick={() => finish(sample(i, lang))}
                    >
                      <span className="symbol">
                        <Icon />
                      </span>
                      <span className="labels">
                        <strong>{cat.name}</strong>
                        <span>{cat.sub}</span>
                      </span>
                      <ArrowRight className="arrow" />
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        ) : (
          <div className="wrap workspace">
            <button className="link back" onClick={goHome}>
              <ArrowLeft />
              {back}
            </button>
            {reading ? (
              <>
                <Result
                  key={JSON.stringify([reading.id, lang, session])}
                  {...{
                    services,
                    reading,
                    original,
                    saved,
                    t,
                    lang,
                    clearChat,
                  }}
                  save={() => {
                    if (saved)
                      updateHistory(history.filter((h) => h.id !== reading.id));
                    else {
                      const safe = {
                        ...reading,
                        text: undefined,
                        facts: { ...reading.facts, evidence: [] },
                      };
                      updateHistory([safe, ...history]);
                    }
                  }}
                />
                {storageError}
              </>
            ) : (
              <Review
                key={photo}
                {...{ photo, t, lang, services, finish, local }}
                replace={() => input.current?.click()}
              />
            )}
          </div>
        )}
      </main>
      <footer>
        <div className="wrap foot">
          <span>
            <ShieldCheck />
            {t(
              "Independent service. Not a government agency.",
              "Perkhidmatan bebas, bukan agensi kerajaan.",
              "独立服务，非政府机构。",
              "獨立服務，並非政府機構。",
            )}
          </span>
          <div>
            <button onClick={() => show("text")}>{pasted}</button>
            <button onClick={() => show("privacy")}>{privacy}</button>
          </div>
        </div>
      </footer>
      <input
        type="file"
        hidden
        ref={input}
        accept="image/png,image/jpeg,image/webp,image/heic,image/heif"
        onChange={(e) => {
          void select(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <Dialog
        open={modal !== null}
        onOpenChange={(v) => {
          if (!v) {
            show(null);
            draftText("");
          }
        }}
      >
        <DialogContent className="popup">
          <DialogTitle>{modal && titles[modal]}</DialogTitle>
          <DialogDescription className="sr-only">ExplainPls</DialogDescription>
          {modal === "language" &&
            (Object.keys(languages) as Lang[]).map((l) => (
              <button
                key={l}
                className="choice"
                lang={l}
                onClick={() => changeLang(l)}
              >
                {languages[l]}
                {l === "yue" ? " · Beta" : ""}
                {lang === l && <Check />}
              </button>
            ))}
          {modal === "size" &&
            [1, 1.15, 1.3].map((s, i) => (
              <button
                className="choice"
                key={s}
                onClick={() => {
                  size(s);
                  show(null);
                }}
                style={{ fontSize: s + "rem" }}
              >
                <Type />
                {
                  [
                    t("Standard", "Biasa", "标准", "標準"),
                    t("Large", "Besar", "大", "大"),
                    t("Extra large", "Lebih besar", "特大", "特大"),
                  ][i]
                }
                {scale === s && <Check />}
              </button>
            ))}
          {modal === "history" && (
            <>
              <p>
                {t(
                  "Only summaries you save are kept in this browser. Anyone using it can see them.",
                  "Hanya ringkasan yang anda simpan kekal dalam pelayar ini. Pengguna lain boleh melihatnya.",
                  "此浏览器只保留您选择保存的摘要。共用浏览器的人也可以看到。",
                  "只會喺呢個瀏覽器儲存你揀嘅摘要。其他使用者都睇到。",
                )}
              </p>
              {!history.length ? (
                <div className="empty">
                  <History />
                  {t(
                    "No saved letters yet",
                    "Belum ada surat disimpan",
                    "还没有保存的信",
                    "未有儲存嘅信",
                  )}
                </div>
              ) : (
                history.map((r) => (
                  <div className="stored" key={r.id}>
                    <button
                      className="choice"
                      onClick={() => {
                        goHome();
                        setLang(r.lang);
                        open(
                          r.sample === undefined ? r : sample(r.sample, r.lang),
                        );
                      }}
                    >
                      {r.facts.title}
                      <ArrowRight />
                    </button>
                    <button
                      className="delete"
                      aria-label={
                        t("Delete", "Padam", "删除", "刪除") +
                        " " +
                        r.facts.title
                      }
                      onClick={() =>
                        updateHistory(history.filter((h) => h.id !== r.id))
                      }
                    >
                      <Trash2 />
                    </button>
                  </div>
                ))
              )}
              {storageError}
            </>
          )}
          {modal === "camera" && (
            <CameraView
              t={t}
              onPhoto={(p) => {
                goHome();
                preview(p);
              }}
              choose={() => input.current?.click()}
            />
          )}
          {modal === "invalid" && (
            <>
              <p>
                {t(
                  "Choose a clear JPG, PNG or WebP photo up to 12 MB.",
                  "Pilih gambar JPG, PNG atau WebP sehingga 12 MB.",
                  "请选择不超过 12 MB 的 JPG、PNG 或 WebP 照片。",
                  "請揀 12 MB 以內嘅 JPG、PNG 或 WebP 相片。",
                )}
              </p>
              <button
                className="btn primary"
                onClick={() => input.current?.click()}
              >
                {upload}
              </button>
            </>
          )}
          {modal === "text" && (
            <>
              <textarea
                rows={7}
                value={draft}
                onChange={(e) => draftText(e.target.value)}
                placeholder={pasted}
                maxLength={10000}
              />
              <button
                className="btn primary"
                disabled={draft.trim().length < 15}
                onClick={() => local(draft.trim())}
              >
                {t(
                  "Read on this device",
                  "Baca di peranti ini",
                  "在此设备上阅读",
                  "喺呢部裝置閱讀",
                )}
              </button>
            </>
          )}
          {modal === "help" && (
            <>
              <div className="intro">
                <img alt="" src="/aina.png" />
                {t(
                  "I’m Aina, your letter assistant.",
                  "Saya Aina, pembantu surat anda.",
                  "我是 Aina，您的读信助手。",
                  "我係 Aina，你嘅讀信助手。",
                )}
              </div>
              <ol>
                {[
                  t(
                    "Take a clear photo of one page, or choose a sample. Cover personal details first.",
                    "Ambil gambar jelas satu muka surat atau pilih contoh. Tutup maklumat peribadi.",
                    "遮住个人资料，拍下一页清晰的信件，或选择样本。",
                    "遮住私人資料，影低一頁清晰嘅信，或者揀樣本。",
                  ),
                  t(
                    "Check the explanation against the original. The on-device reader looks for dates and amounts in English and Malay.",
                    "Bandingkan ringkasan dengan surat. Pembaca peranti mencari tarikh dan jumlah dalam BM dan Inggeris.",
                    "请对照原文核实摘要。本机可查找英文和马来文中的日期和金额。",
                    "請對照原文核對摘要。本機可以搵英文同馬來文嘅日期同金額。",
                  ),
                  t(
                    "Ask about the letter by typing or using the microphone where supported.",
                    "Taip soalan atau gunakan mikrofon jika disokong.",
                    "打字提问，或在支持的设备上使用麦克风。",
                    "打字提問，支援嘅裝置亦可用咪。",
                  ),
                ].map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
              <button
                className="btn primary"
                onClick={() => {
                  goHome();
                  open(sample(0, lang));
                }}
              >
                {t("Try a sample", "Cuba contoh", "试读样本", "試睇樣本")}
                <ArrowRight />
              </button>
            </>
          )}
          {modal === "privacy" && (
            <>
              <p>
                {t(
                  "No account is needed. On-device reading keeps photos here. Only saved summaries go into this browser’s history. You can delete them from History.",
                  "Tiada akaun diperlukan. Bacaan peranti menyimpan gambar di sini sahaja. Ringkasan pilihan anda boleh dipadam dalam Sejarah.",
                  "无需注册。本机阅读时照片留在设备上。您可以在历史记录中删除保存在此浏览器的摘要。",
                  "唔使登記。本機閱讀時相片會留喺裝置。可以喺紀錄刪除已儲存嘅摘要。",
                )}
              </p>
              <p>
                {t(
                  "Send to Gemini uploads a photo to Google Gemini, and the text this device read from it to the app's server, which uses it only to check amounts and dates. Amounts and dates appear only when this device reads them too. Optional voice tools send speech to AssemblyAI or your browser’s voice service, and narration text to Hedra. Hide personal details before use.",
                  "Hantar ke Gemini memuat naik gambar kepada Google Gemini, dan teks yang dibaca oleh peranti ini kepada pelayan aplikasi, yang menggunakannya hanya untuk menyemak amaun dan tarikh. Amaun dan tarikh hanya dipaparkan jika peranti ini turut membacanya. Alat suara pilihan menghantar suara kepada AssemblyAI atau pelayar, dan teks narasi kepada Hedra. Tutup butiran peribadi dahulu.",
                  "“发送给 Gemini”会将照片上传至 Google Gemini，并将本机读到的文字发给应用服务器，仅用于核对金额和日期。只有本机也读到的金额和日期才会显示。可选语音工具会将语音发给 AssemblyAI 或浏览器语音服务，将朗读内容发给 Hedra。请先遮盖个人资料。",
                  "「傳畀 Gemini」會將相片上載去 Google Gemini，並將本機讀到嘅文字傳畀應用伺服器，只用嚟核對金額同日期。只有本機都讀到嘅金額同日期先會顯示。自選語音工具會將語音傳畀 AssemblyAI 或瀏覽器語音服務，旁白文字會傳畀 Hedra。請先遮住私人資料。",
                )}
              </p>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function CameraView({
  t,
  onPhoto,
  choose,
}: {
  t: Say;
  onPhoto: (s: string) => void;
  choose: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [status, set] = useState("waiting");
  const phone = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let closed = false,
      stream: MediaStream | undefined;
    void (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1920 },
            height: { ideal: 1440 },
          },
        });
        if (closed) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        video.current!.srcObject = stream;
        await video.current!.play();
        if (!closed) set("ready");
      } catch {
        if (!closed) set("error");
      }
    })();
    return () => {
      closed = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);
  return (
    <>
      <video
        className={status === "ready" ? "camera" : "hidden"}
        ref={video}
        autoPlay
        muted
        playsInline
      />
      <p>
        {status === "error"
          ? t(
              "Camera unavailable. Choose a photo instead.",
              "Kamera tidak tersedia. Pilih gambar.",
              "无法使用相机，请选择照片。",
              "用唔到相機，請揀相。",
            )
          : t(
              "Fit the whole page in the frame. Cover any personal details.",
              "Pastikan seluruh halaman kelihatan. Tutup butiran peribadi.",
              "请拍摄完整的一页，遮住个人信息。",
              "請影晒成頁，遮住私人資料。",
            )}
      </p>
      {status === "ready" ? (
        <button
          className="btn primary"
          onClick={() => {
            const v = video.current!,
              c = document.createElement("canvas");
            c.width = v.videoWidth;
            c.height = v.videoHeight;
            c.getContext("2d")!.drawImage(v, 0, 0);
            onPhoto(c.toDataURL("image/jpeg", 0.9));
          }}
        >
          <Camera />
          {t("Capture", "Ambil gambar", "拍照", "影相")}
        </button>
      ) : (
        <button
          className="btn secondary"
          onClick={() => phone.current?.click()}
        >
          <Camera />
          {t(
            "Use device camera",
            "Guna kamera peranti",
            "使用设备相机",
            "用裝置相機",
          )}
        </button>
      )}
      <input
        ref={phone}
        type="file"
        hidden
        capture="environment"
        accept="image/*"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file)
            void jpeg(file)
              .then(onPhoto)
              .catch(() => set("error"));
        }}
      />
      <button className="link" onClick={choose}>
        <ImagePlus />
        {t("Choose a photo", "Pilih gambar", "选择照片", "揀相")}
      </button>
    </>
  );
}

function Review({
  t,
  lang,
  services,
  photo,
  finish,
  local,
  replace,
}: {
  t: Say;
  lang: Lang;
  services: Services;
  photo: string;
  finish: (r: Reading) => void;
  local: (s: string) => void;
  replace: () => void;
}) {
  const [busy, set] = useState(""),
    [error, warn] = useState("");
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);
  async function read(ai: boolean) {
    set(t("Reading…", "Membaca…", "正在阅读…", "閱讀緊…"));
    warn("");
    const unclear = t(
      "I couldn’t read that clearly. Try a closer, brighter photo or paste the text.",
      "Saya tidak dapat membacanya. Cuba gambar lebih jelas atau tampal teks.",
      "无法清楚读取。请重拍清晰的照片，或粘贴文字。",
      "睇唔清楚，請影近啲、光啲，或者貼上文字。",
    );
    try {
      if (ai && client) {
        // The phone's own reading is the independent check on Gemini's amount and date.
        const ocr = await readHere(photo, (p) => set(p + "%")).catch(() => "");
        set(t("Reading…", "Membaca…", "正在阅读…", "閱讀緊…"));
        const bytes = await (await fetch(photo)).arrayBuffer();
        const facts = await client.action(api.providers.explain, {
          lang,
          photo: bytes,
          local: ocr,
        });
        if (!facts) {
          warn(unclear);
          return;
        }
        if (live.current)
          finish({ source: "ai", id: crypto.randomUUID(), lang, facts });
      } else {
        const txt = await readHere(photo, (p) => set(p + "%"));
        if (live.current) local(txt);
      }
    } catch {
      warn(
        ai
          ? t(
              "Gemini couldn’t complete the reading. Try reading on this device or come back later.",
              "Gemini tidak dapat menyelesaikan bacaan. Cuba baca di peranti ini atau cuba lagi nanti.",
              "Gemini 未能完成解读。请尝试在本机阅读，或稍后再试。",
              "Gemini 暫時解讀唔到。請試吓喺本機閱讀，或者遲啲再試。",
            )
          : unclear,
      );
    } finally {
      set("");
    }
  }
  return (
    <div className="review panel">
      <img
        src={photo}
        alt={t("Letter preview", "Pratonton surat", "信件预览", "信件預覽")}
      />
      <div>
        <h2>
          {t(
            "Is your letter clear?",
            "Adakah surat jelas?",
            "信件清楚吗？",
            "封信清唔清楚？",
          )}
        </h2>
        <p>
          {t(
            "Check the whole page is visible and personal details are covered.",
            "Pastikan seluruh halaman jelas dan butiran peribadi ditutup.",
            "请确保整页清晰可见，并遮住个人资料。",
            "請確保成頁清楚，並遮住私人資料。",
          )}
        </p>
        <button
          className="btn primary"
          disabled={!!busy}
          onClick={() => void read(false)}
        >
          <ScanLine />
          {busy ||
            t(
              "Read on this device",
              "Baca di peranti ini",
              "在本机阅读",
              "喺本機閱讀",
            )}
        </button>
        <p className="fine">
          {t(
            "Basic reading for English and Malay. Your photo stays here.",
            "Bacaan asas BM dan Inggeris. Gambar kekal di sini.",
            "基础阅读支持英文和马来文，照片留在本机。",
            "支援英文同馬來文基本閱讀，相片留喺本機。",
          )}
        </p>
        {services.ai && (
          <>
            <p className="fine">
              {t(
                "Google may charge for AI reading. Only send a copy with personal and confidential details removed.",
                "Google mungkin mengenakan caj untuk bacaan AI. Hantar salinan tanpa butiran peribadi dan sulit sahaja.",
                "Google 可能会收取智能解读费用。请只发送已删除个人及机密信息的副本。",
                "Google 可能會收取 AI 解讀費用。請只傳送已刪除個人同機密資料嘅副本。",
              )}
            </p>
            <button
              disabled={!!busy}
              className="btn secondary"
              onClick={() => void read(true)}
            >
              {t(
                "Send to Gemini for AI explanation",
                "Hantar ke Gemini untuk penjelasan AI",
                "发送给 Gemini 智能解读",
                "傳畀 Gemini 智能解讀",
              )}
            </button>
          </>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button disabled={!!busy} className="link" onClick={replace}>
          <ImagePlus />
          {t(
            "Choose another photo",
            "Pilih gambar lain",
            "重选照片",
            "揀另一張相",
          )}
        </button>
      </div>
    </div>
  );
}
