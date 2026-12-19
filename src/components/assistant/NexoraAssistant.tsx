"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bot,
  X,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  PhoneCall,
  PhoneOff,
  Send,
  Copy,
  Download,
  Check,
  Loader2,
  MessageSquare,
  Sparkles,
} from "lucide-react";
import { OPEN_ASSISTANT_EVENT, type AssistantMode } from "./openAssistant";
import { downloadBlob } from "@/utils/cn";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  links?: { label: string; href: string }[];
  assignment?: { title: string; markdown: string };
}

type VoiceState = "idle" | "listening" | "thinking" | "speaking";

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

function getRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, unknown>;
  const ctor = (w.SpeechRecognition || w.webkitSpeechRecognition) as
    | (new () => SpeechRecognitionLike)
    | undefined;
  return ctor ?? null;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function markdownToDocHtml(title: string, markdown: string): string {
  const lines = markdown.split("\n");
  let html = "";
  let inList = false;
  for (const raw of lines) {
    const line = raw.trim();
    const inline = (t: string) =>
      escapeHtml(t).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    if (line.startsWith("- ") || line.startsWith("• ")) {
      if (!inList) {
        html += "<ul>";
        inList = true;
      }
      html += `<li>${inline(line.slice(2))}</li>`;
      continue;
    }
    if (inList) {
      html += "</ul>";
      inList = false;
    }
    if (!line) continue;
    if (line.startsWith("### ")) html += `<h3>${inline(line.slice(4))}</h3>`;
    else if (line.startsWith("## ")) html += `<h2>${inline(line.slice(3))}</h2>`;
    else if (line.startsWith("# ")) html += `<h1>${inline(line.slice(2))}</h1>`;
    else html += `<p>${inline(line)}</p>`;
  }
  if (inList) html += "</ul>";
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>body{font-family:Calibri,Arial,sans-serif;line-height:1.6;margin:2.2cm;color:#111}h1{text-align:center;font-size:22pt}h2{font-size:15pt;color:#4c1d95;margin-top:20pt}h3{font-size:12.5pt;color:#1d4ed8}p{text-align:justify;font-size:11.5pt}li{font-size:11.5pt}</style></head><body>${html}<p style="text-align:center;color:#666;font-size:9pt;margin-top:28pt">Prepared with NEXORA AI — Create. Automate. Grow.</p></body></html>`;
}

function renderRichText(text: string): React.ReactNode {
  return text.split("\n").map((line, i) => {
    const parts = line.split(/\*\*(.+?)\*\*/g);
    return (
      <span key={i} className="block">
        {parts.map((part, j) =>
          j % 2 === 1 ? <strong key={j}>{part}</strong> : <span key={j}>{part}</span>
        )}
      </span>
    );
  });
}

const QUICK_PROMPTS = [
  "Write an assignment on Artificial Intelligence",
  "15% of 200",
  "How to download a TikTok video?",
  "How do I resize an image?",
];

export function NexoraAssistant() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<AssistantMode>("chat");
  const [modeLabel, setModeLabel] = useState("Smart Assistant");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Hello! I am the Nexora AI Assistant. Ask me to write an assignment, calculate math or percentages, or guide you through any studio — in English or Urdu.",
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Voice call state
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [callActive, setCallActive] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(true);
  const [lang, setLang] = useState<"en-US" | "ur-PK">("en-US");
  const [callSeconds, setCallSeconds] = useState(0);
  const [voiceError, setVoiceError] = useState("");
  const [lastHeard, setLastHeard] = useState("");
  const [lastReply, setLastReply] = useState("");
  const [recognitionSupported, setRecognitionSupported] = useState<boolean | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const callActiveRef = useRef(false);
  const mutedRef = useRef(false);
  const speakerRef = useRef(true);
  const langRef = useRef<"en-US" | "ur-PK">("en-US");
  const busyRef = useRef(false);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  useEffect(() => {
    setRecognitionSupported(Boolean(getRecognitionCtor()));
    fetch("/api/assistant")
      .then((r) => r.json())
      .then((d) => {
        if (d?.label) setModeLabel(d.label);
      })
      .catch(() => {});
    const onOpen = (e: Event) => {
      const detail = (e as CustomEvent<{ mode: AssistantMode }>).detail;
      setMode(detail?.mode === "voice" ? "voice" : "chat");
      setOpen(true);
    };
    window.addEventListener(OPEN_ASSISTANT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_ASSISTANT_EVENT, onOpen);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open, mode]);

  useEffect(() => {
    if (!callActive) return;
    const t = setInterval(() => setCallSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [callActive]);

  const askAssistant = useCallback(async (text: string): Promise<ChatMessage> => {
    const history = messagesRef.current.slice(-8).map((m) => ({ role: m.role, text: m.text }));
    const res = await fetch("/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text, history }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Assistant request failed.");
    if (data.mode === "gemini") setModeLabel("Gemini Live");
    return {
      role: "assistant",
      text: data.reply || "Sorry, I could not answer that.",
      links: data.links,
      assignment: data.assignment,
    };
  }, []);

  const sendChat = useCallback(
    async (raw?: string) => {
      const text = (raw ?? input).trim();
      if (!text || sending) return;
      setInput("");
      setMessages((m) => [...m, { role: "user", text }]);
      setSending(true);
      try {
        const reply = await askAssistant(text);
        setMessages((m) => [...m, reply]);
      } catch (err) {
        setMessages((m) => [
          ...m,
          {
            role: "assistant",
            text: err instanceof Error ? err.message : "Something went wrong. Please try again.",
          },
        ]);
      } finally {
        setSending(false);
      }
    },
    [input, sending, askAssistant]
  );

  const speak = useCallback((text: string, onDone: () => void) => {
    if (!speakerRef.current || typeof window === "undefined" || !("speechSynthesis" in window)) {
      onDone();
      return;
    }
    const clean = text
      .replace(/\*\*/g, "")
      .replace(/^#+\s+/gm, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 900);
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = langRef.current;
    const voices = window.speechSynthesis.getVoices();
    // Deep female voice: prefer known female voices in the selected language,
    // then any female voice, then language match. Lower pitch gives the deep tone.
    const femaleHints =
      /female|zira|aria|jenny|samantha|karen|moira|fiona|veena|heera|kalpana|uzma|gul|priya|neerja|swara|zira|hazel|susan|catherine|joanna|salli|kendra|kimberly|amy|emma|nicole|tessa|allison|ava|serena|kate|stephanie|google uk english female|google us english/i;
    const langVoices = voices.filter(
      (v) => v.lang === langRef.current || v.lang.startsWith(langRef.current.slice(0, 2))
    );
    const match =
      langVoices.find((v) => femaleHints.test(v.name)) ||
      voices.find((v) => femaleHints.test(v.name) && v.lang.startsWith("en")) ||
      langVoices[0];
    if (match) utter.voice = match;
    utter.pitch = 0.72;
    utter.rate = 0.95;
    utter.onend = onDone;
    utter.onerror = onDone;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
  }, []);

  const startListening = useCallback(() => {
    if (!callActiveRef.current || mutedRef.current || busyRef.current) return;
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setVoiceError(
        "Voice recognition is not supported in this browser. Please use Chrome or Edge, or use Smart Chat below."
      );
      return;
    }
    try {
      recognitionRef.current?.abort();
    } catch {
      /* noop */
    }
    const rec = new Ctor();
    rec.lang = langRef.current;
    rec.continuous = false;
    rec.interimResults = false;
    recognitionRef.current = rec;

    rec.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript?.trim();
      if (!transcript) return;
      setLastHeard(transcript);
      busyRef.current = true;
      setVoiceState("thinking");
      setMessages((m) => [...m, { role: "user", text: transcript }]);
      askAssistant(transcript)
        .then((reply) => {
          setMessages((m) => [...m, reply]);
          setLastReply(reply.text);
          setVoiceState("speaking");
          speak(reply.text, () => {
            busyRef.current = false;
            if (callActiveRef.current && !mutedRef.current) {
              setVoiceState("listening");
              startListening();
            } else {
              setVoiceState(callActiveRef.current ? "idle" : "idle");
            }
          });
        })
        .catch(() => {
          busyRef.current = false;
          setVoiceError("Could not get a reply. Please speak again.");
          if (callActiveRef.current && !mutedRef.current) {
            setVoiceState("listening");
            startListening();
          }
        });
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        setVoiceError("Microphone permission was denied. Allow mic access in your browser, then start the call again.");
        callActiveRef.current = false;
        setCallActive(false);
        setVoiceState("idle");
      }
      // "no-speech" / "aborted" are handled by onend restart below.
    };
    rec.onend = () => {
      if (callActiveRef.current && !mutedRef.current && !busyRef.current) {
        setTimeout(() => startListening(), 350);
      }
    };
    try {
      rec.start();
      setVoiceState("listening");
    } catch {
      /* already started */
    }
  }, [askAssistant, speak]);

  const startCall = () => {
    setVoiceError("");
    if (!getRecognitionCtor()) {
      setVoiceError(
        "Voice recognition is not supported in this browser. Please use Chrome or Edge for Live Voice Call, or use Smart Chat."
      );
      return;
    }
    callActiveRef.current = true;
    mutedRef.current = false;
    setMuted(false);
    setCallActive(true);
    setCallSeconds(0);
    setLastHeard("");
    setLastReply(
      langRef.current === "ur-PK"
        ? "السلام علیکم! میں نیکسورا اسسٹنٹ ہوں۔ بولیں، میں سن رہا ہوں۔"
        : "Hello! I am your Nexora Assistant. Speak now, I am listening."
    );
    startListening();
  };

  const endCall = useCallback(() => {
    callActiveRef.current = false;
    busyRef.current = false;
    setCallActive(false);
    setVoiceState("idle");
    try {
      recognitionRef.current?.abort();
    } catch {
      /* noop */
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    mutedRef.current = next;
    if (next) {
      try {
        recognitionRef.current?.abort();
      } catch {
        /* noop */
      }
      setVoiceState("idle");
    } else if (callActiveRef.current && !busyRef.current) {
      startListening();
    }
  };

  const toggleSpeaker = () => {
    const next = !speaker;
    setSpeaker(next);
    speakerRef.current = next;
    if (!next && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  };

  const changeLang = (next: "en-US" | "ur-PK") => {
    setLang(next);
    langRef.current = next;
    if (callActiveRef.current && !mutedRef.current && !busyRef.current) {
      try {
        recognitionRef.current?.abort();
      } catch {
        /* noop */
      }
      setTimeout(() => startListening(), 300);
    }
  };

  const closeModal = () => {
    endCall();
    setOpen(false);
  };

  const timer = `${String(Math.floor(callSeconds / 60)).padStart(2, "0")}:${String(callSeconds % 60).padStart(2, "0")}`;
  const stateLabel =
    voiceState === "listening"
      ? "Listening… speak now"
      : voiceState === "thinking"
        ? "Thinking…"
        : voiceState === "speaking"
          ? "Speaking…"
          : callActive
            ? muted
              ? "Muted"
              : "Connected"
            : "Ready to call";

  return (
    <>
      {/* Floating 3D AI orb — above MobileBottomNav on mobile */}
      <button
        type="button"
        onClick={() => {
          setMode("chat");
          setOpen(true);
        }}
        aria-label="Open Nexora AI Assistant"
        className="animate-nexora-orb fixed bottom-20 right-4 md:bottom-6 md:right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full text-white shadow-2xl transition hover:scale-110"
        style={{
          background:
            "radial-gradient(circle at 32% 28%, #67e8f9 0%, #2563eb 34%, #7c3aed 68%, #4c1d95 100%)",
        }}
      >
        <Bot className="h-6 w-6 drop-shadow" />
        <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-400 ring-2 ring-white dark:ring-slate-900">
          <Sparkles className="h-2.5 w-2.5 text-emerald-900" />
        </span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Nexora AI Assistant"
          onClick={closeModal}
        >
          <div
            className="glass-panel relative flex h-[92dvh] sm:h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl shadow-2xl"
            style={{ transform: "perspective(1200px)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div aria-hidden="true" className="nexora-shimmer-band pointer-events-none absolute inset-y-0 w-1/4 z-[1]" />

            {/* Header */}
            <div className="relative z-10 flex items-center gap-3 border-b border-slate-200/70 dark:border-slate-700/70 px-4 py-3">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white"
                style={{
                  background:
                    "radial-gradient(circle at 32% 28%, #67e8f9 0%, #2563eb 34%, #7c3aed 68%, #4c1d95 100%)",
                }}
              >
                <Bot className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                  NEXORA AI Assistant
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="mr-1 inline-block rounded-full bg-violet-100 dark:bg-violet-950/70 px-2 py-px font-bold text-violet-700 dark:text-cyan-300">
                    {modeLabel}
                  </span>
                  English · اردو
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close assistant"
                className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Mode tabs */}
            <div className="relative z-10 grid grid-cols-2 gap-2 px-4 pt-3">
              <button
                type="button"
                onClick={() => setMode("voice")}
                className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition ${
                  mode === "voice"
                    ? "bg-nexora-gradient text-white shadow-md"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                }`}
              >
                <PhoneCall className="h-4 w-4" /> Live Voice Call
              </button>
              <button
                type="button"
                onClick={() => {
                  endCall();
                  setMode("chat");
                }}
                className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition ${
                  mode === "chat"
                    ? "bg-nexora-gradient text-white shadow-md"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                }`}
              >
                <MessageSquare className="h-4 w-4" /> Smart Chat &amp; Tasks
              </button>
            </div>

            {mode === "voice" ? (
              <div className="relative z-10 flex flex-1 flex-col items-center justify-between overflow-y-auto px-5 py-5">
                <div className="flex flex-col items-center text-center">
                  <div className="relative flex h-36 w-36 items-center justify-center">
                    {(voiceState === "listening" || voiceState === "speaking") && (
                      <>
                        <span className="nexora-voice-ring absolute inset-0 rounded-full border-2 border-violet-400/60" />
                        <span
                          className="nexora-voice-ring absolute inset-0 rounded-full border-2 border-cyan-400/50"
                          style={{ animationDelay: "0.55s" }}
                        />
                      </>
                    )}
                    <div
                      className={`flex h-28 w-28 items-center justify-center rounded-full text-white shadow-2xl transition-transform duration-300 ${
                        voiceState === "speaking" ? "scale-110" : voiceState === "listening" ? "scale-105" : ""
                      }`}
                      style={{
                        background:
                          "radial-gradient(circle at 32% 28%, #67e8f9 0%, #2563eb 34%, #7c3aed 68%, #4c1d95 100%)",
                      }}
                    >
                      {voiceState === "thinking" ? (
                        <Loader2 className="h-10 w-10 animate-spin" />
                      ) : (
                        <Bot className="h-11 w-11 drop-shadow" />
                      )}
                    </div>
                  </div>
                  <p className="mt-3 font-display text-base font-extrabold text-slate-900 dark:text-white">
                    {stateLabel}
                  </p>
                  <p className="text-xs font-semibold tabular-nums text-slate-500">
                    {callActive ? timer : "00:00"}
                  </p>

                  {/* Waveform */}
                  <div className="mt-3 flex h-7 items-center justify-center gap-1" aria-hidden="true">
                    {[10, 20, 14, 26, 17, 12, 23, 15, 20, 11].map((h, i) => (
                      <span
                        key={i}
                        className={`w-1 rounded-full bg-nexora-gradient ${
                          voiceState === "listening" || voiceState === "speaking" ? "nexora-wave-bar" : "opacity-30"
                        }`}
                        style={{ height: `${h}px`, animationDelay: `${i * 0.1}s` }}
                      />
                    ))}
                  </div>

                  {lastHeard && (
                    <p className="mt-3 max-w-sm rounded-2xl bg-slate-100 dark:bg-slate-800 px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200">
                      <strong>You:</strong> {lastHeard}
                    </p>
                  )}
                  {lastReply && (
                    <p className="mt-2 max-w-sm rounded-2xl bg-violet-50 dark:bg-violet-950/50 px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 line-clamp-4">
                      <strong>Nexora:</strong> {lastReply.replace(/\*\*/g, "")}
                    </p>
                  )}
                  {voiceError && (
                    <p className="mt-3 max-w-sm rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-3.5 py-2 text-xs text-amber-800 dark:text-amber-200">
                      {voiceError}
                    </p>
                  )}
                  {recognitionSupported === false && !voiceError && (
                    <p className="mt-3 max-w-sm rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-3.5 py-2 text-xs text-amber-800 dark:text-amber-200">
                      Voice recognition is not supported in this browser. Use Chrome or Edge for Live
                      Voice Call, or switch to Smart Chat.
                    </p>
                  )}
                </div>

                <div className="w-full space-y-4 pt-4">
                  <div className="flex items-center justify-center gap-2">
                    {(["en-US", "ur-PK"] as const).map((l) => (
                      <button
                        key={l}
                        type="button"
                        onClick={() => changeLang(l)}
                        className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                          lang === l
                            ? "bg-violet-600 text-white"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                        }`}
                      >
                        {l === "en-US" ? "English" : "اردو Urdu"}
                      </button>
                    ))}
                  </div>

                  {!callActive ? (
                    <button
                      type="button"
                      onClick={startCall}
                      className="btn-nexora w-full !py-3.5 !text-sm"
                    >
                      <PhoneCall className="h-4 w-4" /> Start Voice Call
                    </button>
                  ) : (
                    <div className="flex items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={toggleMute}
                        aria-label={muted ? "Unmute microphone" : "Mute microphone"}
                        className={`flex h-12 w-12 items-center justify-center rounded-full shadow-md transition ${
                          muted
                            ? "bg-rose-500 text-white"
                            : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
                        }`}
                      >
                        {muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                      </button>
                      <button
                        type="button"
                        onClick={endCall}
                        aria-label="End call"
                        className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-600 text-white shadow-xl transition hover:scale-105"
                      >
                        <PhoneOff className="h-6 w-6" />
                      </button>
                      <button
                        type="button"
                        onClick={toggleSpeaker}
                        aria-label={speaker ? "Turn speaker off" : "Turn speaker on"}
                        className={`flex h-12 w-12 items-center justify-center rounded-full shadow-md transition ${
                          speaker
                            ? "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
                            : "bg-slate-400 text-white"
                        }`}
                      >
                        {speaker ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
                      </button>
                    </div>
                  )}
                  <p className="text-center text-[11px] text-slate-400">
                    Hands-free loop: speak → Nexora answers aloud → speak again. Mic audio is processed
                    by your browser&apos;s speech service.
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div ref={scrollRef} className="relative z-10 flex-1 space-y-3 overflow-y-auto px-4 py-4">
                  {messages.map((m, idx) => (
                    <div key={idx} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed shadow-sm ${
                          m.role === "user"
                            ? "bg-nexora-gradient text-white rounded-br-md"
                            : "bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-700/80 text-slate-800 dark:text-slate-100 rounded-bl-md"
                        }`}
                      >
                        {renderRichText(m.text)}
                        {m.links && m.links.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {m.links.map((l) => (
                              <Link
                                key={l.href + l.label}
                                href={l.href}
                                onClick={closeModal}
                                className="rounded-lg bg-violet-100 dark:bg-violet-950/70 px-2.5 py-1 text-[11px] font-bold text-violet-700 dark:text-cyan-300 hover:underline"
                              >
                                {l.label} →
                              </Link>
                            ))}
                          </div>
                        )}
                        {m.assignment && (
                          <div className="mt-3 space-y-2">
                            <div className="max-h-44 overflow-y-auto whitespace-pre-wrap rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700 p-3 text-[11.5px] leading-relaxed">
                              {m.assignment.markdown}
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  const html = markdownToDocHtml(m.assignment!.title, m.assignment!.markdown);
                                  const safe = m.assignment!.title.replace(/[<>:\"/\\|?*]/g, "").trim() || "assignment";
                                  downloadBlob(
                                    new Blob(["\ufeff", html], { type: "application/msword" }),
                                    `${safe}.doc`
                                  );
                                }}
                                className="btn-nexora !px-3 !py-1.5 !text-[11px]"
                              >
                                <Download className="h-3.5 w-3.5" /> Download .DOC
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await navigator.clipboard.writeText(m.assignment!.markdown).catch(() => {});
                                  setCopiedIdx(idx);
                                  setTimeout(() => setCopiedIdx(null), 1600);
                                }}
                                className="btn-glass !px-3 !py-1.5 !text-[11px]"
                              >
                                {copiedIdx === idx ? (
                                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                                {copiedIdx === idx ? "Copied" : "Copy"}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  {sending && (
                    <div className="flex justify-start">
                      <div className="flex items-center gap-2 rounded-2xl rounded-bl-md bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-700/80 px-3.5 py-2.5 text-xs text-slate-500">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Nexora is thinking…
                      </div>
                    </div>
                  )}
                </div>

                <div className="relative z-10 border-t border-slate-200/70 dark:border-slate-700/70 px-4 py-3">
                  <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">
                    {QUICK_PROMPTS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => sendChat(q)}
                        className="shrink-0 rounded-full bg-violet-50 dark:bg-violet-950/50 border border-violet-200/70 dark:border-violet-800 px-2.5 py-1 text-[11px] font-semibold text-violet-700 dark:text-cyan-300"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") sendChat();
                      }}
                      placeholder="Ask anything… assignment, math, studio help"
                      className="input-nexora"
                      aria-label="Message Nexora Assistant"
                    />
                    <button
                      type="button"
                      onClick={() => sendChat()}
                      disabled={sending || !input.trim()}
                      aria-label="Send message"
                      className="btn-nexora shrink-0 !px-3.5 disabled:opacity-50"
                    >
                      {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
