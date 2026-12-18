import { evaluateExpression, formatNumber } from "@/lib/mathEval";

/**
 * Nexora Smart Assistant — transparent rule-based engine.
 * Works with zero paid API keys: assignments, accurate math,
 * studio guidance and honest general answers. When GEMINI_API_KEY
 * is configured, the API route upgrades general chat to Gemini Live
 * and falls back to this engine on any error.
 */

export interface AssistantLink {
  label: string;
  href: string;
}

export interface AssistantReply {
  reply: string;
  kind: "chat" | "math" | "assignment" | "guidance";
  links?: AssistantLink[];
  assignment?: { title: string; markdown: string };
}

const STUDIOS: { keys: string[]; name: string; href: string; steps: string[] }[] = [
  {
    keys: ["image", "resize", "compress", "crop", "background remove", "photo", "thumbnail size", "تصویر"],
    name: "Image Studio",
    href: "/image-studio",
    steps: [
      "Open Image Studio from the link below.",
      "Upload or drag your image(s) — processing happens locally in your browser.",
      "Pick the tool (Resize, Compress, Crop, Convert, Background) and set size/quality.",
      "Preview the result, then download a single file or a ZIP for batches.",
    ],
  },
  {
    keys: ["pdf", "merge", "split pdf", "document", "ocr", "پی ڈی ایف"],
    name: "Document Studio",
    href: "/document-studio",
    steps: [
      "Open Document Studio from the link below.",
      "Upload your PDF(s) — files stay on your device.",
      "Choose Merge, Split, Reorder, Extract Text or OCR.",
      "Run the tool and download the finished document.",
    ],
  },
  {
    keys: ["video", "download", "tiktok", "youtube", "facebook video", "instagram reel", "ویڈیو", "ڈاؤن لوڈ"],
    name: "Creator Studio",
    href: "/creator-studio",
    steps: [
      "Open Creator Studio from the link below.",
      "Paste a public TikTok, YouTube, Facebook, Instagram, Vimeo or X link.",
      "With Auto-Download on, pasting starts the download in your selected quality automatically.",
      "Note: downloading needs the local video engine (yt-dlp). On serverless previews the status badge will honestly show it as unavailable.",
    ],
  },
  {
    keys: ["voiceover", "voice over", "tts", "text to speech", "audio voice", "آواز"],
    name: "Voice Studio",
    href: "/voiceover",
    steps: [
      "Open Voice Studio from the link below.",
      "Paste your script and choose a voice (English, Urdu and Hindi voices available).",
      "Adjust rate/pitch if needed and generate.",
      "Download the MP3/WAV, or use Bulk Mode for many scripts at once.",
    ],
  },
  {
    keys: ["email", "outreach", "client", "lead", "invoice", "proposal", "ای میل"],
    name: "Client Outreach Studio",
    href: "/client-outreach",
    steps: [
      "Open Client Outreach Studio from the link below.",
      "Import or paste your contact list (CSV supported) and clean duplicates.",
      "Write one template with variables like {{name}} — Nexora personalizes every draft.",
      "Export ready-to-send .EML batches or a ZIP. Only contact people who consented.",
    ],
  },
  {
    keys: ["prompt", "gemini", "ai image", "generate image", "creative"],
    name: "AI Creative Studio",
    href: "/ai-creative",
    steps: [
      "Open AI Creative Studio from the link below.",
      "Build a structured prompt or prepare a bulk CSV prompt batch.",
      "Copy the prompt and launch Saqib's custom Gemini Image/Voiceover tools, or any verified official AI platform.",
      "Generate there, then polish the result back in Image/Media Studio.",
    ],
  },
  {
    keys: ["media", "convert video", "subtitle", "frame", "mp4 to", "audio extract"],
    name: "Media Studio",
    href: "/media-studio",
    steps: [
      "Open Media Studio from the link below.",
      "Load your audio/video file locally.",
      "Extract frames, inspect the timeline, or edit SRT/VTT subtitles.",
      "Export your result — heavy transcoding honestly requires the optional local FFmpeg engine.",
    ],
  },
  {
    keys: ["note", "deadline", "reminder", "task", "نوٹ"],
    name: "Smart Notes",
    href: "/notes",
    steps: [
      "Open Smart Notes from the link below (sign-in required).",
      "Add a note or deadline with its date and reminder time.",
      "Nexora sends email alerts at reminder time and when the deadline is met.",
    ],
  },
];

function titleCase(s: string): string {
  return s.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1));
}

function cleanTopic(raw: string): string {
  return raw
    .replace(/["“”]/g, "")
    .replace(/\b(please|kindly|for me|in english|in urdu|short|long|detailed|complete|full)\b/gi, "")
    .replace(/\s+/g, " ")
    .replace(/[?.!]+$/, "")
    .trim();
}

export function buildAssignment(topicRaw: string): { title: string; markdown: string } {
  const topic = cleanTopic(topicRaw) || "the Given Topic";
  const Title = titleCase(topic);
  const md = `# ${Title}

## Introduction
${Title} is an important topic in today's academic and practical world. It affects how individuals, institutions and societies understand progress, solve problems and plan for the future. This assignment explores the meaning, background, major aspects, benefits, challenges and future scope of ${topic}, and explains why a clear understanding of this subject is essential for students.

## Background and Overview
The concept of ${topic} has developed gradually over time. In the beginning, its scope was limited, but with the growth of knowledge, technology and social needs, it has become a wide and significant field. Scholars and practitioners now study ${topic} from several angles — theoretical, practical and social — because it connects directly with real-life decisions and outcomes.

## Main Discussion

### 1. Key Concepts of ${Title}
The first step in understanding ${topic} is to know its basic concepts and principles. These principles provide the foundation on which all further discussion is built. When the core ideas are clear, it becomes easier to analyse examples, compare different viewpoints and reach balanced conclusions.

### 2. Importance and Applications
${Title} is important because it is applied in education, professional work and everyday life. In educational institutions it improves learning and research; in organizations it supports better planning and decision-making; and in society it helps people adapt to change. Practical applications show that the value of ${topic} is not limited to theory — it produces measurable results when applied correctly.

### 3. Current Trends and Developments
Recent developments have changed the way ${topic} is understood and practised. Digital tools, data and global communication have made information faster and more accessible. At the same time, these changes demand new skills, ethical awareness and continuous learning from students and professionals alike.

## Advantages
- It builds strong conceptual understanding and analytical thinking.
- It improves practical skills that are useful in study and career.
- It encourages research, creativity and problem-solving.
- It helps individuals and institutions make informed decisions.

## Challenges and Limitations
Despite its benefits, ${topic} also faces challenges. Limited resources, lack of awareness, resistance to change and unequal access can reduce its effectiveness. These limitations must be addressed through proper planning, training and fair policies so that the benefits reach everyone.

## Conclusion
In conclusion, ${topic} is a valuable and growing subject with deep academic and practical significance. Its concepts, applications and future trends show that it will remain important in the coming years. Students should study it with curiosity and critical thinking, because a sound understanding of ${topic} contributes both to personal development and to the progress of society.

## References
- Course textbook and lecture notes on ${topic}.
- Reputable academic journals and university library resources.
- Note: Add your name, roll number, class and submission date on the title page, and verify facts against your course material before submission.`;
  return { title: Title, markdown: md };
}

function tryMath(message: string): AssistantReply | null {
  const lower = message.toLowerCase().trim();

  // "15% of 200" / "what is 15 percent of 200"
  const pctOf = lower.match(/(-?[\d.]+)\s*(?:%|percent)\s+of\s+(-?[\d,.]+)/);
  if (pctOf) {
    const pct = Number(pctOf[1]);
    const base = Number(pctOf[2].replace(/,/g, ""));
    const result = (pct / 100) * base;
    return {
      kind: "math",
      reply: `${formatNumber(pct)}% of ${formatNumber(base)} = **${formatNumber(result)}**\n\nCalculation: (${formatNumber(pct)} ÷ 100) × ${formatNumber(base)} = ${formatNumber(result)}`,
    };
  }

  // "percentage increase from 80 to 100" / "increase/decrease"
  const pctChange = lower.match(
    /(?:percentage\s+)?(increase|decrease|change)\s+from\s+(-?[\d,.]+)\s+to\s+(-?[\d,.]+)/
  );
  if (pctChange) {
    const from = Number(pctChange[2].replace(/,/g, ""));
    const to = Number(pctChange[3].replace(/,/g, ""));
    if (from === 0) {
      return { kind: "math", reply: "Percentage change from 0 is undefined (division by zero)." };
    }
    const change = ((to - from) / Math.abs(from)) * 100;
    const word = change >= 0 ? "increase" : "decrease";
    return {
      kind: "math",
      reply: `From ${formatNumber(from)} to ${formatNumber(to)} is a **${formatNumber(Math.abs(change))}% ${word}**.\n\nCalculation: ((${formatNumber(to)} − ${formatNumber(from)}) ÷ ${formatNumber(Math.abs(from))}) × 100 = ${formatNumber(change)}%`,
    };
  }

  // "what percentage is 45 of 60"
  const whatPct = lower.match(/(?:what\s+)?(?:percentage|percent)\s+is\s+(-?[\d,.]+)\s+of\s+(-?[\d,.]+)/);
  if (whatPct) {
    const part = Number(whatPct[1].replace(/,/g, ""));
    const whole = Number(whatPct[2].replace(/,/g, ""));
    if (whole === 0) return { kind: "math", reply: "That is undefined — division by zero." };
    const result = (part / whole) * 100;
    return {
      kind: "math",
      reply: `${formatNumber(part)} is **${formatNumber(result)}%** of ${formatNumber(whole)}.\n\nCalculation: (${formatNumber(part)} ÷ ${formatNumber(whole)}) × 100 = ${formatNumber(result)}%`,
    };
  }

  // Raw expression: strip leading question words
  const expr = lower
    .replace(/^(what is|what's|calculate|compute|solve|evaluate|find|answer)\s+/i, "")
    .replace(/\?+$/, "")
    .replace(/\bplus\b/g, "+")
    .replace(/\bminus\b/g, "-")
    .replace(/\btimes\b/g, "*")
    .replace(/\bmultiplied by\b/g, "*")
    .replace(/\bdivided by\b/g, "/")
    .replace(/\bsquare root of\b/g, "sqrt")
    .trim();

  const looksMath =
    /[0-9]/.test(expr) &&
    (/[+\-*/%^()]/.test(expr) || /^(sqrt|abs|round|floor|ceil)\b/.test(expr)) &&
    /^[0-9\s.+\-*/%^()a-z×÷]+$/i.test(expr);

  if (looksMath) {
    try {
      const result = evaluateExpression(expr);
      return {
        kind: "math",
        reply: `${expr} = **${formatNumber(result)}**`,
      };
    } catch (err) {
      return {
        kind: "math",
        reply: `I could not calculate that: ${err instanceof Error ? err.message : "invalid expression"}. Try something like \`245 * 18 + 320\` or \`15% of 200\`.`,
      };
    }
  }
  return null;
}

function tryAssignment(message: string): AssistantReply | null {
  const lower = message.toLowerCase();
  const isAssignment =
    /\b(assignment|essay|write|likho|likh do|mazmoon)\b/.test(lower) &&
    /\b(assignment|essay|mazmoon|topic|on|about|par|per)\b/.test(lower);
  if (!isAssignment) return null;

  let topic = message
    .replace(/^(please\s+)?(write|make|create|prepare|generate|likho|likh do)\s+/i, "")
    .replace(/^(a|an|the|complete|full|detailed|short|long)\s+/i, "")
    .replace(/^(assignment|essay|mazmoon)\s+/i, "")
    .replace(/^(on|about|regarding|par|per)\s+(the\s+topic\s+of\s+)?/i, "")
    .trim();
  if (!topic || topic.length < 3) {
    return {
      kind: "chat",
      reply:
        "Sure — tell me the assignment topic, for example: **\"Write an assignment on Artificial Intelligence\"**. I will prepare it with structured headings, and you can download it as a .DOC file.",
    };
  }
  const assignment = buildAssignment(topic);
  return {
    kind: "assignment",
    reply: `Here is your complete assignment on **${assignment.title}** with structured headings. Use the **Download .DOC** button below to save it, or Copy to paste it anywhere. Add your name, roll number and class on the title page before submission.`,
    assignment,
  };
}

function tryGuidance(message: string): AssistantReply | null {
  const lower = message.toLowerCase();
  const wantsGuide =
    /\b(how|guide|steps|use|open|where|kese|kaise|tareeqa|طریقہ|کیسے)\b/.test(lower) ||
    STUDIOS.some((s) => s.keys.some((k) => lower.includes(k)));
  if (!wantsGuide) return null;
  const studio = STUDIOS.find((s) => s.keys.some((k) => lower.includes(k)));
  if (!studio) return null;
  return {
    kind: "guidance",
    reply: `Here is the step-by-step way in **${studio.name}**:\n\n${studio.steps
      .map((s, i) => `${i + 1}. ${s}`)
      .join("\n")}`,
    links: [{ label: `Open ${studio.name}`, href: studio.href }],
  };
}

export function runSmartAssistant(messageRaw: string): AssistantReply {
  const message = (messageRaw || "").trim();
  const lower = message.toLowerCase();
  const isUrdu = /[\u0600-\u06FF]/.test(message) || /\b(urdu|kese ho|kaise ho|shukriya|assalam)\b/.test(lower);

  if (!message) {
    return { kind: "chat", reply: "Please type or speak your question." };
  }

  const math = tryMath(message);
  if (math) return math;

  const assignment = tryAssignment(message);
  if (assignment) return assignment;

  if (/^(hi|hello|hey|salam|assalam|السلام)/.test(lower)) {
    return {
      kind: "chat",
      reply: isUrdu
        ? "وعلیکم السلام! Main Nexora AI Assistant hoon. Main assignment likh sakta hoon, math/percentage calculate kar sakta hoon, aur har studio ki step-by-step guidance de sakta hoon. Batayein, kya karna hai?"
        : "Hello! I am the Nexora AI Assistant. I can write complete university assignments, calculate math and percentages accurately, and guide you step-by-step through every Nexora studio. What would you like to do?",
    };
  }

  if (/\b(who are you|your name|nexora|about this|yeh kya hai|ye kya hai)\b/.test(lower)) {
    return {
      kind: "chat",
      reply:
        "**NEXORA AI — Create. Automate. Grow.** is an integrated AI-assisted digital productivity platform built by Saqib Khan (CEO, AI Automation Builder & AI Tool Provider) and Muhammad Abdullah (Manager) at Emerson University Multan. It unites six focused studios — AI Creative, Image, Creator, Client Outreach, Document and Media — plus Voice Studio and Smart Notes, mostly running privately in your browser with zero paid APIs.",
      links: [{ label: "Explore All Studios", href: "/#studios" }],
    };
  }

  if (/\b(thank|shukriya|شکریہ)\b/.test(lower)) {
    return {
      kind: "chat",
      reply: isUrdu
        ? "Khush aamdeed! Aur koi assignment, calculation ya studio guidance chahiye to bas bata dein."
        : "You're welcome! Ask me for an assignment, a calculation, or studio guidance anytime.",
    };
  }

  const guidance = tryGuidance(message);
  if (guidance) return guidance;

  return {
    kind: "chat",
    reply: isUrdu
      ? "Main Nexora ka Smart Assistant hoon. Main ye kaam achi tarah kar sakta hoon:\n\n1. **Assignment likhna** — maslan: \"Write an assignment on Climate Change\" (Download .DOC ke saath)\n2. **Math aur percentage** — maslan: \"15% of 200\" ya \"245 * 18\"\n3. **Studio guidance** — maslan: \"How to download a TikTok video?\"\n\nApna sawal in mein se kisi tarah likh kar bhejein."
      : "I am Nexora's Smart Assistant. Here is what I do best:\n\n1. **Write assignments** — e.g. \"Write an assignment on Climate Change\" (with Download .DOC)\n2. **Math & percentages** — e.g. \"15% of 200\" or \"245 * 18 + 320\"\n3. **Studio guidance** — e.g. \"How do I resize an image?\" or \"How to download a TikTok video?\"\n\nTry one of these and I will help right away.",
    links: [{ label: "Explore All Studios", href: "/#studios" }],
  };
}
