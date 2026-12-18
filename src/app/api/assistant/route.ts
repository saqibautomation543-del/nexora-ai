import { NextRequest, NextResponse } from "next/server";
import { runSmartAssistant, type AssistantReply } from "@/lib/assistantEngine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function geminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export async function GET() {
  const gemini = geminiConfigured();
  return NextResponse.json(
    {
      mode: gemini ? "gemini" : "smart",
      label: gemini ? "Gemini Live" : "Smart Assistant",
      geminiConfigured: gemini,
      capabilities: ["assignments", "math", "studio-guidance", "voice", "chat"],
      message: gemini
        ? "Gemini Live is configured; math still runs on Nexora's exact local calculator."
        : "Running on Nexora's built-in Smart Assistant engine (zero paid keys). Set GEMINI_API_KEY in .env.local to upgrade general chat to Gemini Live.",
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

async function askGemini(message: string, history: { role: string; text: string }[]): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) throw new Error("GEMINI_API_KEY not configured");
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash";
  const contents = [
    ...history.slice(-8).map((h) => ({
      role: h.role === "assistant" ? "model" : "user",
      parts: [{ text: h.text.slice(0, 4000) }],
    })),
    { role: "user", parts: [{ text: message.slice(0, 8000) }] },
  ];
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [
            {
              text: "You are the NEXORA AI Assistant inside Nexora AI (Create. Automate. Grow.), a university project by Saqib Khan at Emerson University Multan. Answer helpfully and concisely. Support English and Urdu. For assignments use clear markdown headings. Nexora studios: AI Creative (/ai-creative), Image Studio (/image-studio), Creator Studio (/creator-studio), Client Outreach (/client-outreach), Document Studio (/document-studio), Media Studio (/media-studio), Voice Studio (/voiceover), Smart Notes (/notes). Never invent features that do not exist; the video downloader needs a local yt-dlp engine and may be unavailable on serverless hosting.",
            },
          ],
        },
        contents,
        generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
      }),
      signal: AbortSignal.timeout(30000),
    }
  );
  if (!res.ok) {
    throw new Error(`Gemini API error ${res.status}`);
  }
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("").trim();
  if (!text) throw new Error("Gemini returned an empty response");
  return text;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    if (!message) {
      return NextResponse.json({ error: "Please enter a message." }, { status: 400 });
    }
    if (message.length > 8000) {
      return NextResponse.json({ error: "Message is too long." }, { status: 400 });
    }
    const history = Array.isArray(body?.history)
      ? body.history
          .filter(
            (h: unknown): h is { role: string; text: string } =>
              Boolean(h) &&
              typeof (h as { text?: unknown }).text === "string" &&
              typeof (h as { role?: unknown }).role === "string"
          )
          .slice(-8)
      : [];

    const smart: AssistantReply = runSmartAssistant(message);

    // Math always uses the exact local calculator, even with Gemini Live.
    // Assignments keep structured .DOC support; Gemini may write richer text.
    if (geminiConfigured() && smart.kind !== "math") {
      try {
        const geminiText = await askGemini(message, history);
        if (smart.kind === "assignment" && smart.assignment) {
          const titleMatch = geminiText.match(/^#\s+(.+)$/m);
          return NextResponse.json({
            reply: smart.reply,
            kind: "assignment",
            mode: "gemini",
            assignment: {
              title: titleMatch ? titleMatch[1].trim() : smart.assignment.title,
              markdown: geminiText,
            },
          });
        }
        return NextResponse.json({
          reply: geminiText,
          kind: smart.kind,
          links: smart.links,
          mode: "gemini",
        });
      } catch {
        // Graceful fallback to the built-in engine — never fail the user.
        return NextResponse.json({ ...smart, mode: "smart", geminiFallback: true });
      }
    }

    return NextResponse.json({ ...smart, mode: geminiConfigured() ? "gemini" : "smart" });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Assistant request failed." },
      { status: 500 }
    );
  }
}
