import { NextRequest, NextResponse } from "next/server";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { detectFfmpeg, runEdgeTts } from "@/lib/pythonExec";

const execFileAsync = promisify(execFile);

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_VOICES = new Set([
  "en-US-AriaNeural",
  "en-US-GuyNeural",
  "en-US-JennyNeural",
  "en-US-ChristopherNeural",
  "en-GB-SoniaNeural",
  "en-GB-RyanNeural",
  "ur-PK-AsadNeural",
  "ur-PK-UzmaNeural",
  "hi-IN-SwaraNeural",
  "hi-IN-MadhurNeural",
]);

export async function POST(req: NextRequest) {
  let tempDir = "";
  try {
    const body = await req.json();
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    const voice = typeof body?.voice === "string" && ALLOWED_VOICES.has(body.voice)
      ? body.voice
      : "en-US-AriaNeural";
    const ratePct = Math.max(-40, Math.min(50, Number(body?.ratePct) || 0));
    const pitchHz = Math.max(-15, Math.min(15, Number(body?.pitchHz) || 0));
    const format: "mp3" | "wav" = body?.format === "wav" ? "wav" : "mp3";

    if (!text) {
      return NextResponse.json({ error: "Please enter a narration script before generating." }, { status: 400 });
    }
    if (text.length > 5000) {
      return NextResponse.json({ error: "Script exceeds 5,000 characters. Split into smaller segments or use Bulk Mode." }, { status: 400 });
    }

    tempDir = path.join(os.tmpdir(), `nexora-tts-${crypto.randomUUID()}`);
    await fs.mkdir(tempDir, { recursive: true });
    const mp3Path = path.join(tempDir, "output.mp3");
    const wavPath = path.join(tempDir, "output.wav");
    const rateArg = `${ratePct >= 0 ? "+" : ""}${ratePct}%`;
    const pitchArg = `${pitchHz >= 0 ? "+" : ""}${pitchHz}Hz`;

    let producedPath = mp3Path;
    let outMime = "audio/mpeg";
    let outExt: "mp3" | "wav" = "mp3";

    try {
      const ttsArgs = ["--voice", voice, "--text", text, "--write-media", mp3Path];
      if (ratePct !== 0) ttsArgs.push(`--rate=${rateArg}`);
      if (pitchHz !== 0) ttsArgs.push(`--pitch=${pitchArg}`);

      await runEdgeTts(ttsArgs, { timeout: 45000 });

      if (format === "wav") {
        const ffmpeg = await detectFfmpeg();
        if (!ffmpeg.available) {
          throw new Error("WAV conversion needs ffmpeg, which is not installed on this host. Download MP3 instead.");
        }
        await execFileAsync(
          "ffmpeg",
          ["-y", "-i", mp3Path, "-ar", "44100", "-ac", "1", wavPath],
          { timeout: 30000 }
        );
        producedPath = wavPath;
        outMime = "audio/wav";
        outExt = "wav";
      }
    } catch (primaryErr) {
      if (process.platform !== "win32") {
        const msg = primaryErr instanceof Error ? primaryErr.message : "";
        throw new Error(
          msg.includes("ffmpeg")
            ? msg
            : msg.includes("ENGINE_UNAVAILABLE")
              ? "Voiceover engine unavailable on this host: edge-tts is not installed. Run Nexora locally with edge-tts installed, or use the browser voice preview."
              : "Voiceover generation failed. edge-tts is installed but could not reach Microsoft's speech service — check this host's internet connection and try again."
        );
      }
      // Offline Windows System.Speech WAV fallback (zero internet required)
      const safePsText = text.replace(/'/g, "''");
      const psScript = `Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; $s.SetOutputToWaveFile('${wavPath.replace(/\\/g, "\\\\")}'); $s.Speak('${safePsText}'); $s.Dispose()`;
      await execFileAsync("powershell", ["-NoProfile", "-Command", psScript], { timeout: 30000 });
      if (format === "mp3") {
        await execFileAsync("ffmpeg", ["-y", "-i", wavPath, "-b:a", "192k", mp3Path], { timeout: 30000 });
        producedPath = mp3Path;
        outMime = "audio/mpeg";
        outExt = "mp3";
      } else {
        producedPath = wavPath;
        outMime = "audio/wav";
        outExt = "wav";
      }
    }

    const audioBuf = await fs.readFile(producedPath);
    return new NextResponse(new Uint8Array(audioBuf), {
      status: 200,
      headers: {
        "Content-Type": outMime,
        "Content-Disposition": `attachment; filename="nexora-voiceover.${outExt}"`,
        "X-Audio-Format": outExt,
        "Content-Length": String(audioBuf.length),
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Voiceover generation failed." },
      { status: 500 }
    );
  } finally {
    if (tempDir) {
      await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
    }
  }
}
