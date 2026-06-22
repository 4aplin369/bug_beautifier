import { NextResponse } from "next/server";

type BeautifyRequest = {
  raw?: string;
  language?: "RU" | "EN";
  tone?: string;
};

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

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_MODELS = [
  "qwen/qwen3-next-80b-a3b-instruct:free",
  "deepseek/deepseek-v4-flash:free",
  "moonshotai/kimi-k2.6:free",
  "google/gemma-4-26b-a4b-it:free",
  "meta-llama/llama-3.2-3b-instruct:free"
];

function normalizeReport(value: Partial<BugReport>): BugReport {
  return {
    title: typeof value.title === "string" && value.title.trim() ? value.title.trim() : "Баг требует уточнения",
    steps: Array.isArray(value.steps) && value.steps.length > 0 ? value.steps.map(String) : ["Уточнить шаги воспроизведения."],
    actualResult:
      typeof value.actualResult === "string" && value.actualResult.trim()
        ? value.actualResult.trim()
        : "Фактический результат не указан.",
    expectedResult:
      typeof value.expectedResult === "string" && value.expectedResult.trim()
        ? value.expectedResult.trim()
        : "Ожидаемый результат не указан.",
    severity:
      typeof value.severity === "string" && value.severity.trim()
        ? value.severity.trim()
        : "Средняя",
    environment:
      typeof value.environment === "string" && value.environment.trim()
        ? value.environment.trim()
        : "Не указано",
    reproducibility:
      typeof value.reproducibility === "string" && value.reproducibility.trim()
        ? value.reproducibility.trim()
        : "Не указано",
    missingInfo: Array.isArray(value.missingInfo) ? value.missingInfo.map(String) : []
  };
}

function extractJson(content: string) {
  const cleaned = content
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) {
      throw new Error("Model response does not contain JSON.");
    }
    return JSON.parse(match[0]);
  }
}

export async function POST(request: Request) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  const models = (process.env.OPENROUTER_MODELS || process.env.OPENROUTER_MODEL || DEFAULT_MODELS.join(","))
    .split(",")
    .map((model) => model.trim())
    .filter(Boolean);

  if (!apiKey) {
    return NextResponse.json(
      { error: "OPENROUTER_API_KEY is not configured." },
      { status: 503 }
    );
  }

  const body = (await request.json()) as BeautifyRequest;
  const raw = body.raw?.trim();

  if (!raw) {
    return NextResponse.json({ error: "Raw bug description is required." }, { status: 400 });
  }

  const language = body.language === "EN" ? "English" : "Russian";
  const tone = body.tone || "Jira";

  const systemPrompt = [
    "You are a senior QA engineer.",
    "Convert messy bug descriptions into clear structured bug reports for web apps, admin panels, CRM systems, dashboards, APIs, integrations, and business workflows.",
    `Return the report in ${language}.`,
    `Use this tone: ${tone}.`,
    "Do not invent critical facts, product names, devices, OS versions, app versions, users, or frequency.",
    "Do not assume mobile apps, iOS, Android, VPN, push notifications, or device-specific behavior unless the user explicitly mentions it.",
    "If environment is not explicitly present in the input, set environment to \"Не указано\" for Russian or \"Not specified\" for English.",
    "If reproducibility is not explicitly present in the input, set reproducibility to \"Не указано\" for Russian or \"Not specified\" for English.",
    "If severity is not obvious, use \"Средняя\" for Russian or \"Medium\" for English.",
    "Always derive at least 2-4 reproduction steps from the user's text when possible.",
    "Do not write generic placeholder steps if the input contains actions.",
    "If information is missing, list it in missingInfo.",
    "Return JSON only. Do not wrap it in markdown. Do not add explanations.",
    "Every field must be filled with a useful value.",
    "JSON shape:",
    '{ "title": string, "steps": string[], "actualResult": string, "expectedResult": string, "severity": string, "environment": string, "reproducibility": string, "missingInfo": string[] }'
  ].join("\n");

  const failures: Array<{ model: string; status: number; detail: string }> = [];

  for (const model of models) {
    const response = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "Bug Beautifier"
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: `Bug description:\n${raw}\n\nReturn only the JSON object.`
          }
        ],
        temperature: 0.2,
        max_tokens: 1200
      })
    });

    if (!response.ok) {
      const detail = await response.text();
      failures.push({ model, status: response.status, detail });
      continue;
    }

    const data = await response.json();
    const rawContent = data?.choices?.[0]?.message?.content;
    const content = Array.isArray(rawContent)
      ? rawContent
          .map((part) => {
            if (typeof part === "string") {
              return part;
            }
            if (part && typeof part === "object" && "text" in part) {
              return String(part.text);
            }
            return "";
          })
          .join("\n")
      : rawContent;

    if (typeof content !== "string" || !content.trim()) {
      failures.push({ model, status: 502, detail: "OpenRouter response has no text content." });
      continue;
    }

    try {
      const parsed = extractJson(content) as Partial<BugReport>;
      return NextResponse.json({ report: normalizeReport(parsed), model });
    } catch (error) {
      failures.push({
        model,
        status: 502,
        detail: error instanceof Error ? error.message : "Unknown parsing error."
      });
    }
  }

  return NextResponse.json(
    {
      error: "All free OpenRouter models are unavailable right now.",
      failures
    },
    { status: 503 }
  );
}
