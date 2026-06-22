"use client";

import { useEffect, useMemo, useState } from "react";

type ToneMode = "Официально" | "Дружелюбно" | "Сухо" | "С драмой";
type LanguageMode = "RU" | "EN";
type AccentColor = "#c8ff2d" | "#6ef0d4" | "#ff5fc4" | "#ffb84d";

type BugReport = {
  title: string;
  steps: string[];
  actualResult: string;
  expectedResult: string;
  severity: string;
  environment: string;
  reproducibility: string;
  missingInfo: string[];
};

type HistoryItem = {
  id: string;
  raw: string;
  report: BugReport;
  createdAt: string;
};

const sampleInput =
  "если нажать сохранить в карточке клиента без заполненного телефона форма зависает и ошибка не показывается";

const initialReport: BugReport = {
  title: "Форма клиента зависает при сохранении без заполненного телефона",
  steps: [
    "Открыть карточку клиента.",
    "Оставить поле телефона пустым.",
    "Нажать кнопку сохранения."
  ],
  actualResult: "Форма зависает, сообщение об ошибке не отображается.",
  expectedResult: "Пользователь должен увидеть понятную ошибку валидации или успешное сохранение допустимых данных.",
  severity: "Средняя",
  environment: "Не указано",
  reproducibility: "Не указано",
  missingInfo: ["Раздел системы", "Роль пользователя", "Частота воспроизведения"]
};

const accentPalettes: Record<AccentColor, { lime: string; lime2: string }> = {
  "#c8ff2d": { lime: "oklch(0.92 0.18 120)", lime2: "oklch(0.86 0.21 125)" },
  "#6ef0d4": { lime: "oklch(0.85 0.13 200)", lime2: "oklch(0.78 0.16 205)" },
  "#ff5fc4": { lime: "oklch(0.78 0.22 340)", lime2: "oklch(0.72 0.24 345)" },
  "#ffb84d": { lime: "oklch(0.87 0.16 80)",  lime2: "oklch(0.80 0.18 75)"  },
};
const accentLabels: Record<AccentColor, string> = {
  "#c8ff2d": "Lime",
  "#6ef0d4": "Cyan",
  "#ff5fc4": "Magenta",
  "#ffb84d": "Amber",
};

const THINK_STEPS = [
  "разбираю описание",
  "определяю компонент и контекст",
  "воспроизвожу шаги · Given/When/Then",
  "оцениваю severity и окружение",
  "причёсываю заголовок и стиль",
];

const RING_R = 48;
const RING_C = 2 * Math.PI * RING_R;

function formatMarkdown(r: BugReport) {
  return `## ${r.title}

**Шаги воспроизведения**
${r.steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}

**Фактический результат**
${r.actualResult}

**Ожидаемый результат**
${r.expectedResult}

**Severity:** ${r.severity}
**Окружение:** ${r.environment}
**Воспроизводимость:** ${r.reproducibility}

**Чего не хватает**
${r.missingInfo.map(i => `- ${i}`).join("\n")}`;
}

function isUnset(v: string) {
  return !v || v === "Не указано" || v === "Not specified" || v.endsWith("не указан.");
}

export default function Home() {
  const [raw, setRaw] = useState(sampleInput);
  const [report, setReport] = useState<BugReport>(initialReport);
  const [tone, setTone] = useState<ToneMode>("Официально");
  const [language, setLanguage] = useState<LanguageMode>("RU");
  const [accent, setAccent] = useState<AccentColor>("#c8ff2d");
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [copied, setCopied] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [thinkLog, setThinkLog] = useState<string[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusError, setStatusError] = useState(false);
  const [isClientReady, setIsClientReady] = useState(false);
  const [activeModel, setActiveModel] = useState<string>("");

  const markdown = useMemo(() => formatMarkdown(report), [report]);

  const checks = useMemo(() => [
    {
      label: "Шаги воспроизведения",
      detail: `${report.steps.length} шагов`,
      status: report.steps.length >= 2 ? "ok" : "warn"
    },
    {
      label: "Фактический результат",
      detail: !isUnset(report.actualResult) ? "есть" : "уточнить",
      status: !isUnset(report.actualResult) ? "ok" : "warn"
    },
    {
      label: "Ожидаемый результат",
      detail: !isUnset(report.expectedResult) ? "есть" : "уточнить",
      status: !isUnset(report.expectedResult) ? "ok" : "warn"
    },
    {
      label: "Окружение",
      detail: !isUnset(report.environment) ? report.environment : "не указано",
      status: !isUnset(report.environment) ? "ok" : "warn"
    },
    {
      label: "Воспроизводимость",
      detail: !isUnset(report.reproducibility) ? report.reproducibility : "уточнить",
      status: !isUnset(report.reproducibility) ? "ok" : "warn"
    },
    {
      label: "Скриншот / запись",
      detail: "не приложено",
      status: "bad"
    },
  ] as const, [report]);

  const qualityScore = useMemo(() => {
    const ok   = checks.filter(c => c.status === "ok").length;
    const warn = checks.filter(c => c.status === "warn").length;
    return Math.min(100, ok * 16 + warn * 5);
  }, [checks]);

  const ringOffset = RING_C * (1 - qualityScore / 100);

  // Apply accent to CSS vars + update favicon
  useEffect(() => {
    const p = accentPalettes[accent];
    document.documentElement.style.setProperty("--lime",   p.lime);
    document.documentElement.style.setProperty("--lime-2", p.lime2);

    const svgFavicon = [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">',
      `<rect width="32" height="32" rx="8" fill="${accent}"/>`,
      '<g fill="none" stroke="#0a0c08" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">',
      '<rect x="10" y="8" width="12" height="17" rx="6"/>',
      '<path d="M13 14.5l2 2 4-4"/>',
      '<path d="M16 4v3"/>',
      '<path d="M7.5 10l2 2M24.5 10l-2 2"/>',
      '<path d="M6 17h3M23 17h3"/>',
      '<path d="M7.5 24l2-2M24.5 24l-2-2"/>',
      '</g></svg>',
    ].join("");

    const blob = new Blob([svgFavicon], { type: "image/svg+xml" });
    const url  = URL.createObjectURL(blob);

    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement("link");
      link.rel  = "icon";
      link.type = "image/svg+xml";
      document.head.appendChild(link);
    }
    const prev = link.href;
    link.href = url;

    return () => { if (prev.startsWith("blob:")) URL.revokeObjectURL(prev); };
  }, [accent]);

  // Load history
  useEffect(() => {
    setIsClientReady(true);
    try {
      const saved = window.localStorage.getItem("bug-beautifier-history");
      if (saved) {
        const parsed = JSON.parse(saved) as HistoryItem[];
        setHistory(Array.isArray(parsed) ? parsed : []);
      }
    } catch {
      window.localStorage.removeItem("bug-beautifier-history");
    }
  }, []);

  // Save history
  useEffect(() => {
    if (isClientReady)
      window.localStorage.setItem("bug-beautifier-history", JSON.stringify(history.slice(0, 8)));
  }, [history, isClientReady]);

  function saveReport(next: BugReport) {
    setReport(next);
    setHistory(items => [
      { id: crypto.randomUUID(), raw, report: next, createdAt: new Date().toLocaleString("ru-RU") },
      ...items,
    ]);
  }

  async function beautify() {
    if (!raw.trim() || isLoading) return;

    setIsLoading(true);
    setIsThinking(true);
    setThinkLog([]);
    setElapsed(0);
    setStatusMessage(null);
    setStatusError(false);

    const t0 = Date.now();
    const timer = setInterval(() => setElapsed(Date.now() - t0), 100);
    const stepTimers: ReturnType<typeof setTimeout>[] = [];
    THINK_STEPS.forEach((step, i) => {
      stepTimers.push(
        setTimeout(() => setThinkLog(prev => [...prev, step]), 350 + i * 480)
      );
    });

    try {
      const res = await fetch("/api/beautify-bug", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ raw, language, tone }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null) as { error?: string } | null;
        throw new Error(err?.error ?? "AI не смог обработать баг. Попробуй ещё раз.");
      }

      const data = await res.json() as { report?: BugReport; model?: string };
      if (!data.report) throw new Error("AI вернул пустой ответ.");

      saveReport(data.report);
      setActiveModel(data.model ?? "AI");
      setStatusMessage(`Готово · ${data.model ?? "AI"}`);
    } catch (err) {
      setStatusError(true);
      setStatusMessage(err instanceof Error ? err.message : "AI сейчас недоступен.");
    } finally {
      clearInterval(timer);
      stepTimers.forEach(clearTimeout);
      setIsLoading(false);
      setTimeout(() => setIsThinking(false), 400);
    }
  }

  async function copy(text: string, label: string) {
    await navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 1400);
  }

  const tones: ToneMode[] = ["Официально", "Дружелюбно", "Сухо", "С драмой"];
  const accents: AccentColor[] = ["#c8ff2d", "#6ef0d4", "#ff5fc4", "#ffb84d"];

  return (
    <>
      {/* TOPBAR */}
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark">
              <svg viewBox="0 0 24 24" fill="none" stroke="#0a0c08" strokeWidth="2.4"
                strokeLinecap="round" strokeLinejoin="round" width="20" height="20">
                <path d="M12 3v2M5 7l1.5 1.5M19 7l-1.5 1.5M3 14h2M19 14h2M7 21l1.5-1.5M17 21l-1.5-1.5" />
                <rect x="7" y="6" width="10" height="13" rx="5" />
                <path d="M9.5 11.5l1.5 1.5 3.5-3.5" />
              </svg>
            </div>
            <div>
              <h1>Bug Beautifier <span className="ver mono">v0.5</span></h1>
              <div className="crumb">QA Console / Issue Polisher</div>
            </div>
          </div>

          <div className="topbar-chips">
            <div className="swatches" role="radiogroup" aria-label="Цвет акцента">
              {accents.map(color => (
                <button
                  key={color}
                  className="sw"
                  style={{ "--c": color } as React.CSSProperties}
                  aria-label={accentLabels[color]}
                  aria-checked={accent === color ? "true" : "false"}
                  title={accentLabels[color]}
                  onClick={() => setAccent(color)}
                />
              ))}
            </div>

            <span className="chip">
              <span className="dot" /><b>Jira</b> · QA-PRJ
            </span>

            {activeModel ? (
              <span className="chip cyan">
                <span className="dot" />{activeModel}
              </span>
            ) : (
              <span className="chip mute">
                <span className="dot" />готов к работе
              </span>
            )}

            <span className={`chip ${isClientReady ? "" : "mute"}`}>
              <span className="dot" />{isClientReady ? "JS активен" : "загрузка..."}
            </span>
          </div>
        </div>
      </header>

      {/* MAIN */}
      <main className="shell">

        {/* LEFT: INPUT */}
        <section className="panel col-left">
          <div className="panel-hd">
            <div>
              <div className="eyebrow">01 · Что у вас сломалось</div>
              <h2>Опишите как умеете</h2>
            </div>
            <span className="chip mute mono" style={{ padding: "5px 9px" }}>
              <span className="dot" />draft
            </span>
          </div>

          <div className="panel-body">
            <div className="field">
              <textarea
                value={raw}
                onChange={e => setRaw(e.target.value)}
                onKeyDown={e => {
                  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") void beautify();
                }}
                placeholder="ну короче захожу значит в корзину а там товара нет хотя я его точно добавлял вчера..."
                aria-label="Сырое описание бага"
              />
              <div className="field-foot">
                <span>
                  <kbd>⌘</kbd><kbd>↵</kbd> отправить · <kbd>⇧</kbd><kbd>↵</kbd> абзац
                </span>
                <span className="count mono">{raw.length} / 2 000</span>
              </div>
            </div>

            <div className="field-meta">
              <div>
                <span className="label-xs">Тон отчёта</span>
                <div className="row tight">
                  {tones.map(t => (
                    <button
                      key={t}
                      className={`pill${tone === t ? " active" : ""}`}
                      onClick={() => setTone(t)}
                    >{t}</button>
                  ))}
                </div>
              </div>

              <div className="two">
                <div>
                  <span className="label-xs">Язык</span>
                  <button
                    className="select-btn"
                    onClick={() => setLanguage(l => l === "RU" ? "EN" : "RU")}
                  >
                    <span>{language === "RU" ? "RU · Русский" : "EN · English"}</span>
                    <span className="caret mono">▾</span>
                  </button>
                </div>
                <div>
                  <span className="label-xs">Severity</span>
                  <button className="select-btn" disabled>
                    <span className="sev-dot" style={{ background: "var(--amber)" }} />
                    <span style={{ flex: 1, textAlign: "left" }}>Авто</span>
                    <span className="caret mono">▾</span>
                  </button>
                </div>
              </div>
            </div>

            <button
              className={`cta${isThinking ? " thinking" : ""}`}
              onClick={() => void beautify()}
              disabled={!raw.trim() || isLoading}
            >
              {isThinking ? (
                <>
                  <span className="dots"><i /><i /><i /></span>
                  <span>Думаю над багом</span>
                  <span className="mono" style={{ marginLeft: 6, opacity: 0.7, fontSize: 12 }}>
                    {(elapsed / 1000).toFixed(1)}s
                  </span>
                </>
              ) : (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14M5 12l4-4M5 12l4 4" />
                    <path d="M15 4l1.5 3 3 1.5-3 1.5L15 13l-1.5-3-3-1.5 3-1.5L15 4z"
                      fill="currentColor" stroke="none" />
                  </svg>
                  <span>Причесать баг</span>
                </>
              )}
            </button>

            {statusMessage && (
              <div className={`status-msg${statusError ? " error" : ""}`}>
                {statusMessage}
              </div>
            )}

            <div className="ai-note">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v4M12 16h.01" />
              </svg>
              Не делитесь персональными данными клиентов.
            </div>
          </div>
        </section>

        {/* CENTER: OUTPUT */}
        <section className={`panel col-center${isThinking ? " thinking" : ""}`}>
          <div className="panel-hd">
            <div>
              <div className="eyebrow">02 · Причёсанный отчёт</div>
              <h2 className="big">Можно прям в Jira</h2>
            </div>
            <div className="row tight">
              <button className="iconbtn" onClick={() => void copy(report.title, "заголовок")}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2">
                  <rect x="9" y="9" width="11" height="11" rx="2" />
                  <path d="M5 15V5a2 2 0 0 1 2-2h10" />
                </svg>
                Копировать
              </button>
              <button className="iconbtn" onClick={() => void copy(markdown, "Markdown")}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2">
                  <path d="M4 7h16M4 12h16M4 17h10" />
                </svg>
                .md
              </button>
            </div>
          </div>

          {isThinking && (
            <div className="thinking-trail">
              {thinkLog.map((step, i) => (
                <div key={i} className={`ln${i < thinkLog.length - 1 ? " done" : ""}`}>
                  <span className="pin" />
                  <span>{step}</span>
                </div>
              ))}
            </div>
          )}

          <div className="output">
            <article className="report">
              <header className="rh">
                <div className="rh-left">
                  <span className="tag">
                    <i style={{ background: "var(--amber)" }} />
                    Severity: {report.severity}
                  </span>
                  <span className="tag">Env: {report.environment}</span>
                </div>
              </header>

              <h3 className="rh-title">{report.title}</h3>

              <div className="rh-meta">
                <span>воспроизводимость · {report.reproducibility}</span>
                {report.missingInfo.length > 0 && (
                  <>
                    <span className="sep">•</span>
                    <span>уточнить: {report.missingInfo.join(", ")}</span>
                  </>
                )}
              </div>

              <div style={{ paddingTop: 20 }}>
                <div className="block">
                  <div className="block-h">
                    <span className="num mono">01</span>
                    <h4>Шаги воспроизведения</h4>
                    <span className="block-tag mono">{report.steps.length} шагов</span>
                  </div>
                  <ol className="steps">
                    {report.steps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </div>

                <div className="grid-2">
                  <div className="block">
                    <div className="block-h">
                      <span className="num mono">02</span>
                      <h4>Ожидаемый результат</h4>
                    </div>
                    <p>{report.expectedResult}</p>
                  </div>
                  <div className="block bad">
                    <div className="block-h">
                      <span className="num mono">03</span>
                      <h4>Фактический результат</h4>
                    </div>
                    <p>{report.actualResult}</p>
                  </div>
                </div>
              </div>
            </article>
          </div>

          <footer className="output-foot">
            <span>{statusMessage ?? "ожидаю ввода"}</span>
            {statusMessage && !statusError && (
              <>
                <span className="sep">•</span>
                <a className="link" onClick={e => { e.preventDefault(); void beautify(); }}>
                  ↻ Перегенерировать
                </a>
              </>
            )}
          </footer>
        </section>

        {/* RIGHT: SIDEBAR */}
        <aside className="col-right">

          <section className="panel">
            <div className="panel-hd">
              <div>
                <div className="eyebrow">Качество описания</div>
                <h2>Score · {qualityScore}/100</h2>
              </div>
              <span className="chip mono" style={{
                background: "rgba(200,255,45,0.06)",
                borderColor: "rgba(200,255,45,0.3)",
                color: "var(--lime)",
                padding: "5px 9px"
              }}>{qualityScore}%</span>
            </div>
            <div className="panel-body">
              <div className="score-ring">
                <svg viewBox="0 0 120 120" width="120" height="120">
                  <defs>
                    <linearGradient id="scoreGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0" stopColor="var(--lime)" />
                      <stop offset="1" stopColor="var(--mint)" />
                    </linearGradient>
                  </defs>
                  <circle cx="60" cy="60" r={RING_R}
                    fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" />
                  <circle cx="60" cy="60" r={RING_R}
                    fill="none" stroke="url(#scoreGrad)" strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={RING_C}
                    strokeDashoffset={ringOffset}
                    transform="rotate(-90 60 60)"
                    style={{ transition: "stroke-dashoffset 0.6s ease" }}
                  />
                </svg>
                <div className="ring-center">
                  <div className="ring-big">{qualityScore}</div>
                  <div className="ring-sm mono">из 100</div>
                </div>
              </div>

              <ul className="checks">
                {checks.map((check, i) => (
                  <li key={i} className={check.status}>
                    <span className="ck">
                      {check.status === "ok" ? "✓" : check.status === "warn" ? "!" : "×"}
                    </span>
                    {check.label}
                    <i>{check.detail}</i>
                  </li>
                ))}
              </ul>
            </div>
            <div className="panel-foot mono" style={{ fontSize: 11, color: "var(--mute)" }}>
              {checks.filter(c => c.status !== "ok").length > 0
                ? `Улучшите ещё ${checks.filter(c => c.status !== "ok").length} пункта — будет 100/100`
                : "Отличный репорт!"}
            </div>
          </section>

          <section className="panel">
            <div className="panel-hd">
              <div>
                <div className="eyebrow">Последние причёсанные</div>
                <h2>История</h2>
              </div>
            </div>
            <div className="panel-body">
              {history.length === 0 ? (
                <p style={{ color: "var(--mute)", fontSize: 13, margin: 0 }}>
                  История появится после первого запуска.
                </p>
              ) : (
                history.map(item => (
                  <div
                    key={item.id}
                    className="hist"
                    onClick={() => setReport(item.report)}
                    title={item.report.title}
                  >
                    <span className="hist-id mono">{item.createdAt.split(",")[1]?.trim() ?? "—"}</span>
                    <span className="hist-t">{item.report.title}</span>
                    <span className="hist-time mono">{item.createdAt.split(",")[0]}</span>
                  </div>
                ))
              )}
            </div>
          </section>

        </aside>
      </main>

      {copied && <div className="toast">Скопировано: {copied}</div>}
    </>
  );
}
