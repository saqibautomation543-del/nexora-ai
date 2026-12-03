import { NextRequest, NextResponse } from "next/server";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { safeFileTitle, validateVideoUrl } from "@/lib/videoSecurity";

const execFileAsync = promisify(execFile);

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const rawUrl = req.nextUrl.searchParams.get("url") || "";
  const quality = req.nextUrl.searchParams.get("quality") || "best";
  const customTitle = req.nextUrl.searchParams.get("title") || "nexora-video";

  const check = validateVideoUrl(rawUrl);
  if (!check.ok) {
    return NextResponse.json({ error: check.error }, { status: 400 });
  }

  const tempDir = path.join(os.tmpdir(), `nexora-dl-${crypto.randomUUID()}`);
  await fs.mkdir(tempDir, { recursive: true });

  try {
    const outTemplate = path.join(tempDir, "media.%(ext)s");
    const args = [
      "-m",
      "yt_dlp",
      "--no-playlist",
      "--no-warnings",
      "--no-check-certificates",
      "--geo-bypass",
      "--user-agent",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      "-o",
      outTemplate,
    ];

    if (quality === "audio") {
      args.push("-x", "--audio-format", "mp3", "--audio-quality", "0");
    } else if (quality === "720") {
      args.push(
        "-f",
        "bv*[height<=720]+ba/b[height<=720]/b",
        "--merge-output-format",
        "mp4"
      );
    } else if (quality === "480") {
      args.push(
        "-f",
        "bv*[height<=480]+ba/b[height<=480]/b",
        "--merge-output-format",
        "mp4"
      );
    } else {
      args.push(
        "-f",
        "bv*+ba/b",
        "--merge-output-format",
        "mp4"
      );
    }

    args.push(check.url);

    await execFileAsync("python", args, {
      timeout: 180000,
      maxBuffer: 20 * 1024 * 1024,
    });

    const files = await fs.readdir(tempDir);
    const mediaFile = files.find((f) => f.startsWith("media.") && !f.endsWith(".part"));
    if (!mediaFile) {
      throw new Error("Download produced no output file.");
    }

    const fullPath = path.join(tempDir, mediaFile);
    const fileBuf = await fs.readFile(fullPath);
    const ext = path.extname(mediaFile).replace(".", "") || (quality === "audio" ? "mp3" : "mp4");
    const mime = ext === "mp3" ? "audio/mpeg" : ext === "webm" ? "video/webm" : "video/mp4";
    const asciiName = `${safeFileTitle(customTitle)}.${ext}`;
    const utf8Name = encodeURIComponent(`${customTitle.replace(/[<>:"/\\|?*\x00-\x1f]/g, "").trim().slice(0, 80) || "nexora-video"}.${ext}`);

    return new NextResponse(new Uint8Array(fileBuf), {
      status: 200,
      headers: {
        "Content-Type": mime,
        "Content-Disposition": `attachment; filename="${asciiName}"; filename*=UTF-8''${utf8Name}`,
        "Content-Length": String(fileBuf.length),
        "Cache-Control": "no-store",
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Download failed.";
    return NextResponse.json(
      {
        error: msg.includes("Sign in") || msg.includes("login")
          ? "This video requires login or is private and cannot be downloaded."
          : "Video download failed. Please check that the URL is public and try a lower quality option.",
      },
      { status: 400 }
    );
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}
