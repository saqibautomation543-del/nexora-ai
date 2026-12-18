import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { Readable } from "node:stream";
import { safeFileTitle, validateVideoUrl } from "@/lib/videoSecurity";
import { detectFfmpeg, detectYtDlp, formatArgsForQuality, runYtDlp } from "@/lib/pythonExec";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export async function GET(req: NextRequest) {
  const rawUrl = req.nextUrl.searchParams.get("url") || "";
  const quality = req.nextUrl.searchParams.get("quality") || "best";
  const customTitle = req.nextUrl.searchParams.get("title") || "nexora-video";

  const check = validateVideoUrl(rawUrl);
  if (!check.ok) {
    return NextResponse.json({ error: check.error }, { status: 400 });
  }

  const engine = await detectYtDlp();
  if (!engine) {
    return NextResponse.json(
      {
        error:
          "Video engine unavailable on this host: yt-dlp is not installed. This is expected on serverless previews (e.g. Vercel). Run Nexora locally with yt-dlp installed to download videos.",
        engineAvailable: false,
      },
      { status: 503 }
    );
  }

  const ffmpeg = await detectFfmpeg();
  const { args: formatArgs, requiresFfmpeg } = formatArgsForQuality(quality, ffmpeg.available);
  if (requiresFfmpeg && !ffmpeg.available) {
    return NextResponse.json(
      {
        error:
          "MP3 extraction needs ffmpeg, which is not installed on this host. Choose an MP4 quality instead, or install ffmpeg locally.",
        engineAvailable: true,
        ffmpegAvailable: false,
      },
      { status: 400 }
    );
  }

  const tempDir = path.join(os.tmpdir(), `nexora-dl-${crypto.randomUUID()}`);
  await fsp.mkdir(tempDir, { recursive: true });

  try {
    const outTemplate = path.join(tempDir, "media.%(ext)s");
    const args = [
      "--no-playlist",
      "--no-warnings",
      "--no-check-certificates",
      "--geo-bypass",
      "--user-agent",
      USER_AGENT,
      "-o",
      outTemplate,
      ...formatArgs,
      check.url,
    ];

    await runYtDlp(args, { timeout: 240000, maxBuffer: 20 * 1024 * 1024 });

    const files = await fsp.readdir(tempDir);
    const mediaFile = files.find((f) => f.startsWith("media.") && !f.endsWith(".part"));
    if (!mediaFile) {
      throw new Error("Download produced no output file.");
    }

    const fullPath = path.join(tempDir, mediaFile);
    const stat = await fsp.stat(fullPath);
    const ext = path.extname(mediaFile).replace(".", "") || (quality === "audio" ? "mp3" : "mp4");
    const mime =
      ext === "mp3"
        ? "audio/mpeg"
        : ext === "webm"
          ? "video/webm"
          : ext === "m4a"
            ? "audio/mp4"
            : "video/mp4";
    const asciiName = `${safeFileTitle(customTitle)}.${ext}`;
    const utf8Name = encodeURIComponent(
      `${customTitle.replace(/[<>:\"/\\|?*\x00-\x1f]/g, "").trim().slice(0, 80) || "nexora-video"}.${ext}`
    );

    const nodeStream = fs.createReadStream(fullPath);
    nodeStream.on("close", () => {
      fsp.rm(tempDir, { recursive: true, force: true }).catch(() => {});
    });
    const webStream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;

    return new NextResponse(webStream, {
      status: 200,
      headers: {
        "Content-Type": mime,
        "Content-Disposition": `attachment; filename="${asciiName}"; filename*=UTF-8''${utf8Name}`,
        "Content-Length": String(stat.size),
        "Cache-Control": "no-store",
      },
    });
  } catch (err: unknown) {
    await fsp.rm(tempDir, { recursive: true, force: true }).catch(() => {});
    const msg = err instanceof Error ? err.message : "Download failed.";
    const stderr =
      err && typeof err === "object" && "stderr" in err
        ? String((err as { stderr: unknown }).stderr)
        : "";
    const combined = `${msg}\n${stderr}`;
    return NextResponse.json(
      {
        error:
          combined.includes("Sign in") || combined.includes("login") || combined.includes("Private video")
            ? "This video requires login or is private and cannot be downloaded."
            : "Video download failed. Please check that the URL is public and try a lower quality option.",
      },
      { status: 400 }
    );
  }
}
