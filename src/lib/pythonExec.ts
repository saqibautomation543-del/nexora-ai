import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

/**
 * Cross-platform detection for the optional local media engines.
 * Works on Windows (python / py -3), macOS and Linux (python3),
 * and on hosts where yt-dlp / edge-tts / ffmpeg are standalone binaries.
 * On serverless hosts (e.g. Vercel preview) none of these exist, and
 * callers must report that honestly instead of crashing.
 */

export interface EngineCommand {
  command: string;
  prefixArgs: string[];
  label: string;
}

export interface VideoEngineStatus {
  available: boolean;
  ytDlp: { available: boolean; via: string | null; version: string | null };
  ffmpeg: { available: boolean; version: string | null };
  python: { available: boolean; via: string | null };
  message: string;
}

interface ProbeResult {
  ok: boolean;
  version: string | null;
}

const probeCache = new Map<string, Promise<ProbeResult>>();

function probe(command: string, args: string[]): Promise<ProbeResult> {
  const key = `${command} ${args.join(" ")}`;
  let cached = probeCache.get(key);
  if (!cached) {
    cached = (async () => {
      try {
        const { stdout, stderr } = await execFileAsync(command, args, {
          timeout: 8000,
          maxBuffer: 1024 * 1024,
          windowsHide: true,
        });
        const text = `${stdout}\n${stderr}`.trim();
        const firstLine = text.split("\n")[0]?.trim() || null;
        return { ok: true, version: firstLine };
      } catch {
        return { ok: false, version: null };
      }
    })();
    probeCache.set(key, cached);
  }
  return cached;
}

const PYTHON_CANDIDATES: EngineCommand[] = [
  { command: "python3", prefixArgs: [], label: "python3" },
  { command: "python", prefixArgs: [], label: "python" },
  { command: "py", prefixArgs: ["-3"], label: "py -3" },
];

export async function detectPython(): Promise<EngineCommand | null> {
  for (const candidate of PYTHON_CANDIDATES) {
    const result = await probe(candidate.command, [...candidate.prefixArgs, "--version"]);
    if (result.ok) return candidate;
  }
  return null;
}

export async function detectYtDlp(): Promise<(EngineCommand & { version: string | null }) | null> {
  const binary = await probe("yt-dlp", ["--version"]);
  if (binary.ok) {
    return { command: "yt-dlp", prefixArgs: [], label: "yt-dlp binary", version: binary.version };
  }
  for (const py of PYTHON_CANDIDATES) {
    const result = await probe(py.command, [...py.prefixArgs, "-m", "yt_dlp", "--version"]);
    if (result.ok) {
      return {
        command: py.command,
        prefixArgs: [...py.prefixArgs, "-m", "yt_dlp"],
        label: `${py.label} -m yt_dlp`,
        version: result.version,
      };
    }
  }
  return null;
}

export async function detectEdgeTts(): Promise<EngineCommand | null> {
  const binary = await probe("edge-tts", ["--version"]);
  if (binary.ok) return { command: "edge-tts", prefixArgs: [], label: "edge-tts binary" };
  for (const py of PYTHON_CANDIDATES) {
    const result = await probe(py.command, [...py.prefixArgs, "-m", "edge_tts", "--version"]);
    if (result.ok) {
      return {
        command: py.command,
        prefixArgs: [...py.prefixArgs, "-m", "edge_tts"],
        label: `${py.label} -m edge_tts`,
      };
    }
  }
  return null;
}

export async function detectFfmpeg(): Promise<{ available: boolean; version: string | null }> {
  const result = await probe("ffmpeg", ["-version"]);
  return { available: result.ok, version: result.version };
}

export async function getVideoEngineStatus(): Promise<VideoEngineStatus> {
  const [ytDlp, ffmpeg, python] = await Promise.all([
    detectYtDlp(),
    detectFfmpeg(),
    detectPython(),
  ]);
  const available = Boolean(ytDlp);
  return {
    available,
    ytDlp: {
      available: Boolean(ytDlp),
      via: ytDlp?.label ?? null,
      version: ytDlp?.version ?? null,
    },
    ffmpeg,
    python: { available: Boolean(python), via: python?.label ?? null },
    message: available
      ? ffmpeg.available
        ? "Video engine ready (yt-dlp + ffmpeg)."
        : "Video engine ready (yt-dlp). ffmpeg not found — downloads use single-stream MP4 and MP3 extraction is unavailable."
      : "Video engine unavailable on this host: yt-dlp is not installed. This is expected on serverless previews (e.g. Vercel). Run Nexora locally with yt-dlp installed to enable downloads.",
  };
}

export async function runYtDlp(
  args: string[],
  options: { timeout: number; maxBuffer?: number }
): Promise<{ stdout: string; stderr: string }> {
  const engine = await detectYtDlp();
  if (!engine) {
    throw new Error(
      "ENGINE_UNAVAILABLE: yt-dlp is not installed on this host. Run Nexora locally with yt-dlp installed to enable the video engine."
    );
  }
  return execFileAsync(engine.command, [...engine.prefixArgs, ...args], {
    timeout: options.timeout,
    maxBuffer: options.maxBuffer ?? 20 * 1024 * 1024,
    windowsHide: true,
  });
}

export async function runEdgeTts(
  args: string[],
  options: { timeout: number }
): Promise<void> {
  const engine = await detectEdgeTts();
  if (!engine) {
    throw new Error("ENGINE_UNAVAILABLE: edge-tts is not installed on this host.");
  }
  await execFileAsync(engine.command, [...engine.prefixArgs, ...args], {
    timeout: options.timeout,
    maxBuffer: 10 * 1024 * 1024,
    windowsHide: true,
  });
}

/**
 * yt-dlp format selector for a quality preset.
 * Merging separate video+audio streams (and MP3 extraction) needs ffmpeg;
 * without it we fall back to a progressive single-stream MP4 so the
 * download still works instead of crashing.
 */
export function formatArgsForQuality(
  quality: string,
  ffmpegAvailable: boolean
): { args: string[]; requiresFfmpeg: boolean } {
  if (quality === "audio") {
    return {
      args: ["-x", "--audio-format", "mp3", "--audio-quality", "0"],
      requiresFfmpeg: true,
    };
  }
  if (!ffmpegAvailable) {
    const height = quality === "720" ? 720 : quality === "480" ? 480 : null;
    const format = height
      ? `b[height<=${height}][ext=mp4]/b[height<=${height}]/b[ext=mp4]/b`
      : "b[ext=mp4]/b";
    return { args: ["-f", format], requiresFfmpeg: false };
  }
  if (quality === "720") {
    return {
      args: ["-f", "bv*[height<=720]+ba/b[height<=720]/b", "--merge-output-format", "mp4"],
      requiresFfmpeg: false,
    };
  }
  if (quality === "480") {
    return {
      args: ["-f", "bv*[height<=480]+ba/b[height<=480]/b", "--merge-output-format", "mp4"],
      requiresFfmpeg: false,
    };
  }
  return {
    args: ["-f", "bv*+ba/b", "--merge-output-format", "mp4"],
    requiresFfmpeg: false,
  };
}
