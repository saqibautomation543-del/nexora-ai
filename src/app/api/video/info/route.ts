import { NextRequest, NextResponse } from "next/server";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { validateVideoUrl } from "@/lib/videoSecurity";

const execFileAsync = promisify(execFile);

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const check = validateVideoUrl(body?.url);
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }

    const { stdout } = await execFileAsync(
      "python",
      [
        "-m",
        "yt_dlp",
        "--dump-single-json",
        "--no-playlist",
        "--no-warnings",
        "--no-check-certificates",
        "--geo-bypass",
        "--user-agent",
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        check.url,
      ],
      { timeout: 35000, maxBuffer: 15 * 1024 * 1024 }
    );

    const info = JSON.parse(stdout);
    const dur = typeof info.duration === "number" ? Math.round(info.duration) : null;
    const mins = dur !== null ? Math.floor(dur / 60) : null;
    const secs = dur !== null ? dur % 60 : null;

    return NextResponse.json({
      title: info.title || "Untitled Video",
      uploader: info.uploader || info.channel || info.creator || "Unknown Creator",
      platform: info.extractor_key || "Video Platform",
      thumbnail: info.thumbnail || null,
      durationSeconds: dur,
      durationFormatted:
        mins !== null && secs !== null ? `${mins}:${String(secs).padStart(2, "0")}` : null,
      viewCount: typeof info.view_count === "number" ? info.view_count : null,
      likeCount: typeof info.like_count === "number" ? info.like_count : null,
      commentCount: typeof info.comment_count === "number" ? info.comment_count : null,
      description: typeof info.description === "string" ? info.description.slice(0, 400) : null,
      webpageUrl: info.webpage_url || check.url,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to inspect video URL.";
    const friendly = message.includes("Sign in") || message.includes("login")
      ? "This video requires platform login or is private. Nexora AI only supports publicly accessible videos."
      : message.includes("No module named yt_dlp")
      ? "Local yt-dlp is not installed on this host."
      : "Could not retrieve metadata for this URL. Ensure the video is public and try again.";
    return NextResponse.json({ error: friendly }, { status: 400 });
  }
}
